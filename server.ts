import app from "./api/index.js";
import fs from "fs";
import path from "path";
import express from "express";
import "dotenv/config";
import {
  getCanonicalRedirectTarget,
  getSsrRouteMetadata,
  renderNotFoundHtml,
  renderSsrPageHtml
} from "./api/ssrPages.js";
import { isSpaOnlyPath } from "./utils/appRoutes.js";

// Read port from command line argument (e.g. --port 3000) or default to 3000
const portArgIndex = process.argv.indexOf("--port");
const portArg = portArgIndex !== -1 ? parseInt(process.argv[portArgIndex + 1], 10) : undefined;
const PORT = portArg || 3000;

function isHtmlPageRequest(req: express.Request): boolean {
  if (req.method !== "GET" && req.method !== "HEAD") return false;
  if (req.path.startsWith("/api/") || req.path.startsWith("/@") || req.path.startsWith("/assets/")) {
    return false;
  }
  const accept = (req.headers.accept || "*/*").toLowerCase();
  return accept.includes("text/html") || accept.includes("*/*");
}

async function startServer() {
  // Handle duplicate URL canonical redirects in all environments
  app.use((req, res, next) => {
    if (req.method === "GET" || req.method === "HEAD") {
      const redirectTarget = getCanonicalRedirectTarget(req.path);
      if (redirectTarget) {
        return res.redirect(301, redirectTarget);
      }
    }
    return next();
  });

  if (process.env.NODE_ENV !== "production") {
    console.log("Starting in development mode with Vite SSR preview middleware...");
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        host: "0.0.0.0",
        hmr: false // HMR is disabled in AI Studio to prevent WebSocket port conflicts
      },
      appType: "custom"
    });

    const templatePath = path.resolve(process.cwd(), "index.html");

    // Pre-rendered SSR HTML for Home, Core 6 pages, Contact & SEO editorial routes
    app.use(async (req, res, next) => {
      if (!isHtmlPageRequest(req)) return next();
      const ssrMeta = getSsrRouteMetadata(req.path);
      if (!ssrMeta) return next();
      try {
        const rawTemplate = await fs.promises.readFile(templatePath, "utf-8");
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawTemplate);
        const ssrHtml = renderSsrPageHtml(transformed, req.path);
        return res.status(200).set("Content-Type", "text/html; charset=utf-8").send(ssrHtml);
      } catch (err) {
        return next(err);
      }
    });

    app.use(vite.middlewares);

    // Fallback for client-only protected/utility SPA routes in dev preview;
    // unknown paths get a real 404 (mirrors Vercel + dist/404.html).
    app.use(async (req, res, next) => {
      if (!isHtmlPageRequest(req) || path.extname(req.path)) return next();
      try {
        const rawTemplate = await fs.promises.readFile(templatePath, "utf-8");
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawTemplate);
        if (isSpaOnlyPath(req.path)) {
          return res.status(200).set("Content-Type", "text/html; charset=utf-8").send(transformed);
        }
        return res
          .status(404)
          .set("Content-Type", "text/html; charset=utf-8")
          .send(renderNotFoundHtml(transformed));
      } catch (err) {
        return next(err);
      }
    });
  } else {
    console.log("Starting in production mode with SSR HTML...");
    const distPath = path.resolve(process.cwd(), "dist");
    const distTemplatePath = path.join(distPath, "index.html");
    app.use(express.static(distPath, { index: false, redirect: false }));
    app.get(/.*/, async (req, res, next) => {
      try {
        const rawTemplate = await fs.promises.readFile(distTemplatePath, "utf-8");
        if (getSsrRouteMetadata(req.path)) {
          const ssrHtml = renderSsrPageHtml(rawTemplate, req.path);
          return res.status(200).set("Content-Type", "text/html; charset=utf-8").send(ssrHtml);
        }
        if (isSpaOnlyPath(req.path) && !path.extname(req.path)) {
          return res.status(200).set("Content-Type", "text/html; charset=utf-8").send(rawTemplate);
        }
        return res
          .status(404)
          .set("Content-Type", "text/html; charset=utf-8")
          .send(renderNotFoundHtml(rawTemplate));
      } catch (err) {
        return next(err);
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  console.error("Failed to start server:", err);
  process.exit(1);
});

export default app;

