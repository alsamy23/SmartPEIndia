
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

// No service worker (permanent stale-chunk fix, 2026-12-30): a caching
// worker served old shells referencing deleted hashed chunks. Clean up
// any worker/cache left on this phone; /sw.js is now a kill switch that
// does the same for pages still running the old shell.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations()
    .then((regs) => Promise.all(regs.map((reg) => reg.unregister())))
    .catch(() => {});
  if ('caches' in window) {
    caches.keys()
      .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
      .catch(() => {});
  }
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
