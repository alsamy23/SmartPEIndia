import app from "./api/index.js";
import { shutdownPostHog } from "./api/posthog.js";
import { logPostHogServerInfo, shutdownPostHogLogs } from "./api/posthog-logs.js";
import path from "path";
import express from "express";
import "dotenv/config";

// Read port from command line argument (e.g. --port 3000) or default to 3000
const portArgIndex = process.argv.indexOf("--port");
const portArg = portArgIndex !== -1 ? parseInt(process.argv[portArgIndex + 1], 10) : undefined;
const PORT = portArg || 3000;
let isShuttingDown = false;
let server: ReturnType<typeof app.listen> | undefined;

const shutdown = () => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  void Promise.allSettled([shutdownPostHog(), shutdownPostHogLogs()]).finally(() => {
    if (server) {
      server.close(() => process.exit(0));
    } else {
      process.exit(0);
    }
  });
};

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting in development mode with Vite middleware...");
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        host: "0.0.0.0",
        hmr: false // HMR is disabled in AI Studio to prevent WebSocket port conflicts
      },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting in production mode...");
    const distPath = path.resolve(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get(/.*/, (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
    logPostHogServerInfo("server_listening", {
      port: PORT,
      runtime_mode: process.env.NODE_ENV || "development",
    });
  });
}

startServer().catch(err => {
  console.error("Failed to start server:", err);
  process.exit(1);
});

export default app;
