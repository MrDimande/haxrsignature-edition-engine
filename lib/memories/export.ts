import { createHash } from "node:crypto";
import JSZip from "jszip";
import { getEditionDatabaseProvider } from "@lib/db";
import type { PublicMemoryPhotoRow } from "@lib/db/types";
import { getMemoriesStorageProvider } from "./storage";
import { getAllowedPublicStatusesForConfig, resolveMemoriesConfig } from "./config";

export const MAX_MEMORIES_EXPORT_ITEMS = 2500;
export const MAX_MEMORIES_EXPORT_BYTES = 500 * 1024 * 1024;
const EXPORT_PAGE_SIZE = 250;

export class MemoriesExportError extends Error {
  constructor(
    public readonly code:
      | "EXPORT_LIMIT_EXCEEDED"
      | "EXPORT_DOWNLOAD_FAILED"
      | "EXPORT_TRUNCATED_DOWNLOAD",
    message: string
  ) {
    super(message);
    this.name = "MemoriesExportError";
  }
}

function sanitizeFolderSegment(str: string): string {
  return str
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9\s_-]/g, "")
    .trim()
    .replace(/\s+/g, "_")
    .slice(0, 40);
}

function sanitizeFileName(str: string): string {
  return str
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 48);
}

function isSafeTableIdSegment(tableId: string): boolean {
  return /^[a-zA-Z0-9_-]{1,12}$/.test(tableId);
}

function assertSafeZipPath(entryPath: string): string {
  const normalized = entryPath.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized || normalized.includes("..") || normalized.includes("\0")) {
    throw new MemoriesExportError(
      "EXPORT_DOWNLOAD_FAILED",
      `Caminho ZIP inseguro detectado: ${entryPath}`
    );
  }
  return normalized;
}

export async function generateMemoriesZip(
  slug: string,
  options?: { includePending?: boolean }
): Promise<Buffer | null> {
  const config = resolveMemoriesConfig(slug);
  if (!config) return null;

  const db = getEditionDatabaseProvider();
  if (!db.isConfigured()) return null;

  const storageSlug = config.invitationSlug;
  const allowedStatuses =
    options?.includePending === true
      ? (["approved", "pending"] as const)
      : options?.includePending === false
        ? (["approved"] as const)
        : getAllowedPublicStatusesForConfig(config);

  const allRows: PublicMemoryPhotoRow[] = [];
  let offset = 0;

  while (true) {
    const batch = await db.listMemoriesPhotos(storageSlug, EXPORT_PAGE_SIZE, {
      allowedStatuses,
      offset,
    });
    if (!batch || batch.length === 0) break;

    allRows.push(...batch);
    if (allRows.length > MAX_MEMORIES_EXPORT_ITEMS) {
      throw new MemoriesExportError(
        "EXPORT_LIMIT_EXCEEDED",
        `O volume de exportação excede o limite de segurança de ${MAX_MEMORIES_EXPORT_ITEMS} memórias.`
      );
    }

    if (batch.length < EXPORT_PAGE_SIZE) break;
    offset += EXPORT_PAGE_SIZE;
  }

  if (allRows.length === 0) return null;

  const storage = getMemoriesStorageProvider();
  const zip = new JSZip();
  let totalBytes = 0;

  const manifestEntries: Array<{
    id: string;
    path: string;
    contentType: string;
    sizeBytes: number;
    sha256: string;
  }> = [];

  for (const row of allRows) {
    const { downloadUrl } = await storage.createSignedDownloadUrl({
      storagePath: row.storage_path,
      expiresInSeconds: 600,
    });

    if (!downloadUrl) {
      throw new MemoriesExportError(
        "EXPORT_DOWNLOAD_FAILED",
        `URL assinado indisponível para a memória ${row.id}.`
      );
    }

    let response: Response;
    try {
      response = await fetch(downloadUrl);
    } catch (err: any) {
      throw new MemoriesExportError(
        "EXPORT_DOWNLOAD_FAILED",
        `Falha ao descarregar a memória ${row.id}: ${err?.message || "erro de rede"}.`
      );
    }

    if (!response.ok) {
      throw new MemoriesExportError(
        "EXPORT_DOWNLOAD_FAILED",
        `Falha HTTP ${response.status} ao descarregar a memória ${row.id}.`
      );
    }

    const arrayBuffer = await response.arrayBuffer();
    if (arrayBuffer.byteLength === 0) {
      throw new MemoriesExportError(
        "EXPORT_TRUNCATED_DOWNLOAD",
        `Ficheiro vazio devolvido para a memória ${row.id}.`
      );
    }

    const contentLengthHeader = response.headers.get("content-length");
    if (contentLengthHeader) {
      const expectedLength = Number(contentLengthHeader);
      if (Number.isFinite(expectedLength) && expectedLength > 0 && arrayBuffer.byteLength !== expectedLength) {
        throw new MemoriesExportError(
          "EXPORT_TRUNCATED_DOWNLOAD",
          `Transferência incompleta para ${row.id}: esperado ${expectedLength} bytes, recebido ${arrayBuffer.byteLength}.`
        );
      }
    }

    totalBytes += arrayBuffer.byteLength;
    if (totalBytes > MAX_MEMORIES_EXPORT_BYTES) {
      throw new MemoriesExportError(
        "EXPORT_LIMIT_EXCEEDED",
        `O tamanho total do arquivo excede o limite de segurança de ${Math.round(
          MAX_MEMORIES_EXPORT_BYTES / (1024 * 1024)
        )} MB.`
      );
    }

    const contentType = row.content_type?.trim() || "image/jpeg";
    const ext = contentType.startsWith("video/")
      ? contentType.includes("webm")
        ? "webm"
        : contentType.includes("quicktime")
          ? "mov"
          : "mp4"
      : contentType.includes("png")
        ? "png"
        : contentType.includes("webp")
          ? "webp"
          : "jpg";

    let folderPath = "Momentos_Espontaneos";

    if (row.table_id && isSafeTableIdSegment(row.table_id.trim())) {
      const safeTableId = row.table_id.trim();
      const label = config.tableLabels[safeTableId];
      if (label) {
        folderPath = `Por_Mesa/${safeTableId}_Mesa_${sanitizeFolderSegment(label) || safeTableId}`;
      } else {
        folderPath = `Por_Mesa/Mesa_${safeTableId}`;
      }
    } else if (row.challenge_id) {
      const safeChallengeId = sanitizeFolderSegment(row.challenge_id);
      const ch = config.challengeLabels[row.challenge_id];
      if (ch) {
        folderPath = `Por_Desafio/Desafio_${sanitizeFolderSegment(ch.number)}_${sanitizeFolderSegment(ch.title) || safeChallengeId}`;
      } else if (safeChallengeId) {
        folderPath = `Por_Desafio/Desafio_${safeChallengeId}`;
      }
    }

    const author = row.guest_name ? sanitizeFileName(row.guest_name) || "Convidado" : "Convidado";
    const shortId = sanitizeFileName(row.id.slice(0, 8)) || "item";
    const filename = `${shortId}_${author}.${ext}`;
    const safePath = assertSafeZipPath(`${folderPath}/${filename}`);

    const bytes = new Uint8Array(arrayBuffer);
    zip.file(safePath, bytes);

    manifestEntries.push({
      id: row.id,
      path: safePath,
      contentType,
      sizeBytes: bytes.byteLength,
      sha256: createHash("sha256").update(bytes).digest("hex"),
    });
  }

  const manifest = {
    slug: storageSlug,
    exportedAt: new Date().toISOString(),
    moderationPolicy: config.galleryModerationPolicy,
    allowedStatuses,
    totalFiles: manifestEntries.length,
    totalBytes,
    entries: manifestEntries,
  };

  zip.file("MANIFEST.json", JSON.stringify(manifest, null, 2));

  return zip.generateAsync({ type: "nodebuffer" });
}
