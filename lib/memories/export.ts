import { createHash } from "node:crypto";
import JSZip from "jszip";
import { getEditionDatabaseProvider } from "@lib/db";
import type { PublicMemoryPhotoRow } from "@lib/db/types";
import { getMemoriesStorageProvider } from "./storage";
import { getAllowedPublicStatusesForConfig, resolveMemoriesConfig } from "./config";

export const MAX_MEMORIES_EXPORT_ITEMS = 2500;
// Leave room below the Vercel Functions response payload limit.
export const MAX_MEMORIES_EXPORT_BYTES = 4_000_000;
const EXPORT_DOWNLOAD_TIMEOUT_MS = 10_000;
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

const EXPORT_EXTENSIONS: Readonly<Record<string, string>> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
  "video/quicktime": "mov",
  "video/mp4": "mp4",
  "video/webm": "webm",
};

function exportLimitExceeded(): MemoriesExportError {
  return new MemoriesExportError(
    "EXPORT_LIMIT_EXCEEDED",
    "O volume excede o limite de uma exportação directa de 4 MB."
  );
}

async function downloadExportObject(url: string, expectedSize: number): Promise<Uint8Array> {
  const failure = new MemoriesExportError(
    "EXPORT_TRUNCATED_DOWNLOAD",
    "O tamanho do ficheiro descarregado difere dos metadados de armazenamento."
  );
  try {
    const response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(EXPORT_DOWNLOAD_TIMEOUT_MS),
    });
    if (!response.ok || !response.body) {
      throw new MemoriesExportError("EXPORT_DOWNLOAD_FAILED", "Falha ao descarregar uma memória.");
    }

    const reader = response.body.getReader();
    const bytes = new Uint8Array(expectedSize);
    let offset = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (offset + value.byteLength > bytes.byteLength) {
          await reader.cancel();
          throw failure;
        }
        bytes.set(value, offset);
        offset += value.byteLength;
      }
    } finally {
      reader.releaseLock();
    }

    if (offset !== bytes.byteLength) throw failure;
    return bytes;
  } catch (error) {
    if (error instanceof MemoriesExportError) throw error;
    throw new MemoriesExportError("EXPORT_DOWNLOAD_FAILED", "Falha ao descarregar uma memória.");
  }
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
  const objectSizes: number[] = [];

  for (const row of allRows) {
    const { exists, contentLength } = await storage.getObjectInfo(row.storage_path);
    if (!exists || contentLength === undefined || !Number.isSafeInteger(contentLength) || contentLength <= 0) {
      throw new MemoriesExportError("EXPORT_DOWNLOAD_FAILED", "Tamanho de uma memória indisponível.");
    }
    totalBytes += contentLength;
    if (totalBytes > MAX_MEMORIES_EXPORT_BYTES) throw exportLimitExceeded();
    objectSizes.push(contentLength);
  }

  const manifestEntries: Array<{
    id: string;
    path: string;
    contentType: string;
    sizeBytes: number;
    sha256: string;
  }> = [];

  for (const [index, row] of allRows.entries()) {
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

    const bytes = await downloadExportObject(downloadUrl, objectSizes[index]);
    const contentType = row.content_type?.trim().toLowerCase() || "image/jpeg";
    const ext = EXPORT_EXTENSIONS[contentType] ?? "bin";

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
    const fileId = sanitizeFileName(row.id) || "item";
    const filename = `${fileId}_${author}.${ext}`;
    const safePath = assertSafeZipPath(`${folderPath}/${filename}`);

    if (zip.file(safePath)) {
      throw new MemoriesExportError("EXPORT_DOWNLOAD_FAILED", "Nome de ficheiro duplicado no ZIP.");
    }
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

  const archive = await zip.generateAsync({ type: "nodebuffer" });
  if (archive.byteLength > MAX_MEMORIES_EXPORT_BYTES) throw exportLimitExceeded();
  return archive;
}
