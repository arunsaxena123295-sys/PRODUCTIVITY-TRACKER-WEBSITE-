import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Server-side API middleware for:
//  - /api/ai (FLOW AI backend route)
//  - /api/public/* (published site config, feature flags, privacy-respecting analytics)
//  - /api/admin/* (secure session-authenticated admin panel endpoints)
// Keeps all API keys, password hashes, and session secrets strictly on the server.
function flowApiMiddleware() {
  const attach = (server: {
    ssrLoadModule: (url: string) => Promise<Record<string, unknown>>;
    middlewares: {
      use: (
        handler: (
          req: import('http').IncomingMessage,
          res: import('http').ServerResponse,
          next: () => void
        ) => void
      ) => void;
    };
  }) => {
    server.middlewares.use(async (req, res, next) => {
      const urlPath = (req.url || '/').split('?')[0];

      // Handle /api/ai
      if (urlPath === '/api/ai') {
        try {
          const storeMod = await server.ssrLoadModule('/server/store.ts');
          const readStore = storeMod.readStore as () => {
            aiConfig: {
              enabled: boolean;
              provider: 'auto' | 'openai' | 'gemini' | 'demo';
              openaiModel: string;
              geminiModel: string;
              systemInstructions: string;
            };
          };
          const aiConfig = readStore().aiConfig;
          const hasOpenAI = Boolean(process.env.OPENAI_API_KEY);
          const hasGemini = Boolean(process.env.GEMINI_API_KEY);

          if (req.method === 'GET') {
            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Cache-Control', 'no-store');
            const liveProvider =
              !aiConfig.enabled
                ? 'disabled'
                : aiConfig.provider === 'demo'
                ? 'demo'
                : (aiConfig.provider === 'openai' || aiConfig.provider === 'auto') && hasOpenAI
                ? 'openai'
                : (aiConfig.provider === 'gemini' || aiConfig.provider === 'auto') && hasGemini
                ? 'gemini'
                : 'demo';
            res.statusCode = 200;
            res.end(
              JSON.stringify({
                enabled: aiConfig.enabled,
                configured: aiConfig.enabled && (liveProvider === 'openai' || liveProvider === 'gemini'),
                provider: liveProvider,
              })
            );
            return;
          }

          if (req.method !== 'POST') {
            next();
            return;
          }

          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
          const aiMod = await server.ssrLoadModule('/api/ai.ts');
          const handleFlowAiRequest = aiMod.handleFlowAiRequest as (
            b: unknown,
            cfg?: unknown
          ) => Promise<unknown>;
          const result = await handleFlowAiRequest(body, aiConfig);
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Cache-Control', 'no-store');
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
        return;
      }

      // Handle /api/public/* and /api/admin/*
      if (urlPath.startsWith('/api/public/') || urlPath.startsWith('/api/admin/')) {
        try {
          const routerMod = await server.ssrLoadModule('/server/router.ts');
          const handleApiRequest = routerMod.handleApiRequest as (
            r: import('http').IncomingMessage,
            s: import('http').ServerResponse
          ) => Promise<boolean>;
          const handled = await handleApiRequest(req, res);
          if (!handled) next();
        } catch (err) {
          res.setHeader('Content-Type', 'application/json');
          res.statusCode = 500;
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : 'Internal server error',
            })
          );
        }
        return;
      }

      next();
    });
  };

  return {
    name: 'flow-api-middleware',
    configureServer: attach,
  };
}

export default defineConfig({
  plugins: [react(), flowApiMiddleware()],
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
