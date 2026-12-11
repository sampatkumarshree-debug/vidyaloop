import { AsyncLocalStorage } from "node:async_hooks";
import type { ZodType, ZodTypeDef } from "zod";
import { config } from "../config";
import { logger } from "../logger";

// ---------------------------------------------------------------------------
// Provider-agnostic LLM access. Agents call `chat()` or `chatJson()`; when a
// provider key (or Ollama) is configured it hits the real API and returns
// text, otherwise it returns null and the calling agent falls back to its
// deterministic generator. This is the design that makes VidyaLoop both
// genuinely generative (with a model) and perfectly demo-safe (without one).
// ---------------------------------------------------------------------------

export interface RawCompletion {
  text: string;
  tokensApprox: number;
  provider: string;
}

export interface LlmUsage {
  llmCalls: number;
  tokensApprox: number;
}

export interface ChatOptions {
  /** Request strict JSON mode (only enabled when the caller expects JSON). */
  json?: boolean;
  /** Optional JSON schema (used by Ollama structured output). */
  jsonSchema?: unknown;
}

export interface LlmHealthSnapshot {
  provider: string;
  live: boolean;
  circuitState: "closed" | "open" | "half_open";
  consecutiveFailures: number;
  failures: number;
  fallbacks: number;
  avgLatencyMs: number;
  lastLatencyMs: number | null;
  lastError: string | null;
}

const CIRCUIT_FAILURE_THRESHOLD = 3;
const CIRCUIT_COOLDOWN_MS = 30_000;

const usageContext = new AsyncLocalStorage<LlmUsage>();
let globalCalls = 0;
let globalTokens = 0;
let consecutiveFailures = 0;
let circuitOpenedAt: number | null = null;
let totalFailures = 0;
let totalFallbacks = 0;
let totalLatencyMs = 0;
let latencySamples = 0;
let lastLatencyMs: number | null = null;
let lastError: string | null = null;

/** Run an async callback with an isolated per-session usage accumulator. */
export function runWithLlmUsage<T>(seed: LlmUsage, fn: () => Promise<T>): Promise<T> {
  return usageContext.run(seed, fn);
}

export function getUsage(): LlmUsage {
  return usageContext.getStore() ?? { llmCalls: globalCalls, tokensApprox: globalTokens };
}

export function getCircuitState(now = Date.now()): "closed" | "open" | "half_open" {
  if (circuitOpenedAt === null) return "closed";
  if (now - circuitOpenedAt >= CIRCUIT_COOLDOWN_MS) return "half_open";
  return "open";
}

export function getLlmHealth(): LlmHealthSnapshot {
  return {
    provider: config.llm.provider,
    live: config.llm.provider !== "simulation",
    circuitState: getCircuitState(),
    consecutiveFailures,
    failures: totalFailures,
    fallbacks: totalFallbacks,
    avgLatencyMs: latencySamples ? Math.round(totalLatencyMs / latencySamples) : 0,
    lastLatencyMs,
    lastError,
  };
}

export function resetLlmHealth(): void {
  consecutiveFailures = 0;
  circuitOpenedAt = null;
  totalFailures = 0;
  totalFallbacks = 0;
  totalLatencyMs = 0;
  latencySamples = 0;
  lastLatencyMs = null;
  lastError = null;
}

export function providerName(): string {
  return config.llm.provider;
}

export function isLive(): boolean {
  return config.llm.provider !== "simulation";
}

class RetryableLlmError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RetryableLlmError";
  }
}

async function withTimeout(p: (signal: AbortSignal) => Promise<Response>): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), config.llm.timeoutMs);
  try {
    return await p(ctrl.signal);
  } finally {
    clearTimeout(timer);
  }
}

function throwForStatus(provider: string, status: number, body: string): never {
  const msg = `${provider} ${status}: ${body}`;
  if (status === 429 || status >= 500) throw new RetryableLlmError(msg);
  throw new Error(msg);
}

async function anthropicChat(system: string, prompt: string, maxTokens: number): Promise<RawCompletion> {
  const res = await withTimeout((signal) =>
    fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal,
      headers: {
        "content-type": "application/json",
        "x-api-key": config.llm.anthropicKey as string,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: config.llm.anthropicModel,
        max_tokens: maxTokens,
        system,
        messages: [{ role: "user", content: prompt }],
      }),
    }),
  );
  if (!res.ok) throwForStatus("anthropic", res.status, await res.text());
  const json = (await res.json()) as {
    content: { text: string }[];
    usage?: { input_tokens: number; output_tokens: number };
  };
  const text = json.content.map((c) => c.text).join("");
  const used = (json.usage?.input_tokens ?? 0) + (json.usage?.output_tokens ?? 0);
  return {
    text,
    tokensApprox: used || Math.ceil((system.length + prompt.length + text.length) / 4),
    provider: "anthropic",
  };
}

async function openaiChat(
  system: string,
  prompt: string,
  maxTokens: number,
  options?: ChatOptions,
): Promise<RawCompletion> {
  const useJson = Boolean(options?.json || options?.jsonSchema);
  const res = await withTimeout((signal) =>
    fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal,
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${config.llm.openaiKey}`,
      },
      body: JSON.stringify({
        model: config.llm.openaiModel,
        max_tokens: maxTokens,
        ...(useJson ? { response_format: { type: "json_object" } } : {}),
        messages: [
          { role: "system", content: system },
          { role: "user", content: prompt },
        ],
      }),
    }),
  );
  if (!res.ok) throwForStatus("openai", res.status, await res.text());
  const json = (await res.json()) as {
    choices: { message: { content: string } }[];
    usage?: { total_tokens: number };
  };
  const text = json.choices[0]?.message?.content ?? "";
  const used = json.usage?.total_tokens ?? Math.ceil((system.length + prompt.length + text.length) / 4);
  return { text, tokensApprox: used, provider: "openai" };
}

// Local, keyless LLM via Ollama. No API key is ever required or stored.
// An optional JSON schema constrains the output to valid, well-typed JSON.
async function ollamaChat(
  system: string,
  prompt: string,
  maxTokens: number,
  options?: ChatOptions,
): Promise<RawCompletion> {
  const format = options?.jsonSchema ? options.jsonSchema : options?.json ? "json" : undefined;
  const res = await withTimeout((signal) =>
    fetch(`${config.llm.ollamaBaseUrl}/api/chat`, {
      method: "POST",
      signal,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        model: config.llm.ollamaModel,
        stream: false,
        ...(format ? { format } : {}),
        options: { temperature: format ? 0.5 : 0.85, num_predict: maxTokens },
        messages: [
          { role: "system", content: system },
          { role: "user", content: prompt },
        ],
      }),
    }),
  );
  if (!res.ok) throwForStatus("ollama", res.status, await res.text());
  const json = (await res.json()) as {
    message?: { content: string };
    prompt_eval_count?: number;
    eval_count?: number;
  };
  const text = json.message?.content ?? "";
  const used = (json.prompt_eval_count ?? 0) + (json.eval_count ?? 0);
  return {
    text,
    tokensApprox: used || Math.ceil((system.length + prompt.length + text.length) / 4),
    provider: "ollama",
  };
}

async function geminiChat(
  system: string,
  prompt: string,
  maxTokens: number,
  options?: ChatOptions,
): Promise<RawCompletion> {
  const useJson = Boolean(options?.json || options?.jsonSchema);
  const model = encodeURIComponent(config.llm.geminiModel);
  const res = await withTimeout((signal) =>
    fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      signal,
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": config.llm.geminiKey as string,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          maxOutputTokens: maxTokens,
          ...(useJson ? { responseMimeType: "application/json" } : {}),
        },
      }),
    }),
  );
  if (!res.ok) throwForStatus("gemini", res.status, await res.text());
  const json = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
    usageMetadata?: { totalTokenCount?: number };
  };
  const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  const used =
    json.usageMetadata?.totalTokenCount ?? Math.ceil((system.length + prompt.length + text.length) / 4);
  return { text, tokensApprox: used, provider: "gemini" };
}

async function invokeProvider(
  provider: "gemini" | "anthropic" | "openai" | "ollama",
  system: string,
  prompt: string,
  maxTokens: number,
  options?: ChatOptions,
): Promise<RawCompletion> {
  if (provider === "gemini") return geminiChat(system, prompt, maxTokens, options);
  if (provider === "anthropic") return anthropicChat(system, prompt, maxTokens);
  if (provider === "ollama") return ollamaChat(system, prompt, maxTokens, options);
  return openaiChat(system, prompt, maxTokens, options);
}

function recordUsage(tokens: number): void {
  globalCalls += 1;
  globalTokens += tokens;
  const scoped = usageContext.getStore();
  if (scoped) {
    scoped.llmCalls += 1;
    scoped.tokensApprox += tokens;
  }
}

/**
 * Returns a completion, or null when running in simulation mode (so the caller
 * uses its deterministic generator). Retries once on transient 429/5xx/network
 * failures, and resolves to null on any unrecoverable error so the autonomous
 * run never crashes.
 */
export async function chat(
  system: string,
  prompt: string,
  maxTokens = 900,
  jsonSchemaOrOptions?: unknown,
): Promise<RawCompletion | null> {
  const provider = config.llm.provider;
  if (provider === "simulation") return null;

  if (getCircuitState() === "open") {
    totalFallbacks += 1;
    logger.warn({ provider }, "LLM circuit breaker OPEN; returning fast fallback");
    return null;
  }

  const options: ChatOptions | undefined =
    jsonSchemaOrOptions &&
    typeof jsonSchemaOrOptions === "object" &&
    ("json" in jsonSchemaOrOptions || "jsonSchema" in jsonSchemaOrOptions)
      ? (jsonSchemaOrOptions as ChatOptions)
      : jsonSchemaOrOptions
        ? { json: true, jsonSchema: jsonSchemaOrOptions }
        : undefined;

  for (let attempt = 0; attempt < 2; attempt++) {
    const t0 = Date.now();
    try {
      const result = await invokeProvider(provider, system, prompt, maxTokens, options);
      const elapsed = Date.now() - t0;
      totalLatencyMs += elapsed;
      latencySamples += 1;
      lastLatencyMs = elapsed;
      consecutiveFailures = 0;
      circuitOpenedAt = null;
      lastError = null;
      recordUsage(result.tokensApprox);
      return result;
    } catch (err) {
      const retryable = err instanceof RetryableLlmError || (err as Error).name === "TypeError";
      if (attempt === 0 && retryable) {
        await new Promise((r) => setTimeout(r, 250 + Math.floor(Math.random() * 150)));
        continue;
      }
      totalFailures += 1;
      totalFallbacks += 1;
      consecutiveFailures += 1;
      lastError = (err as Error).message;
      if (consecutiveFailures >= CIRCUIT_FAILURE_THRESHOLD) {
        circuitOpenedAt = Date.now();
        logger.error({ provider, consecutiveFailures }, "LLM circuit breaker tripped OPEN for 30s");
      } else {
        logger.warn({ err: lastError, provider }, "LLM call failed; using deterministic fallback");
      }
      return null;
    }
  }
  return null;
}

/**
 * Convenience helper for structured JSON responses validated against a Zod schema.
 * Returns null if in simulation mode, on provider error, or if validation fails.
 */
export async function chatJson<T>(
  system: string,
  prompt: string,
  schema: ZodType<T, ZodTypeDef, unknown>,
  maxTokens = 700,
  jsonSchema?: unknown,
): Promise<T | null> {
  const raw = await chat(system, prompt, maxTokens, { json: true, jsonSchema });
  if (!raw) return null;
  try {
    const extracted = extractJson<unknown>(raw.text);
    const parsed = schema.safeParse(extracted);
    if (!parsed.success) {
      logger.warn(
        { issues: parsed.error.issues.length },
        "LLM JSON failed schema validation; using fallback",
      );
      return null;
    }
    return parsed.data;
  } catch (err) {
    logger.warn({ err: (err as Error).message }, "LLM JSON extraction failed; using fallback");
    return null;
  }
}

// Robustly pull the first JSON object/array out of a model response that may be
// wrapped in prose or markdown fences.
export function extractJson<T>(text: string): T {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.search(/[[{]/);
  if (start === -1) throw new Error("no JSON found in completion");
  const slice = candidate.slice(start);
  // Walk to the matching closing bracket to tolerate trailing text.
  const open = slice[0];
  const close = open === "{" ? "}" : "]";
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = 0; i < slice.length; i++) {
    const ch = slice[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
    } else if (ch === '"') inStr = true;
    else if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) return JSON.parse(slice.slice(0, i + 1)) as T;
    }
  }
  throw new Error("unterminated JSON in completion");
}
