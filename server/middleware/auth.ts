import { createHmac, timingSafeEqual } from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import { config } from "../config";

export const SESSION_COOKIE = "vidyaloop_session";
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export interface AuthRequest extends Request {
  authAccountId?: string;
}

function sign(payloadB64: string): string {
  return createHmac("sha256", config.sessionSecret).update(payloadB64).digest("base64url");
}

export function issueSessionToken(accountId: string): string {
  const payload = JSON.stringify({ sub: accountId, exp: Date.now() + TOKEN_TTL_MS });
  const payloadB64 = Buffer.from(payload, "utf8").toString("base64url");
  return `${payloadB64}.${sign(payloadB64)}`;
}

export function verifySessionToken(token: string): string | null {
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const payloadB64 = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = sign(payloadB64);

  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as {
      sub?: string;
      exp?: number;
    };
    if (!parsed.sub || !parsed.exp || Date.now() > parsed.exp) return null;
    return parsed.sub;
  } catch {
    return null;
  }
}

export function parseCookies(header: string | undefined): Record<string, string> {
  if (!header) return {};
  const out: Record<string, string> = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    try {
      out[k] = decodeURIComponent(v);
    } catch {
      out[k] = v;
    }
  }
  return out;
}

export function extractAccountId(req: Request): string | null {
  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE];
  if (cookieToken) {
    const sub = verifySessionToken(cookieToken);
    if (sub) return sub;
  }
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    return verifySessionToken(authHeader.slice(7).trim());
  }
  return null;
}

export function setAuthCookie(res: Response, accountId: string): void {
  const token = issueSessionToken(accountId);
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: config.isProd,
    maxAge: TOKEN_TTL_MS,
    path: "/",
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE, { sameSite: "strict", path: "/" });
}

/**
 * Defense-in-depth CSRF guard for state-mutating API endpoints.
 * Complements SameSite=Strict cookies by validating browser Origin / Sec-Fetch-Site
 * headers on non-safe HTTP methods against the request Host.
 */
export function csrfProtection(req: Request, res: Response, next: NextFunction): void {
  if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") {
    return next();
  }

  const fetchSite = req.header("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "same-site" && fetchSite !== "none") {
    res.status(403).json({ error: "cross-site request blocked" });
    return;
  }

  const host = req.get("host");
  const origin = req.header("origin");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) {
        res.status(403).json({ error: "cross-site request blocked" });
        return;
      }
    } catch {
      res.status(403).json({ error: "invalid request origin" });
      return;
    }
  }

  next();
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const accountId = extractAccountId(req);
  if (!accountId) {
    res.status(401).json({ error: "authentication required" });
    return;
  }
  req.authAccountId = accountId;
  next();
}
