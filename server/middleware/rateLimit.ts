import type { Request, Response, NextFunction } from "express";
import { getStore } from "../redis";

// Store-backed fixed-window rate limiter: uses Redis INCR+EXPIRE when Redis is
// enabled (distributed across instances) and falls back cleanly to MemoryStore
// in single-instance mode. Only throttles write methods; read polling passes.
export function rateLimit(opts: { windowMs: number; max: number; prefix?: string }) {
  const windowSec = Math.max(1, Math.ceil(opts.windowMs / 1000));
  const prefix = opts.prefix ?? "default";

  return async (req: Request, res: Response, next: NextFunction) => {
    if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") {
      return next();
    }

    try {
      const windowBucket = Math.floor(Date.now() / opts.windowMs);
      const ip = req.ip ?? "global";
      const key = `vidyaloop:rl:${prefix}:${ip}:${windowBucket}`;
      const count = await getStore().incrWithTtl(key, windowSec);

      res.setHeader("X-RateLimit-Limit", String(opts.max));
      res.setHeader("X-RateLimit-Remaining", String(Math.max(0, opts.max - count)));

      if (count > opts.max) {
        const resetMs = (windowBucket + 1) * opts.windowMs - Date.now();
        res.setHeader("Retry-After", String(Math.max(1, Math.ceil(resetMs / 1000))));
        return res.status(429).json({ error: "rate limit exceeded — slow down" });
      }
    } catch {
      // Never block legitimate users if the rate-limit store hiccups.
    }
    next();
  };
}
