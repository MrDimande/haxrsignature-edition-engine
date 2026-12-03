import { createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { assertSameOriginRequest, isHttpsRequest } from "./request-security";

export const MEMORIES_GUEST_SESSION_TTL_SECONDS = 24 * 60 * 60;
const GUEST_COOKIE_PREFIX = "haxr_memories_guest_";

export type MemoriesGuestSessionPayload = {
  v: 1;
  role: "guest";
  slug: string;
  sid: string;
  ver: string;
  iat: number;
  exp: number;
};

export type GuestSessionIssueResult =
  | { ok: true; token: string; expiresAt: string }
  | { ok: false; code: "GUEST_SESSION_UNCONFIGURED"; error: string };

export type GuestSessionVerifyResult =
  | { ok: true; session: MemoriesGuestSessionPayload }
  | {
      ok: false;
      reason:
        | "unconfigured"
        | "missing"
        | "malformed"
        | "invalid_signature"
        | "invalid_role"
        | "slug_mismatch"
        | "expired"
        | "revoked";
    };

const globalForSecret = globalThis as typeof globalThis & {
  __haxrMemoriesEphemeralGuestSecret?: string;
};

function isLocalDevOrTestRuntime(
  env: Readonly<Record<string, string | undefined>> = process.env
): boolean {
  if (env.VERCEL === "1") return false;
  if (env.VERCEL_ENV?.trim()) return false;
  return env.NODE_ENV !== "production";
}

function resolveGuestSessionSecret(
  env: Readonly<Record<string, string | undefined>> = process.env
): string | null {
  const configured = env.MEMORIES_GUEST_SESSION_SECRET?.trim() ?? "";
  if (configured.length >= 16) {
    return configured;
  }

  if (isLocalDevOrTestRuntime(env)) {
    if (!globalForSecret.__haxrMemoriesEphemeralGuestSecret) {
      globalForSecret.__haxrMemoriesEphemeralGuestSecret = randomBytes(32).toString("hex");
    }
    return globalForSecret.__haxrMemoriesEphemeralGuestSecret;
  }

  return null;
}

function currentSessionVersion(
  env: Readonly<Record<string, string | undefined>> = process.env
): string {
  return env.MEMORIES_GUEST_SESSION_VERSION?.trim() || "1";
}

function getRevokedBeforeMs(
  env: Readonly<Record<string, string | undefined>> = process.env
): number | null {
  const raw = env.MEMORIES_GUEST_SESSION_REVOKED_BEFORE?.trim();
  if (!raw) return null;
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

export function getMemoriesGuestCookieName(slug: string): string {
  const safeSlug = slug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "");
  return `${GUEST_COOKIE_PREFIX}${safeSlug}`;
}

function signPayload(encodedPayload: string, secret: string): string {
  return createHmac("sha256", secret)
    .update(`haxr-memories-guest-v1:${encodedPayload}`)
    .digest("base64url");
}

function parseCookies(cookieHeader: string | null): Map<string, string> {
  const cookies = new Map<string, string>();
  if (!cookieHeader) return cookies;

  for (const part of cookieHeader.split(";")) {
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0) continue;
    const name = part.slice(0, eqIndex).trim();
    const val = part.slice(eqIndex + 1).trim();
    if (name && val) {
      cookies.set(name, val);
    }
  }
  return cookies;
}

export function issueMemoriesGuestSessionToken(
  canonicalSlug: string,
  options?: { nowMs?: number; ttlSeconds?: number }
): GuestSessionIssueResult {
  const secret = resolveGuestSessionSecret();
  if (!secret) {
    return {
      ok: false,
      code: "GUEST_SESSION_UNCONFIGURED",
      error: "Sessão de convidados indisponível.",
    };
  }

  const nowMs = options?.nowMs ?? Date.now();
  const iat = Math.floor(nowMs / 1000);
  const ttl = options?.ttlSeconds ?? MEMORIES_GUEST_SESSION_TTL_SECONDS;
  const exp = iat + ttl;

  const payload: MemoriesGuestSessionPayload = {
    v: 1,
    role: "guest",
    slug: canonicalSlug.trim().toLowerCase(),
    sid: randomUUID(),
    ver: currentSessionVersion(),
    iat,
    exp,
  };

  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signPayload(encoded, secret);

  return {
    ok: true,
    token: `${encoded}.${sig}`,
    expiresAt: new Date(exp * 1000).toISOString(),
  };
}

export function verifyMemoriesGuestSessionToken(
  token: string,
  expectedCanonicalSlug: string,
  options?: { nowMs?: number }
): GuestSessionVerifyResult {
  const secret = resolveGuestSessionSecret();
  if (!secret) {
    return { ok: false, reason: "unconfigured" };
  }

  const trimmed = token.trim();
  const dotIdx = trimmed.indexOf(".");
  if (dotIdx <= 0 || dotIdx === trimmed.length - 1 || trimmed.indexOf(".", dotIdx + 1) !== -1) {
    return { ok: false, reason: "malformed" };
  }

  const encoded = trimmed.slice(0, dotIdx);
  const providedSig = trimmed.slice(dotIdx + 1);
  const expectedSig = signPayload(encoded, secret);

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    providedBuf.length !== expectedBuf.length ||
    !timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return { ok: false, reason: "invalid_signature" };
  }

  let payload: MemoriesGuestSessionPayload;
  try {
    const rawJson = Buffer.from(encoded, "base64url").toString("utf8");
    payload = JSON.parse(rawJson) as MemoriesGuestSessionPayload;
  } catch {
    return { ok: false, reason: "malformed" };
  }

  if (
    !payload ||
    payload.v !== 1 ||
    payload.role !== "guest" ||
    typeof payload.slug !== "string" ||
    typeof payload.iat !== "number" ||
    typeof payload.exp !== "number"
  ) {
    return { ok: false, reason: payload?.role !== "guest" ? "invalid_role" : "malformed" };
  }

  if (payload.slug !== expectedCanonicalSlug.trim().toLowerCase()) {
    return { ok: false, reason: "slug_mismatch" };
  }

  const nowSeconds = Math.floor((options?.nowMs ?? Date.now()) / 1000);
  if (nowSeconds >= payload.exp) {
    return { ok: false, reason: "expired" };
  }

  if (payload.ver !== currentSessionVersion()) {
    return { ok: false, reason: "revoked" };
  }

  const revokedBeforeMs = getRevokedBeforeMs();
  if (revokedBeforeMs !== null && payload.iat * 1000 < revokedBeforeMs) {
    return { ok: false, reason: "revoked" };
  }

  return { ok: true, session: payload };
}

export function verifyMemoriesGuestSessionRequest(
  request: Request,
  expectedCanonicalSlug: string,
  options?: { nowMs?: number }
): GuestSessionVerifyResult {
  const cookies = parseCookies(request.headers.get("cookie"));
  const cookieName = getMemoriesGuestCookieName(expectedCanonicalSlug);
  const token = cookies.get(cookieName);
  if (!token) {
    return { ok: false, reason: "missing" };
  }
  return verifyMemoriesGuestSessionToken(token, expectedCanonicalSlug, options);
}

export function buildGuestSessionSetCookieHeader(
  canonicalSlug: string,
  token: string,
  request: Request
): string {
  const name = getMemoriesGuestCookieName(canonicalSlug);
  const secureFlag = isHttpsRequest(request) ? "; Secure" : "";
  return `${name}=${token}; Path=/api/memories; HttpOnly; SameSite=Lax; Max-Age=${MEMORIES_GUEST_SESSION_TTL_SECONDS}${secureFlag}`;
}

export function buildGuestSessionClearCookieHeader(
  canonicalSlug: string,
  request: Request
): string {
  const name = getMemoriesGuestCookieName(canonicalSlug);
  const secureFlag = isHttpsRequest(request) ? "; Secure" : "";
  return `${name}=; Path=/api/memories; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag}`;
}

// This event requires individual guest identity. The legacy cookie cannot carry it.
export const PRIVATE_MEMORIES_EVENT = "neidyejosewedding";

export function privateMemoriesAccessPending() {
  return NextResponse.json(
    { success: false, code: "PRIVATE_ACCESS_PENDING", error: "O acesso individual a esta edição está em preparação." },
    { status: 403, headers: { "Cache-Control": "private, no-store" } }
  );
}

export function requireMemoriesGuestSession(
  request: Request,
  expectedCanonicalSlug: string
):
  | { ok: true; session: MemoriesGuestSessionPayload }
  | { ok: false; response: NextResponse } {
  const originCheck = assertSameOriginRequest(request);
  if (!originCheck.ok) {
    return originCheck;
  }

  if (expectedCanonicalSlug === PRIVATE_MEMORIES_EVENT) {
    return { ok: false, response: privateMemoriesAccessPending() };
  }

  const verified = verifyMemoriesGuestSessionRequest(request, expectedCanonicalSlug);
  if (!verified.ok) {
    if (verified.reason === "unconfigured") {
      return {
        ok: false,
        response: NextResponse.json(
          { success: false, code: "GUEST_SESSION_UNCONFIGURED", error: "Sessão temporariamente indisponível." },
          { status: 503, headers: { "Cache-Control": "no-store" } }
        ),
      };
    }

    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          code: "GUEST_SESSION_REQUIRED",
          error: "Sessão do evento inválida ou expirada. Recarregue a página e tente novamente.",
        },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      ),
    };
  }

  return verified;
}
