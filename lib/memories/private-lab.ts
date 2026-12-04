import { createHmac, timingSafeEqual } from "node:crypto";
import { getNeonPool } from "../db/neon-client";
import { createPrivateEditionAccess, privateEditionSchedule } from "./private-access";

export const PRIVATE_LAB_EVENT = "neidyejosewedding";
export const PRIVATE_LAB_COOKIE = "haxr_private_memories_lab";

export function readPrivateLabCookie(request: Request): string {
  return (
    request.headers
      .get("cookie")
      ?.split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(PRIVATE_LAB_COOKIE + "="))
      ?.slice(PRIVATE_LAB_COOKIE.length + 1) ?? ""
  );
}

export function resolvePrivateLabOpening(): Date | null {
  const opening = process.env.MEMORIES_NEIDYEJOSEWEDDING_OPENS_AT;
  if (!opening) return null;
  const opensAt = new Date(opening);
  return Number.isFinite(opensAt.getTime()) ? opensAt : null;
}

function normalizeHostname(raw: string): string {
  const trimmed = raw.trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0] ?? "";
  return trimmed.replace(/:\d+$/, "");
}

function extractRequestHostname(request: Request): string {
  const raw =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request.headers.get("host")?.trim() ||
    new URL(request.url).host;
  return normalizeHostname(raw);
}

function isAuthorizedLabHost(request: Request): boolean {
  const vercelEnv = process.env.VERCEL_ENV?.trim().toLowerCase();
  if (vercelEnv === "production") return false;

  const hostname = extractRequestHostname(request);
  if (!hostname) return false;

  if (!process.env.VERCEL && !vercelEnv) {
    return hostname === "127.0.0.1" || hostname === "localhost";
  }

  if (vercelEnv !== "preview" || process.env.MEMORIES_PRIVATE_LAB_ALLOW_PREVIEW !== "1") {
    return false;
  }

  if (!hostname.endsWith(".vercel.app") || hostname.includes("haxrsignature.com")) {
    return false;
  }

  const allowedHosts = new Set(
    [
      process.env.VERCEL_URL,
      process.env.VERCEL_BRANCH_URL,
      ...(process.env.MEMORIES_PRIVATE_PREVIEW_HOSTS ?? "").split(","),
    ]
      .map((entry) => normalizeHostname(entry ?? ""))
      .filter((entry) => entry.endsWith(".vercel.app") && !entry.includes("haxrsignature.com")),
  );

  return allowedHosts.has(hostname);
}

export function privateLabAccess(request: Request) {
  if (process.env.MEMORIES_PRIVATE_LAB !== "1"
    || !isAuthorizedLabHost(request)
    || process.env.DATABASE_PROVIDER !== "neon" || process.env.STORAGE_PROVIDER !== "r2-s3"
    || process.env.CLOUDFLARE_R2_ENDPOINT !== "https://358ad837bbe4517978bda64028c54ef5.r2.cloudflarestorage.com"
    || process.env.CLOUDFLARE_R2_BUCKET_NAME !== "haxr-plus-memories-lab") return null;
  let url: URL;
  try {
    url = new URL(process.env.DATABASE_URL ?? "");
  } catch {
    return null;
  }
  if (!/^ep-cool-butterfly-bel7hcb8(?:-pooler)?\.c-[0-9]+\.[a-z0-9-]+\.aws\.neon\.tech$/.test(url.hostname)
     || url.pathname !== "/plus_memories_lab" || url.username !== "haxr_memories_lab_runtime") return null;
  return createPrivateEditionAccess(getNeonPool());
}

export type PrivateLabSubmitter = {
  participantId: string;
  seal: (photoId: string) => string;
  verifies: (photoId: string, proof: unknown) => boolean;
};

export type PrivateLabSubmitterOutcome =
  | { ok: true; actor: PrivateLabSubmitter }
  | { ok: false; status: number; code: string; error: string };

export async function privateLabSubmitterDetailed(request: Request): Promise<PrivateLabSubmitterOutcome> {
  const access = privateLabAccess(request);
  const opensAt = resolvePrivateLabOpening();
  const secret = process.env.MEMORIES_PRIVATE_LAB_INTENT_SECRET;
  if (!access || !opensAt || !secret || secret.length < 32) {
    return { ok: false, status: 403, code: "PRIVATE_ACCESS_PENDING", error: "O acesso privado encontra-se fechado." };
  }
  const token = readPrivateLabCookie(request);
  if (!token) {
    return { ok: false, status: 403, code: "PRIVATE_SESSION_REQUIRED", error: "Autentique-se com a sua credencial individual." };
  }

  const auth = await access.authorizeDetailed(PRIVATE_LAB_EVENT, token, "submit", opensAt);
  if (!auth.ok) {
    const map: Record<typeof auth.reason, { code: string; error: string }> = {
      missing: { code: "PRIVATE_SESSION_REQUIRED", error: "Autentique-se com a sua credencial individual." },
      invalid: { code: "PRIVATE_SESSION_REQUIRED", error: "A sua sessão privada não é válida. Volte a autenticar-se." },
      revoked: { code: "SESSION_REVOKED", error: "O seu acesso individual foi revogado. Contacte a equipa HAXR se precisar de nova emissão." },
      expired: { code: "PRIVATE_SESSION_EXPIRED", error: "A sua sessão privada de 24 horas expirou. Utilize uma credencial válida." },
      denied: { code: "ACCESS_DENIED", error: "Este perfil de acesso não autoriza o envio de memórias." },
      window_before: { code: "EVENT_WINDOW_CLOSED", error: "A janela de envios ainda não foi aberta." },
      window_after: { code: "EVENT_WINDOW_CLOSED", error: "A janela oficial de 14 dias para envios já foi encerrada." },
    };
    return { ok: false, status: 403, ...map[auth.reason] };
  }

  const seal = (photoId: string) => createHmac("sha256", secret)
    .update(JSON.stringify([PRIVATE_LAB_EVENT, auth.participantId, photoId]))
    .digest("hex");
  return {
    ok: true,
    actor: {
      participantId: auth.participantId,
      seal,
      verifies(photoId: string, proof: unknown) {
        return typeof proof === "string" && /^[0-9a-f]{64}$/.test(proof)
          && timingSafeEqual(Buffer.from(seal(photoId), "hex"), Buffer.from(proof, "hex"));
      },
    },
  };
}

export async function privateLabSubmitter(request: Request): Promise<PrivateLabSubmitter | null> {
  const outcome = await privateLabSubmitterDetailed(request);
  return outcome.ok ? outcome.actor : null;
}

export function resolvePrivateLabScheduleIso() {
  const opensAt = resolvePrivateLabOpening();
  if (!opensAt) return null;
  const schedule = privateEditionSchedule(opensAt);
  return {
    opensAt: schedule.opensAt.toISOString(),
    closesAt: schedule.closesAt.toISOString(),
    retainUntil: schedule.retainUntil.toISOString(),
  };
}
export async function withPrivateLabRecipient<T>(
  participantId: string,
  action: (access: ReturnType<typeof createPrivateEditionAccess>) => Promise<T>,
): Promise<T> {
  const client = await getNeonPool().connect();
  let releaseError: Error | undefined;
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))",
      ["memories-private:" + PRIVATE_LAB_EVENT + ":" + participantId]);
    const result = await action(createPrivateEditionAccess(client));
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch { releaseError = new Error("Private lab rollback failed"); }
    throw error;
  } finally { client.release(releaseError); }
}
