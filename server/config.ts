import { randomBytes } from "node:crypto";
import "dotenv/config";
import { z } from "zod";

// Validate the environment once at boot. Everything is optional so the app can
// run in a zero-config mode locally, while enforcing secure defaults in prod.
const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  FORCE_HTTPS: z.enum(["true", "false"]).default("false"),

  // Optional PostgreSQL connection string for durable relational/KV storage.
  DATABASE_URL: z.string().optional(),

  // Redis: Scalingo injects SCALINGO_REDIS_URL; we also accept REDIS_URL.
  REDIS_URL: z.string().optional(),
  SCALINGO_REDIS_URL: z.string().optional(),

  LLM_PROVIDER: z.enum(["auto", "gemini", "anthropic", "openai", "ollama", "simulation"]).default("auto"),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default("gemini-2.5-flash"),
  ANTHROPIC_API_KEY: z.string().optional(),
  ANTHROPIC_MODEL: z.string().default("claude-opus-4-8"),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default("gpt-4o"),
  OLLAMA_BASE_URL: z.string().default("http://localhost:11434"),
  OLLAMA_MODEL: z.string().default("llama3.2"),
  LLM_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120_000).default(45_000),

  MAX_RUN_STEPS: z.coerce.number().int().positive().max(500).default(60),
  SESSION_SECRET: z.string().min(16).optional(),
  DATA_DIR: z.string().default(".data"),
});

const parsed = schema.parse(process.env);
const redisUrl = parsed.REDIS_URL || parsed.SCALINGO_REDIS_URL || null;
const databaseUrl = parsed.DATABASE_URL || null;

export function resolveSessionSecret(nodeEnv: string, explicitSecret?: string): string {
  if (explicitSecret) return explicitSecret;
  if (nodeEnv === "production") {
    // Never fall back to a static known literal in production.
    return randomBytes(32).toString("hex");
  }
  return "vidyaloop-local-dev-secret-not-for-prod";
}

function resolveProvider(): "gemini" | "anthropic" | "openai" | "ollama" | "simulation" {
  if (parsed.LLM_PROVIDER === "gemini") return "gemini";
  if (parsed.LLM_PROVIDER === "anthropic") return "anthropic";
  if (parsed.LLM_PROVIDER === "openai") return "openai";
  if (parsed.LLM_PROVIDER === "ollama") return "ollama";
  if (parsed.LLM_PROVIDER === "simulation") return "simulation";
  if (parsed.GEMINI_API_KEY) return "gemini";
  if (parsed.ANTHROPIC_API_KEY) return "anthropic";
  if (parsed.OPENAI_API_KEY) return "openai";
  return "simulation";
}

export const config = {
  env: parsed.NODE_ENV,
  isProd: parsed.NODE_ENV === "production",
  forceHttps: parsed.FORCE_HTTPS === "true",
  port: parsed.PORT,
  databaseUrl,
  hasPostgres: Boolean(databaseUrl),
  redisUrl,
  hasRedis: Boolean(redisUrl),
  llm: {
    provider: resolveProvider(),
    geminiKey: parsed.GEMINI_API_KEY,
    geminiModel: parsed.GEMINI_MODEL,
    anthropicKey: parsed.ANTHROPIC_API_KEY,
    anthropicModel: parsed.ANTHROPIC_MODEL,
    openaiKey: parsed.OPENAI_API_KEY,
    openaiModel: parsed.OPENAI_MODEL,
    ollamaBaseUrl: parsed.OLLAMA_BASE_URL,
    ollamaModel: parsed.OLLAMA_MODEL,
    timeoutMs: parsed.LLM_TIMEOUT_MS,
  },
  maxRunSteps: parsed.MAX_RUN_STEPS,
  sessionSecret: resolveSessionSecret(parsed.NODE_ENV, parsed.SESSION_SECRET),
  hasExplicitSessionSecret: Boolean(parsed.SESSION_SECRET),
  dataDir: parsed.DATA_DIR,
} as const;

export type AppConfig = typeof config;
