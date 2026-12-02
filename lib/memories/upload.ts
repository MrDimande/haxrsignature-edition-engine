import { randomUUID } from "node:crypto";
import { getEditionDatabaseProvider } from "@lib/db";
import { publicMutationRateLimit } from "@lib/security/mutation-rate-limit";
import { RATE_LIMITS } from "@lib/security/rate-limit";
import {
  isWithinMemoriesWindow,
  resolveMemoriesConfig,
  type MemoriesEventConfig,
} from "./config";
import {
  buildStoragePath,
  matchesMagicBytes,
  normalizeUploadFileName,
  resolveContentType,
} from "@lib/jessica-samuel-wedding/photo-wall/validation";
import { getPhotoUploadIntentRepository } from "@lib/jessica-samuel-wedding/photo-wall/upload-intent-store";
import {
  isMemoriesWriteFrozen,
  STORAGE_WRITE_FROZEN_CODE,
  STORAGE_WRITE_FROZEN_MESSAGE,
  getMemoriesStorageProvider,
  assertCanonicalStoragePath,
} from "./storage";

// ──────────────────────────────────────────────
// Types
// ──────────────────────────────────────────────

export type MemoryUploadIntentInput = {
  slug: string;
  fileName: string;
  contentType: string;
  fileSizeBytes: number;
  guestName?: string;
  caption?: string;
  challengeId?: string;
  tableId?: string;
  participantId?: string;
};

export type MemoryUploadIntentResult =
  | {
      success: true;
      photoId: string;
      uploadUrl: string;
      storagePath: string;
      expiresAt: string;
      resolvedContentType: string;
    }
  | { success: false; error: string; code?: string; retryAfterSeconds?: number };

export type MemoryCompleteInput = {
  slug: string;
  photoId: string;
  guestName?: string;
  caption?: string;
  challengeId?: string;
  tableId?: string;
  participantId?: string;
};

export type MemoriesUploadRuntimeOptions = {
  now?: Date;
  configOverrides?: Partial<MemoriesEventConfig>;
};

// ──────────────────────────────────────────────
// Signed URL (testable seam de compatibilidade)
// ──────────────────────────────────────────────

type SignedUploadUrlResult = {
  signedUrl: string | null;
  error?: string;
};

type SignedUploadUrlFn = (
  bucketName: string,
  storagePath: string
) => Promise<SignedUploadUrlResult>;

let legacySignedUploadUrlTestSeam: SignedUploadUrlFn | null = null;

// ──────────────────────────────────────────────
// Validadores locais parametrizados pelo evento
// ──────────────────────────────────────────────

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE_TABLE_ID_REGEX = /^[a-zA-Z0-9_-]{1,12}$/;

function formatMegabytes(bytes: number): string {
  return String(Math.max(1, Math.round(bytes / (1024 * 1024))));
}

function validateEventContentType(
  contentType: string,
  config: MemoriesEventConfig
): string | null {
  const accepted = new Set([
    ...config.acceptedImageMimeTypes,
    ...config.acceptedVideoMimeTypes,
  ]);
  if (!accepted.has(contentType)) {
    return "Tipo não suportado. Use foto (JPEG, PNG, HEIC) ou vídeo (MP4, MOV).";
  }
  return null;
}

function maxBytesForConfigContentType(
  contentType: string,
  config: MemoriesEventConfig
): number {
  return contentType.startsWith("video/")
    ? config.maxVideoFileSizeBytes
    : config.maxImageFileSizeBytes;
}

function validateEventFileSize(
  fileSizeBytes: number,
  contentType: string,
  config: MemoriesEventConfig
): string | null {
  if (!Number.isInteger(fileSizeBytes) || fileSizeBytes <= 0) {
    return "Tamanho de ficheiro inválido.";
  }

  const limit = maxBytesForConfigContentType(contentType, config);
  if (fileSizeBytes > limit) {
    const kind = contentType.startsWith("video/") ? "vídeo" : "ficheiro";
    return `O ${kind} excede o limite de ${formatMegabytes(limit)} MB.`;
  }
  return null;
}

function validateEventGuestName(
  guestName: string | undefined,
  config: MemoriesEventConfig
): string | null {
  if (!guestName?.trim()) return null;
  if (guestName.trim().length > config.maxGuestNameLength) {
    return "Nome demasiado longo.";
  }
  return null;
}

function validateEventCaption(
  caption: string | undefined,
  config: MemoriesEventConfig
): string | null {
  if (!caption?.trim()) return null;
  if (caption.trim().length > config.maxCaptionLength) {
    return "Legenda demasiado longa.";
  }
  return null;
}

function validateParticipantId(participantId?: string): string | null {
  if (!participantId?.trim()) return null;
  const trimmed = participantId.trim();
  if (trimmed.length > 36 || !UUID_V4_REGEX.test(trimmed)) {
    return "ID de participante inválido.";
  }
  return null;
}

function validateEventChallengeId(
  challengeId: string | undefined,
  config: MemoriesEventConfig
): string | null {
  if (!challengeId?.trim()) return null; // Momento livre (sem desafio) é sempre válido
  const trimmed = challengeId.trim();
  if (!config.challengeWhitelist.includes(trimmed)) {
    return "ID de desafio inválido.";
  }
  return null;
}

function validateEventTableId(
  tableId: string | undefined,
  config: MemoriesEventConfig
): string | null {
  if (!tableId?.trim()) return null;
  const trimmed = tableId.trim();

  if (config.tablePolicy === "none") {
    return "Selecção de mesa não disponível para este evento.";
  }

  if (!SAFE_TABLE_ID_REGEX.test(trimmed)) {
    return "Número de mesa inválido.";
  }

  if (config.tablePolicy === "whitelist" && config.tableIds.length > 0) {
    if (!config.tableIds.includes(trimmed)) {
      return "Mesa não encontrada na lista oficial deste evento.";
    }
  }

  return null;
}

function applyConfigOverrides(
  base: MemoriesEventConfig,
  overrides?: Partial<MemoriesEventConfig>
): MemoriesEventConfig {
  if (!overrides) return base;
  return { ...base, ...overrides };
}

// ──────────────────────────────────────────────
// Upload Intent (genérico multi-evento)
// ──────────────────────────────────────────────

export async function createMemoryUploadIntent(
  input: MemoryUploadIntentInput,
  request: Request,
  options?: MemoriesUploadRuntimeOptions
): Promise<MemoryUploadIntentResult> {
  // 1. FREEZE CHECK FAIL-CLOSED (antes de qualquer alocação de ID, DB ou storage)
  if (isMemoriesWriteFrozen()) {
    return {
      success: false,
      error: STORAGE_WRITE_FROZEN_MESSAGE,
      code: STORAGE_WRITE_FROZEN_CODE,
    };
  }

  const baseConfig = resolveMemoriesConfig(input.slug);
  if (!baseConfig) {
    return { success: false, error: "Convite não encontrado.", code: "NOT_FOUND" };
  }

  const config = applyConfigOverrides(baseConfig, options?.configOverrides);

  if (!config.uploadsEnabled) {
    return {
      success: false,
      error: "O envio de novos momentos encontra-se temporariamente suspenso.",
      code: "UPLOADS_DISABLED",
    };
  }

  if (!isWithinMemoriesWindow(config, options?.now ?? new Date())) {
    return {
      success: false,
      error: "A janela oficial para envio de memórias deste evento não se encontra aberta.",
      code: "EVENT_WINDOW_CLOSED",
    };
  }

  const storageSlug = config.invitationSlug;
  const bucketName = config.bucket;
  const safeFileName = normalizeUploadFileName(input.fileName);
  const resolvedType = resolveContentType(input.contentType, safeFileName);
  if (!resolvedType) {
    return {
      success: false,
      error: "Tipo não suportado. Use foto (JPEG, PNG, HEIC) ou vídeo (MP4, MOV).",
    };
  }

  const typeError = validateEventContentType(resolvedType, config);
  if (typeError) return { success: false, error: typeError };

  const sizeError = validateEventFileSize(input.fileSizeBytes, resolvedType, config);
  if (sizeError) return { success: false, error: sizeError };

  const nameError = validateEventGuestName(input.guestName, config);
  if (nameError) return { success: false, error: nameError };

  const captionError = validateEventCaption(input.caption, config);
  if (captionError) return { success: false, error: captionError };

  const challengeError = validateEventChallengeId(input.challengeId, config);
  if (challengeError) return { success: false, error: challengeError };

  const tableError = validateEventTableId(input.tableId, config);
  if (tableError) return { success: false, error: tableError };

  const participantError = validateParticipantId(input.participantId);
  if (participantError) return { success: false, error: participantError };

  const limit = await publicMutationRateLimit(
    {
      scope: "memories",
      slug: storageSlug,
      action: "upload-intent",
      request,
    },
    RATE_LIMITS.memoriesIntent
  );
  if (!limit.allowed) {
    return {
      success: false,
      error: "Demasiados pedidos. Aguarde alguns minutos e tente novamente.",
      code: "RATE_LIMITED",
      retryAfterSeconds: limit.retryAfterSeconds,
    };
  }

  const db = getEditionDatabaseProvider();
  if (!db.isConfigured()) {
    return {
      success: false,
      error: "Serviço temporariamente indisponível.",
      code: "SERVICE_UNAVAILABLE",
    };
  }

  const photoId = randomUUID();
  const storagePath = buildStoragePath(photoId, resolvedType, storageSlug);
  if (!storagePath) {
    return { success: false, error: "Tipo de ficheiro inválido." };
  }

  assertCanonicalStoragePath(storagePath);

  const nowMs = (options?.now ?? new Date()).getTime();
  const expiresAt = nowMs + config.uploadIntentTtlSeconds * 1000;
  const expiresAtIso = new Date(expiresAt).toISOString();

  try {
    await getPhotoUploadIntentRepository().create({
      photoId,
      slug: storageSlug,
      bucketName,
      storagePath,
      contentType: resolvedType,
      declaredFileSizeBytes: input.fileSizeBytes,
      expiresAt: expiresAtIso,
    });
  } catch {
    console.error("[Memories] upload intent repository error");
    return {
      success: false,
      error: "Não foi possível preparar o envio.",
      code: "STORAGE_ERROR",
    };
  }

  let uploadUrl: string;

  if (legacySignedUploadUrlTestSeam) {
    const signed = await legacySignedUploadUrlTestSeam(bucketName, storagePath);
    if (!signed.signedUrl) {
      return {
        success: false,
        error: "Não foi possível preparar o envio.",
        code: "STORAGE_ERROR",
      };
    }
    uploadUrl = signed.signedUrl;
  } else {
    try {
      const provider = getMemoriesStorageProvider();
      const signed = await provider.createSignedUploadUrl({
        storagePath,
        contentType: resolvedType,
        expiresInSeconds: config.uploadIntentTtlSeconds,
      });
      uploadUrl = signed.uploadUrl;
    } catch (err: any) {
      console.error("[Memories] upload intent storage provider error:", err?.message || err);
      return {
        success: false,
        error: "Não foi possível preparar o envio.",
        code: "STORAGE_ERROR",
      };
    }
  }

  return {
    success: true,
    photoId,
    uploadUrl,
    storagePath,
    expiresAt: expiresAtIso,
    resolvedContentType: resolvedType,
  };
}

// ──────────────────────────────────────────────
// Complete Upload (genérico multi-evento)
// ──────────────────────────────────────────────

export async function completeMemoryUpload(
  slug: string,
  photoId: string,
  request: Request,
  metadata: {
    guestName?: string;
    caption?: string;
    challengeId?: string;
    tableId?: string;
    participantId?: string;
  } = {},
  options?: MemoriesUploadRuntimeOptions
): Promise<{ success: boolean; error?: string; code?: string; retryAfterSeconds?: number }> {
  // NOTA ARQUITECTURAL CRÍTICA:
  // NÃO bloqueamos completeMemoryUpload pelo freeze ou fecho imediato de janela
  // para permitir a drenagem de intents legítimos já em trânsito dentro da janela de TTL.

  const baseConfig = resolveMemoriesConfig(slug);
  if (!baseConfig) {
    return { success: false, error: "Convite não encontrado.", code: "NOT_FOUND" };
  }
  const config = applyConfigOverrides(baseConfig, options?.configOverrides);

  const storageSlug = config.invitationSlug;
  const bucketName = config.bucket;

  const nameError = validateEventGuestName(metadata.guestName, config);
  if (nameError) return { success: false, error: nameError };

  const captionError = validateEventCaption(metadata.caption, config);
  if (captionError) return { success: false, error: captionError };

  const challengeError = validateEventChallengeId(metadata.challengeId, config);
  if (challengeError) return { success: false, error: challengeError };

  const tableError = validateEventTableId(metadata.tableId, config);
  if (tableError) return { success: false, error: tableError };

  const participantError = validateParticipantId(metadata.participantId);
  if (participantError) return { success: false, error: participantError };

  const limit = await publicMutationRateLimit(
    {
      scope: "memories",
      slug: storageSlug,
      action: "complete",
      request,
    },
    RATE_LIMITS.memoriesComplete
  );
  if (!limit.allowed) {
    return {
      success: false,
      error: "Demasiados pedidos. Aguarde alguns minutos e tente novamente.",
      code: "RATE_LIMITED",
      retryAfterSeconds: limit.retryAfterSeconds,
    };
  }

  if (!photoId.trim()) {
    return { success: false, error: "Pedido de envio expirado.", code: "INTENT_EXPIRED" };
  }

  const db = getEditionDatabaseProvider();
  if (!db.isConfigured()) {
    return {
      success: false,
      error: "Serviço temporariamente indisponível.",
      code: "SERVICE_UNAVAILABLE",
    };
  }

  const repo = getPhotoUploadIntentRepository();
  const supportsPeek = typeof repo.getById === "function";
  const now = options?.now ?? new Date();
  const nowIso = now.toISOString();

  let intent;
  if (supportsPeek) {
    let peeked;
    try {
      peeked = await repo.getById!({
        photoId,
        slug: storageSlug,
        bucketName,
      });
    } catch {
      console.error("[Memories] get intent error");
      return {
        success: false,
        error: "Não foi possível confirmar o envio.",
        code: "INTENT_EXPIRED",
      };
    }

    if (!peeked) {
      return { success: false, error: "Pedido de envio expirado.", code: "INTENT_EXPIRED" };
    }

    if (peeked.status === "consumed") {
      if (typeof db.checkPhotoExists === "function" && (await db.checkPhotoExists(photoId, storageSlug))) {
        return { success: true };
      }
      return { success: false, error: "Pedido de envio expirado.", code: "INTENT_EXPIRED" };
    }

    if (peeked.status !== "pending" || Date.parse(peeked.expiresAt) <= now.getTime()) {
      return { success: false, error: "Pedido de envio expirado.", code: "INTENT_EXPIRED" };
    }

    intent = peeked;
  } else {
    // Compatibilidade estrita com mocks mínimos antigos que apenas implementam { create, consume }.
    try {
      intent = await repo.consume({
        photoId,
        slug: storageSlug,
        bucketName,
        nowIso,
      });
    } catch {
      console.error("[Memories] consume intent error");
      return {
        success: false,
        error: "Não foi possível confirmar o envio.",
        code: "INTENT_EXPIRED",
      };
    }

    if (!intent) {
      return { success: false, error: "Pedido de envio expirado.", code: "INTENT_EXPIRED" };
    }
  }

  if (
    intent.slug !== storageSlug ||
    !intent.storagePath.startsWith(`${storageSlug}/`)
  ) {
    return { success: false, error: "Pedido de envio inválido.", code: "INVALID_INTENT" };
  }

  assertCanonicalStoragePath(intent.storagePath);

  const provider = getMemoriesStorageProvider();

  let objectInfo;
  try {
    objectInfo = await provider.getObjectInfo(intent.storagePath);
  } catch (err: any) {
    console.error("[Memories] getObjectInfo error:", err?.message || err);
    return {
      success: false,
      error: "Não foi possível confirmar o envio.",
      code: "UPLOAD_MISSING",
    };
  }

  if (!objectInfo.exists || objectInfo.contentLength === undefined) {
    return {
      success: false,
      error: "Não foi possível confirmar o envio.",
      code: "UPLOAD_MISSING",
    };
  }

  const actualSizeBytes = objectInfo.contentLength;

  const sizeError = validateEventFileSize(actualSizeBytes, intent.contentType, config);
  if (sizeError || actualSizeBytes > intent.declaredFileSizeBytes) {
    await provider.remove(intent.storagePath);
    if (supportsPeek) {
      await repo.consume({ photoId, slug: storageSlug, bucketName, nowIso }).catch(() => null);
    }
    return {
      success: false,
      error:
        sizeError ??
        `O ficheiro excede o limite de ${formatMegabytes(
          maxBytesForConfigContentType(intent.contentType, config)
        )} MB.`,
    };
  }

  // Bounded read dos primeiros 512 bytes para validação atómica de magic bytes
  const prefixBytes = await provider.readObjectPrefix(intent.storagePath, 512);
  if (!prefixBytes || !matchesMagicBytes(prefixBytes, intent.contentType)) {
    await provider.remove(intent.storagePath);
    if (supportsPeek) {
      await repo.consume({ photoId, slug: storageSlug, bucketName, nowIso }).catch(() => null);
    }
    return {
      success: false,
      error: "Tipo de ficheiro inválido.",
      code: "INVALID_SIGNATURE",
    };
  }

  const originalFilename = intent.storagePath.split("/").pop() ?? "original.jpg";

  const inserted = await db.insertPendingPhoto({
    id: photoId,
    invitationSlug: storageSlug,
    storagePath: intent.storagePath,
    originalFilename,
    contentType: intent.contentType,
    fileSizeBytes: actualSizeBytes,
    guestName: metadata.guestName?.trim() || null,
    caption: metadata.caption?.trim() || null,
    challengeId: metadata.challengeId?.trim() || null,
    tableId: metadata.tableId?.trim() || null,
    participantId: metadata.participantId?.trim() || null,
  });

  if (!inserted) {
    console.error("[Memories] insert error");
    return {
      success: false,
      error: "Não foi possível registar a memória.",
      code: "DB_ERROR",
    };
  }

  if (supportsPeek) {
    await repo.consume({
      photoId,
      slug: storageSlug,
      bucketName,
      nowIso,
    }).catch(() => null);
  }

  return { success: true };
}

// ──────────────────────────────────────────────
// Test seam de compatibilidade
// ──────────────────────────────────────────────

export function __setSignedUploadUrlForMemoriesTests(impl: SignedUploadUrlFn | null): void {
  legacySignedUploadUrlTestSeam = impl;
}
