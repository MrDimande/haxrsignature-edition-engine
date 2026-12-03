import { getEditionDatabaseProvider } from "@lib/db";
import type {
  AdminMemoryPhotoRow,
  MemoriesStatusCounts,
  ModerationStatus,
} from "@lib/db/types";
import { getAllowedPublicStatusesForConfig, resolveMemoriesConfig } from "./config";
import { getImmutableMemorySha256, getMemoriesStorageProvider, IMMUTABLE_MEMORY_SLUG } from "./storage";

export type PublicMemoryItem = {
  id: string;
  signedUrl: string;
  createdAt: string;
  contentType: string;
  kind: "image" | "video";
  caption: string | null;
  guestName: string | null;
  challengeId: string | null;
  tableId: string | null;
};

export type PublicMemoriesPage = {
  items: PublicMemoryItem[];
  hasMore: boolean;
  totalCount: number;
};

export type AdminMemoryItem = PublicMemoryItem & {
  moderationStatus: ModerationStatus;
  fileSizeBytes: number;
  originalFilename: string;
  participantId: string | null;
};

async function signMemoryRows(
  rows: Array<{
    id: string;
    caption: string | null;
    guest_name: string | null;
    challenge_id: string | null;
    table_id: string | null;
    created_at: string;
    storage_path: string;
    content_type: string;
  }>,
  expiresInSeconds: number
): Promise<PublicMemoryItem[]> {
  if (!rows.length) return [];

  const provider = getMemoriesStorageProvider();
  const results: PublicMemoryItem[] = [];

  for (const row of rows) {
    let signedUrl: string | null = null;
    try {
      const signed = await provider.createSignedDownloadUrl({
        storagePath: row.storage_path,
        expiresInSeconds,
      });
      signedUrl = signed.downloadUrl;
    } catch (e: any) {
      console.error(
        `[listMemories] Falha ao gerar URL de leitura para ${row.storage_path}:`,
        e?.message || e
      );
      continue;
    }

    if (!signedUrl) continue;

    const contentType = row.content_type?.trim() || "image/jpeg";
    const kind = contentType.startsWith("video/") ? "video" : "image";

    results.push({
      id: row.id,
      signedUrl,
      createdAt: row.created_at,
      contentType,
      kind,
      caption: row.caption,
      guestName: row.guest_name,
      challengeId: row.challenge_id,
      tableId: row.table_id,
    });
  }

  return results;
}

/**
 * Lista memórias públicas paginadas respeitando estritamente a política de moderação do evento.
 */
export async function listMemoriesPage(
  slug: string,
  options?: { limit?: number; offset?: number }
): Promise<PublicMemoriesPage> {
  const config = resolveMemoriesConfig(slug);
  if (!config || !config.publicGalleryEnabled) {
    return { items: [], hasMore: false, totalCount: 0 };
  }

  const db = getEditionDatabaseProvider();
  const requireImmutableStoragePath = config.invitationSlug === IMMUTABLE_MEMORY_SLUG;
  if (!db.isConfigured() || (requireImmutableStoragePath && db.name !== "neon")) {
    return { items: [], hasMore: false, totalCount: 0 };
  }

  const safeLimit = Math.min(Math.max(1, Math.trunc(options?.limit ?? 48)), 100);
  const safeOffset = Math.max(0, Math.trunc(options?.offset ?? 0));
  const allowedStatuses = getAllowedPublicStatusesForConfig(config);

  let rows: Awaited<ReturnType<typeof db.listMemoriesPhotos>>;
  let totalCount = 0;

  try {
    const filters = requireImmutableStoragePath
      ? { allowedStatuses, requireImmutableStoragePath }
      : { allowedStatuses };
    rows = await db.listMemoriesPhotos(config.invitationSlug, safeLimit + 1, {
      ...filters,
      offset: safeOffset,
    });
    if (requireImmutableStoragePath) {
      rows = rows.filter((row) => getImmutableMemorySha256(row.storage_path, row.id, config.invitationSlug));
    }
    if (typeof db.countMemoriesPhotos === "function") {
      totalCount = await db.countMemoriesPhotos(config.invitationSlug, filters);
    } else {
      totalCount = safeOffset + rows.length;
    }
  } catch (err) {
    console.error("[listMemories] Erro ao consultar fotos da base de dados:", err);
    return { items: [], hasMore: false, totalCount: 0 };
  }

  const hasMore = rows.length > safeLimit;
  const pageRows = hasMore ? rows.slice(0, safeLimit) : rows;
  const items = await signMemoryRows(pageRows, config.signedUrlTtlSeconds);

  return {
    items,
    hasMore,
    totalCount: Math.max(totalCount, safeOffset + items.length),
  };
}

/**
 * Lista memórias públicas para um convite com isolamento estrito por `invitation_slug`
 * e filtragem server-side de moderação.
 */
export async function listMemories(
  slug: string,
  options?: { limit?: number; offset?: number }
): Promise<PublicMemoryItem[]> {
  const page = await listMemoriesPage(slug, {
    limit: options?.limit ?? 100,
    offset: options?.offset ?? 0,
  });
  return page.items;
}

/**
 * Listagem administrativa completa (pendentes, aprovadas e ocultadas) com contagens.
 */
export async function listAdminMemories(
  slug: string,
  options?: { status?: ModerationStatus | "all"; limit?: number; offset?: number }
): Promise<{
  success: boolean;
  error?: string;
  items?: AdminMemoryItem[];
  counts?: MemoriesStatusCounts;
}> {
  const config = resolveMemoriesConfig(slug);
  if (!config) {
    return { success: false, error: "Convite não encontrado." };
  }

  const db = getEditionDatabaseProvider();
  if (!db.isConfigured()) {
    return { success: false, error: "Serviço indisponível." };
  }

  if (typeof db.listMemoriesPhotosForAdmin !== "function") {
    return { success: false, error: "Listagem administrativa não suportada pelo provider." };
  }

  const rows: AdminMemoryPhotoRow[] = await db.listMemoriesPhotosForAdmin(
    config.invitationSlug,
    options
  );
  const counts: MemoriesStatusCounts =
    typeof db.countMemoriesByStatus === "function"
      ? await db.countMemoriesByStatus(config.invitationSlug)
      : { pending: 0, approved: 0, rejected: 0, total: rows.length };

  const provider = getMemoriesStorageProvider();
  const items: AdminMemoryItem[] = [];

  for (const row of rows) {
    let signedUrl = "";
    try {
      const signed = await provider.createSignedDownloadUrl({
        storagePath: row.storage_path,
        expiresInSeconds: config.signedUrlTtlSeconds,
      });
      signedUrl = signed.downloadUrl;
    } catch {
      signedUrl = "";
    }

    const contentType = row.content_type?.trim() || "image/jpeg";
    items.push({
      id: row.id,
      signedUrl,
      createdAt: row.created_at,
      contentType,
      kind: contentType.startsWith("video/") ? "video" : "image",
      caption: row.caption,
      guestName: row.guest_name,
      challengeId: row.challenge_id,
      tableId: row.table_id,
      moderationStatus: row.moderation_status,
      fileSizeBytes: row.file_size_bytes,
      originalFilename: row.original_filename,
      participantId: row.participant_id,
    });
  }

  return { success: true, items, counts };
}
