import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { INVITATIONS } from "@data/invitations";
import {
  NATANIEL_ATALIA_AUDIO_BYTES,
  NATANIEL_ATALIA_AUDIO_SHA256,
} from "@lib/nataniel-atalia-wedding/audio";
import { NATANIEL_ATALIA_SLUG } from "@lib/nataniel-atalia-wedding/event-details";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type VerifiedAudioCache = {
  filePath: string;
  size: number;
  sha256: string;
};

let cachedVerifiedAudio: VerifiedAudioCache | null = null;

function isVercelDeploymentRuntime(): boolean {
  return process.env.VERCEL === "1" || Boolean(process.env.VERCEL_ENV?.trim());
}

function isBlockedPublicProductionDraft(): boolean {
  const isProd =
    process.env.VERCEL_ENV === "production" &&
    process.env.NODE_ENV === "production";
  const invitation = INVITATIONS[NATANIEL_ATALIA_SLUG];
  return isProd && (!invitation || invitation.status !== "active");
}

function resolveVerifiedLocalAudioFile():
  | { ok: true; filePath: string; size: number }
  | { ok: false; status: number; reason: string } {
  // Never expose local container filesystem reads in Vercel Preview or Production deployments
  if (isVercelDeploymentRuntime() || isBlockedPublicProductionDraft()) {
    return { ok: false, status: 404, reason: "vercel_filesystem_disabled" };
  }

  const configuredPath = process.env.NATANIEL_ATALIA_LOCAL_AUDIO_PATH?.trim();
  if (!configuredPath) {
    return { ok: false, status: 404, reason: "audio_source_not_configured" };
  }

  if (
    configuredPath.includes("\0") ||
    /(?:^|[\\/])\.\.(?:[\\/]|$)/.test(configuredPath) ||
    !path.isAbsolute(configuredPath) ||
    !/\.mp3$/i.test(configuredPath)
  ) {
    return { ok: false, status: 404, reason: "invalid_audio_path" };
  }

  let realPath: string;
  let stat: fs.Stats;
  try {
    realPath = fs.realpathSync(configuredPath);
    if (!/\.mp3$/i.test(realPath)) {
      return { ok: false, status: 404, reason: "invalid_audio_path" };
    }
    stat = fs.statSync(realPath);
  } catch {
    return { ok: false, status: 404, reason: "audio_file_unavailable" };
  }

  if (!stat.isFile() || stat.size !== NATANIEL_ATALIA_AUDIO_BYTES) {
    return { ok: false, status: 500, reason: "audio_size_mismatch" };
  }

  if (
    cachedVerifiedAudio &&
    cachedVerifiedAudio.filePath === realPath &&
    cachedVerifiedAudio.size === stat.size &&
    cachedVerifiedAudio.sha256 === NATANIEL_ATALIA_AUDIO_SHA256
  ) {
    return { ok: true, filePath: realPath, size: stat.size };
  }

  const fileBuffer = fs.readFileSync(realPath);
  const actualSha = crypto.createHash("sha256").update(fileBuffer).digest("hex");
  if (actualSha !== NATANIEL_ATALIA_AUDIO_SHA256) {
    return { ok: false, status: 500, reason: "audio_hash_mismatch" };
  }

  cachedVerifiedAudio = {
    filePath: realPath,
    size: stat.size,
    sha256: actualSha,
  };

  return { ok: true, filePath: realPath, size: stat.size };
}

function buildAudioHeaders(size: number, contentLength: number, extra?: Record<string, string>) {
  return {
    "Content-Type": "audio/mpeg",
    "Accept-Ranges": "bytes",
    "Content-Length": String(contentLength),
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Audio-Sha256": NATANIEL_ATALIA_AUDIO_SHA256,
    ...(extra ?? {}),
  };
}

export async function HEAD() {
  const verified = resolveVerifiedLocalAudioFile();
  if (!verified.ok) {
    return new NextResponse(null, { status: verified.status });
  }
  return new NextResponse(null, {
    status: 200,
    headers: buildAudioHeaders(verified.size, verified.size),
  });
}

export async function GET(request: Request) {
  const verified = resolveVerifiedLocalAudioFile();
  if (!verified.ok) {
    return NextResponse.json(
      { success: false, error: "Áudio não disponível neste ambiente." },
      { status: verified.status, headers: { "Cache-Control": "no-store" } }
    );
  }

  const totalSize = verified.size;
  const rangeHeader = request.headers.get("range");

  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
    if (!match) {
      return new NextResponse(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${totalSize}` },
      });
    }

    const start = match[1] ? Number.parseInt(match[1], 10) : 0;
    const end = match[2]
      ? Math.min(Number.parseInt(match[2], 10), totalSize - 1)
      : totalSize - 1;

    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start < 0 ||
      end < start ||
      start >= totalSize
    ) {
      return new NextResponse(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${totalSize}` },
      });
    }

    const chunkSize = end - start + 1;
    const fd = await fs.promises.open(verified.filePath, "r");
    try {
      const slice = Buffer.allocUnsafe(chunkSize);
      await fd.read(slice, 0, chunkSize, start);
      return new NextResponse(slice, {
        status: 206,
        headers: buildAudioHeaders(totalSize, chunkSize, {
          "Content-Range": `bytes ${start}-${end}/${totalSize}`,
        }),
      });
    } finally {
      await fd.close();
    }
  }

  const body = await fs.promises.readFile(verified.filePath);
  return new NextResponse(body, {
    status: 200,
    headers: buildAudioHeaders(totalSize, body.length),
  });
}
