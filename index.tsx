
import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { isChunkLoadError, recoverFromStaleChunk } from './utils/chunkRecovery.ts';

// Vite fires this when a lazy chunk 404s after a deploy (stale shell on
// the phone). Recover automatically: clear caches + one reload.
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  void recoverFromStaleChunk((event as any).payload);
});
window.addEventListener('unhandledrejection', (event) => {
  if (isChunkLoadError(event.reason)) void recoverFromStaleChunk(event.reason);
});

// Register Service Worker for Outdoor Offline Field Mode
if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then(reg => {
      console.log('SmartPE Service Worker registered successfully:', reg.scope);
      // Check for a newer worker on every load so fixes reach phones
      // without waiting for the browser's periodic update check.
      reg.update().catch(() => {});
      const hadController = Boolean(navigator.serviceWorker.controller);
      let reloadingForUpdate = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        // First-ever install also fires this — only reload when an old
        // worker was replaced under an already-open page.
        if (!hadController || reloadingForUpdate) return;
        reloadingForUpdate = true;
        void recoverFromStaleChunk();
      });
      if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) {
            worker.postMessage({ type: 'SKIP_WAITING' });
          }
        });
      });
    }).catch(err => {
      console.warn('SmartPE Service Worker registration failed:', err);
    });
  });
} else if ('serviceWorker' in navigator) {
  // Also register in dev mode for testing offline capability
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(err => console.warn(err));
  });
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
