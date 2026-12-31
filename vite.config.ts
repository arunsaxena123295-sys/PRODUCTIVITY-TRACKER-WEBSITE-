import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Optional local dev middleware for /api/ai so the frontend always talks to a backend route
// without ever exposing API keys in client bundles.
function flowAiDevMiddleware() {
  return {
    name: 'flow-ai-dev-middleware',
    configureServer(server: {
      ssrLoadModule: (url: string) => Promise<Record<string, unknown>>;
      middlewares: {
        use: (
          path: string,
          handler: (
            req: import('http').IncomingMessage & { method?: string },
            res: import('http').ServerResponse,
            next: () => void
          ) => void
        ) => void;
      };
    }) {
      server.middlewares.use('/api/ai', async (req, res, next) => {
        if (req.method === 'GET') {
          const hasOpenAI = Boolean(process.env.OPENAI_API_KEY);
          const hasGemini = Boolean(process.env.GEMINI_API_KEY);
          res.setHeader('Content-Type', 'application/json');
          res.statusCode = 200;
          res.end(
            JSON.stringify({
              configured: hasOpenAI || hasGemini,
              provider: hasOpenAI ? 'openai' : hasGemini ? 'gemini' : 'demo',
            })
          );
          return;
        }
        if (req.method !== 'POST') {
          next();
          return;
        }
        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
          const mod = await server.ssrLoadModule('/api/ai.ts');
          const handleFlowAiRequest = mod.handleFlowAiRequest as (b: unknown) => Promise<unknown>;
          const result = await handleFlowAiRequest(body);
          res.setHeader('Content-Type', 'application/json');
          res.statusCode = 200;
          res.end(JSON.stringify(result));
        } catch (err) {
          res.setHeader('Content-Type', 'application/json');
          res.statusCode = 500;
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : 'Unable to process AI request',
            })
          );
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), flowAiDevMiddleware()],
  server: {
    port: 5173,
    open: false,
  },
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          motion: ['framer-motion', 'gsap', 'lenis'],
          charts: ['recharts'],
        },
      },
    },
  },
});
