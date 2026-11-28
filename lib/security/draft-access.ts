import crypto from "node:crypto";
import type { Metadata } from "next";

export const MIN_DRAFT_PREVIEW_SECRET_LEN = 32;
export const MAX_DRAFT_PREVIEW_TTL_SECONDS = 7 * 24 * 60 * 60;

export type DraftAccessDecision =
  | {
      allowed: true;
      reason:
        | "active_invitation"
        | "local_development"
        | "signed_preview_token";
    }
  | {
      allowed: false;
      reason:
        | "secret_unconfigured"
        | "missing_token"
        | "malformed_token"
        | "expired_token"
        | "slug_mismatch"
        | "invalid_signature";
    };

function getPreviewSecret(
  env: Readonly<Record<string, string | undefined>> = process.env
): string | null {
  const raw = env.HAXR_DRAFT_PREVIEW_SECRET?.trim() ?? "";
  if (raw.length < MIN_DRAFT_PREVIEW_SECRET_LEN) return null;
  return raw;
}

export function isAuthorizedLocalDevRuntime(
  env: Readonly<Record<string, string | undefined>> = process.env
): boolean {
  if (env.VERCEL === "1") return false;
  if (env.VERCEL_ENV?.trim()) return false;
  return env.NODE_ENV === "development";
}

function computePreviewHmac(
  slug: string,
  expUnix: number,
  secret: string
): Buffer {
  return crypto
    .createHmac("sha256", secret)
    .update(`haxr-draft-preview:v1:${slug.trim().toLowerCase()}:${expUnix}`)
    .digest();
}

export function signDraftPreviewToken(input: {
  slug: string;
  expiresAtUnix: number;
  secret: string;
}): string {
  const normalizedSlug = input.slug.trim().toLowerCase();
  if (!normalizedSlug) {
    throw new Error("Slug obrigatório para assinatura do token de preview.");
  }
  if (!Number.isSafeInteger(input.expiresAtUnix) || input.expiresAtUnix <= 0) {
    throw new Error("Timestamp de expiração inválido.");
  }
  if (input.secret.trim().length < MIN_DRAFT_PREVIEW_SECRET_LEN) {
    throw new Error(
      `HAXR_DRAFT_PREVIEW_SECRET deve ter pelo menos ${MIN_DRAFT_PREVIEW_SECRET_LEN} caracteres.`
    );
  }
  const sig = computePreviewHmac(
    normalizedSlug,
    input.expiresAtUnix,
    input.secret.trim()
  ).toString("base64url");
  return `${normalizedSlug}.${input.expiresAtUnix}.${sig}`;
}

export function canAccessDraftInvitation(input: {
  status: string;
  slug: string;
  previewToken?: string | null;
  nowUnix?: number;
  env?: Readonly<Record<string, string | undefined>>;
}): DraftAccessDecision {
  if (input.status === "active") {
    return { allowed: true, reason: "active_invitation" };
  }

  const env = input.env ?? process.env;
  if (isAuthorizedLocalDevRuntime(env)) {
    return { allowed: true, reason: "local_development" };
  }

  const secret = getPreviewSecret(env);
  if (!secret) {
    return { allowed: false, reason: "secret_unconfigured" };
  }

  const token = input.previewToken?.trim() ?? "";
  if (!token) {
    return { allowed: false, reason: "missing_token" };
  }

  const parts = token.split(".");
  if (parts.length !== 3) {
    return { allowed: false, reason: "malformed_token" };
  }

  const [tokenSlug, expRaw, sigB64] = parts;
  const normalizedExpectedSlug = input.slug.trim().toLowerCase();
  if (!tokenSlug || tokenSlug !== normalizedExpectedSlug) {
    return { allowed: false, reason: "slug_mismatch" };
  }

  if (!/^\d+$/.test(expRaw)) {
    return { allowed: false, reason: "malformed_token" };
  }

  const expUnix = Number.parseInt(expRaw, 10);
  const nowUnix = input.nowUnix ?? Math.floor(Date.now() / 1000);
  if (
    !Number.isSafeInteger(expUnix) ||
    expUnix <= nowUnix ||
    expUnix - nowUnix > MAX_DRAFT_PREVIEW_TTL_SECONDS
  ) {
    return { allowed: false, reason: "expired_token" };
  }

  if (!/^[A-Za-z0-9_-]+$/.test(sigB64)) {
    return { allowed: false, reason: "malformed_token" };
  }

  let providedSig: Buffer;
  try {
    providedSig = Buffer.from(sigB64, "base64url");
  } catch {
    return { allowed: false, reason: "malformed_token" };
  }

  const expectedSig = computePreviewHmac(normalizedExpectedSlug, expUnix, secret);
  if (
    providedSig.length !== expectedSig.length ||
    !crypto.timingSafeEqual(providedSig, expectedSig)
  ) {
    return { allowed: false, reason: "invalid_signature" };
  }

  return { allowed: true, reason: "signed_preview_token" };
}

export function getDraftMetadataPolicy(
  status: string,
  baseRobots?: Metadata["robots"]
): Pick<Metadata, "robots" | "referrer"> {
  if (status === "active") {
    return {
      robots: baseRobots ?? { index: false, follow: false },
    };
  }
  return {
    robots: { index: false, follow: false, nocache: true },
    referrer: "no-referrer",
  };
}
