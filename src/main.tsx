import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import App from './App';
import { FlowProvider } from './context/FlowContext';
import { PublicConfigProvider } from './context/PublicConfigContext';
import { ToastProvider } from './components/ui/Toast';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <PublicConfigProvider>
          <FlowProvider>
            <ToastProvider>
              <App />
            </ToastProvider>
          </FlowProvider>
        </PublicConfigProvider>
      </BrowserRouter>
    </MotionConfig>
  </React.StrictMode>
);
