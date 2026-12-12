import { existsSync } from "node:fs";
import path from "node:path";
import express, { type Express } from "express";
import helmet from "helmet";
import compression from "compression";
import cors from "cors";
import multer from "multer";
import { nanoid } from "nanoid";
import pinoHttp from "pino-http";
import { config } from "./config";
import { logger } from "./logger";
import { initStore, getStore } from "./redis";
import { healthRouter } from "./routes/health";
import { metaRouter } from "./routes/meta";
import { sessionsRouter } from "./routes/sessions";
import { uploadRouter } from "./routes/upload";
import { communityRouter } from "./routes/community";
import { authRouter } from "./routes/auth";
import { studentRouter } from "./routes/student";
import { examRouter } from "./routes/exam";
import { eventsRouter } from "./routes/events";
import { rateLimit } from "./middleware/rateLimit";
import { csrfProtection } from "./middleware/auth";

// Build the Express app and initialize the store. Exported so tests can drive it
// with supertest without binding a port.
export async function createApp(): Promise<Express> {
  await initStore();

  if (config.isProd && !config.hasExplicitSessionSecret) {
    logger.warn(
      "SESSION_SECRET is not set in production; generated an ephemeral per-boot secret (sessions will reset on restart)",
    );
  }

  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  // Attach a deterministic Request ID to every request & response for tracing.
  app.use((req, res, next) => {
    const incoming = req.header("x-request-id");
    const reqId = incoming && /^[a-zA-Z0-9_-]{6,64}$/.test(incoming) ? incoming : nanoid(12);
    (req as express.Request & { id?: string }).id = reqId;
    res.setHeader("X-Request-Id", reqId);
    next();
  });

  app.use(
    helmet({
      crossOriginEmbedderPolicy: false,
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          fontSrc: ["'self'", "https://fonts.gstatic.com"],
          imgSrc: ["'self'", "data:", "blob:"],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          frameAncestors: ["'none'"],
          upgradeInsecureRequests: config.forceHttps ? [] : null,
        },
      },
    }),
  );
  app.use(compression());
  app.use(cors({ origin: config.isProd ? false : true, credentials: true }));
  app.use(express.json({ limit: "128kb" }));
  app.use(
    pinoHttp({
      logger,
      customProps: (req) => ({ requestId: (req as express.Request & { id?: string }).id }),
      autoLogging: { ignore: (req) => (req.url ?? "").startsWith("/events") },
    }),
  );

  app.use("/api", csrfProtection);
  app.use("/api", healthRouter);
  app.use("/api", metaRouter);
  app.use("/api/sessions", rateLimit({ windowMs: 60_000, max: 40, prefix: "sessions" }), sessionsRouter);
  app.use("/api/sessions", rateLimit({ windowMs: 60_000, max: 20, prefix: "upload" }), uploadRouter);
  app.use("/api/community", rateLimit({ windowMs: 60_000, max: 60, prefix: "community" }), communityRouter);
  app.use("/api/auth", rateLimit({ windowMs: 60_000, max: 30, prefix: "auth" }), authRouter);
  app.use("/api/student", rateLimit({ windowMs: 60_000, max: 60, prefix: "student" }), studentRouter);
  app.use("/api", rateLimit({ windowMs: 60_000, max: 30, prefix: "exam" }), examRouter);
  app.use("/events", eventsRouter);

  const publicDir = path.resolve(process.cwd(), "dist/public");
  if (existsSync(publicDir)) {
    app.use(express.static(publicDir, { maxAge: "1h", index: false }));
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api") || req.path.startsWith("/events")) return next();
      res.sendFile(path.join(publicDir, "index.html"));
    });
  } else {
    app.get("/", (_req, res) => {
      res.json({
        service: "vidyaloop",
        note: "Front-end not built. Run `npm run build` for production, or `npm run dev` for the dev server on :5173.",
        api: ["/api/health", "/api/ready", "/api/metrics", "/api/info", "/api/presets", "/api/sessions"],
      });
    });
  }

  app.use((err: Error, req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({ error: "file exceeds the 10 MB upload limit" });
      }
      return res.status(400).json({ error: err.message });
    }
    if (err instanceof SyntaxError && "body" in err) {
      return res.status(400).json({ error: "malformed JSON body" });
    }
    logger.error(
      { err: err.message, requestId: (req as express.Request & { id?: string }).id },
      "unhandled request error",
    );
    res.status(500).json({ error: "internal server error" });
  });

  return app;
}

async function start(): Promise<void> {
  const app = await createApp();
  const server = app.listen(config.port, () => {
    logger.info(
      { port: config.port, env: config.env, store: getStore().backend, llm: config.llm.provider },
      "VidyaLoop server listening",
    );
  });

  // Production HTTP socket timeouts to guard against slowloris / hung clients.
  server.requestTimeout = 30_000;
  server.headersTimeout = 35_000;
  server.keepAliveTimeout = 65_000;

  let shuttingDown = false;
  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, "shutting down gracefully");
    server.close(() => logger.info("http server closed"));
    await getStore().close();
    setTimeout(() => process.exit(0), 500).unref();
  };
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("unhandledRejection", (reason) => {
    logger.error({ reason: String(reason) }, "unhandled promise rejection");
  });
  process.on("uncaughtException", (err) => {
    logger.fatal({ err: err.message }, "uncaught exception; exiting");
    void getStore()
      .close()
      .finally(() => process.exit(1));
  });
}

if (config.env !== "test") {
  start().catch((err) => {
    logger.error({ err: (err as Error).message }, "fatal boot error");
    process.exit(1);
  });
}
