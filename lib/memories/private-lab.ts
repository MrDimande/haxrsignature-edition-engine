import { createHmac, timingSafeEqual } from "node:crypto";
import { getNeonPool } from "../db/neon-client";
import { createPrivateEditionAccess } from "./private-access";

export const PRIVATE_LAB_EVENT = "neidyejosewedding";
export const PRIVATE_LAB_COOKIE = "haxr_private_memories_lab";

export function privateLabAccess(request: Request) {
  if (process.env.MEMORIES_PRIVATE_LAB !== "1" || process.env.VERCEL || process.env.VERCEL_ENV
    || !["127.0.0.1", "localhost"].includes(new URL(request.url).hostname)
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

export async function privateLabSubmitter(request: Request) {
  const access = privateLabAccess(request);
  const opening = process.env.MEMORIES_NEIDYEJOSEWEDDING_OPENS_AT;
  const secret = process.env.MEMORIES_PRIVATE_LAB_INTENT_SECRET;
  const token = request.headers.get("cookie")?.split(";")
    .map(part => part.trim()).find(part => part.startsWith(PRIVATE_LAB_COOKIE + "="))
    ?.slice(PRIVATE_LAB_COOKIE.length + 1);
  if (!access || !opening || !secret || secret.length < 32 || !token) return null;
  const opensAt = new Date(opening);
  if (!Number.isFinite(opensAt.getTime())) return null;
  const actor = await access.authorize(PRIVATE_LAB_EVENT, token, "submit", opensAt);
  if (!actor) return null;

  const seal = (photoId: string) => createHmac("sha256", secret)
    .update(JSON.stringify([PRIVATE_LAB_EVENT, actor.participantId, photoId]))
    .digest("hex");
  return {
    participantId: actor.participantId,
    seal,
    verifies(photoId: string, proof: unknown) {
      return typeof proof === "string" && /^[0-9a-f]{64}$/.test(proof)
        && timingSafeEqual(Buffer.from(seal(photoId), "hex"), Buffer.from(proof, "hex"));
    },
  };
}