import { Router } from "express";
import { getStore } from "../redis";
import { providerName, isLive, getUsage, getLlmHealth } from "../agents/llm";
import { readStat } from "../store/sessionStore";
import { config } from "../config";

export const healthRouter = Router();

const startedAt = Date.now();

// Liveness: cheap, always 200 if the process is up.
healthRouter.get("/health", (_req, res) => {
  res.json({ status: "ok", uptimeMs: Date.now() - startedAt, version: "1.0.0" });
});

// Readiness: verifies the store (Postgres, Redis, File, or Memory) actually responds.
healthRouter.get("/ready", async (_req, res) => {
  const store = getStore();
  const ok = await store.ping();
  res.status(ok ? 200 : 503).json({
    ready: ok,
    backend: store.backend,
    redis: (store.backend === "redis" || store.backend === "postgres+redis") && ok,
  });
});

// Surface runtime configuration the UI needs (provider + storage badges).
healthRouter.get("/info", (_req, res) => {
  const llm = getLlmHealth();
  res.json({
    provider: providerName(),
    llmLive: isLive(),
    circuitState: llm.circuitState,
    storeBackend: getStore().backend,
    maxRunSteps: config.maxRunSteps,
  });
});

// Observability metrics endpoint for monitoring & dashboards.
healthRouter.get("/metrics", async (_req, res) => {
  const usage = getUsage();
  const llmHealth = getLlmHealth();
  res.json({
    uptimeMs: Date.now() - startedAt,
    storeBackend: getStore().backend,
    llmProvider: providerName(),
    llmUsage: usage,
    llmHealth,
    counters: {
      sessionsStarted: await readStat("sessions_started"),
      sessionsCompleted: await readStat("sessions_completed"),
      conceptsMastered: await readStat("concepts_mastered"),
      lessonsDelivered: await readStat("lessons_delivered"),
      remediationsInjected: await readStat("remediations_injected"),
    },
  });
});
