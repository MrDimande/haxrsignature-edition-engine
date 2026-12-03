import { getNeonPool } from './neon-client';
import { IMMUTABLE_PATH_REGEX } from '@lib/memories/storage/path-security';
import type {
  EditionDatabaseProvider,
  PublicMemoryPhotoRow,
  AdminMemoryPhotoRow,
  MemoriesStatusCounts,
  ListMemoriesPhotosOptions,
  AdminListMemoriesPhotosOptions,
  MemoryModerationTransition,
  ModerationStatus,
  InsertPendingPhotoInput,
  CreatePhotoUploadIntentRecordInput,
  ConsumePhotoUploadIntentInput,
  PhotoUploadIntentRecord,
  RateLimitCheckResult,
  LeaderboardPhotoRow,
  GiftReservationRow,
  ReserveGiftResult,
} from './types';

export type NeonQueryResult = { rows: any[]; rowCount?: number | null };
export type NeonQueryFn = (sql: string, params?: unknown[]) => Promise<NeonQueryResult>;

const VALID_MODERATION_STATUSES = new Set<ModerationStatus>(['pending', 'approved', 'rejected']);

function normalizeAllowedStatuses(allowed?: readonly ModerationStatus[]): ModerationStatus[] {
  if (!allowed) {
    // Fail-closed: por omissão apenas memórias explicitamente aprovadas são públicas.
    return ['approved'];
  }
  const filtered = allowed.filter((status) => VALID_MODERATION_STATUSES.has(status));
  return Array.from(new Set(filtered));
}

function mapAdminMemoryPhoto(
  r: Omit<AdminMemoryPhotoRow, 'created_at'> & { created_at: string | Date }
): AdminMemoryPhotoRow {
  return {
    id: r.id,
    caption: r.caption,
    guest_name: r.guest_name,
    challenge_id: r.challenge_id,
    table_id: r.table_id,
    created_at: typeof r.created_at === 'object' && r.created_at ? r.created_at.toISOString() : String(r.created_at),
    storage_path: r.storage_path,
    content_type: r.content_type,
    moderation_status: r.moderation_status,
    file_size_bytes: Number(r.file_size_bytes ?? 0),
    original_filename: r.original_filename ?? 'original.jpg',
    participant_id: r.participant_id ?? null,
  };
}

export class NeonDatabaseProvider implements EditionDatabaseProvider {
  readonly name = 'neon' as const;
  private readonly customQueryFn?: NeonQueryFn;

  constructor(options?: { queryFn?: NeonQueryFn }) {
    this.customQueryFn = options?.queryFn;
  }

  private async query(sql: string, params: unknown[] = []): Promise<NeonQueryResult> {
    if (this.customQueryFn) {
      return this.customQueryFn(sql, params);
    }
    return getNeonPool().query(sql, params);
  }

  isConfigured(): boolean {
    if (this.customQueryFn) return true;
    return Boolean((process.env.DATABASE_URL || '').trim());
  }

  async listMemoriesPhotos(
    slug: string,
    limit = 100,
    options?: ListMemoriesPhotosOptions
  ): Promise<PublicMemoryPhotoRow[]> {
    const statuses = normalizeAllowedStatuses(options?.allowedStatuses);
    if (statuses.length === 0) return [];

    const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 1000);
    const safeOffset = Math.max(0, Math.trunc(options?.offset ?? 0));

    const params: unknown[] = [slug, safeLimit, statuses, safeOffset];
    const integrityFilter = options?.requireImmutableStoragePath
      ? "AND storage_path ~ $5 AND split_part(storage_path, '/', 3) = id::text"
      : "";
    if (integrityFilter) params.push(IMMUTABLE_PATH_REGEX.source);

    const query = `
      SELECT id, caption, guest_name, challenge_id, table_id, created_at, storage_path, content_type
      FROM wedding_photos
      WHERE invitation_slug = $1
        AND moderation_status = ANY($3::text[])
        ${integrityFilter}
      ORDER BY created_at DESC
      LIMIT $2
      OFFSET $4
    `;
    const res = await this.query(query, params);
    return res.rows.map((r: any) => ({
      id: r.id,
      caption: r.caption,
      guest_name: r.guest_name,
      challenge_id: r.challenge_id,
      table_id: r.table_id,
      created_at: typeof r.created_at === 'object' && r.created_at ? r.created_at.toISOString() : String(r.created_at),
      storage_path: r.storage_path,
      content_type: r.content_type,
    }));
  }

  async countMemoriesPhotos(slug: string, options?: ListMemoriesPhotosOptions): Promise<number> {
    const statuses = normalizeAllowedStatuses(options?.allowedStatuses);
    if (statuses.length === 0) return 0;

    const params: unknown[] = [slug, statuses];
    const integrityFilter = options?.requireImmutableStoragePath
      ? "AND storage_path ~ $3 AND split_part(storage_path, '/', 3) = id::text"
      : "";
    if (integrityFilter) params.push(IMMUTABLE_PATH_REGEX.source);

    const res = await this.query(
      `
        SELECT COUNT(*)::int AS total
        FROM wedding_photos
        WHERE invitation_slug = $1
          AND moderation_status = ANY($2::text[])
          ${integrityFilter}
      `,
      params
    );
    return Number(res.rows[0]?.total ?? 0);
  }

  async listMemoriesPhotosForAdmin(
    slug: string,
    options?: AdminListMemoriesPhotosOptions
  ): Promise<AdminMemoryPhotoRow[]> {
    const safeLimit = Math.min(Math.max(1, Math.trunc(options?.limit ?? 100)), 500);
    const safeOffset = Math.max(0, Math.trunc(options?.offset ?? 0));
    const statusFilter =
      options?.status && options.status !== 'all' && VALID_MODERATION_STATUSES.has(options.status)
        ? [options.status]
        : ['pending', 'approved', 'rejected'];

    const res = await this.query(
      `
        SELECT id, caption, guest_name, challenge_id, table_id, created_at, storage_path,
               content_type, moderation_status, file_size_bytes, original_filename, participant_id
        FROM wedding_photos
        WHERE invitation_slug = $1
          AND moderation_status = ANY($2::text[])
        ORDER BY created_at DESC, id DESC
        LIMIT $3
        OFFSET $4
      `,
      [slug, statusFilter, safeLimit, safeOffset]
    );

    return res.rows.map(mapAdminMemoryPhoto);
  }

  async getMemoryForStudio(slug: string, id: string): Promise<AdminMemoryPhotoRow | null> {
    const res = await this.query(
      `
        SELECT id, caption, guest_name, challenge_id, table_id, created_at, storage_path,
               content_type, moderation_status, file_size_bytes, original_filename, participant_id
        FROM wedding_photos
        WHERE invitation_slug = $1 AND id = $2
      `,
      [slug, id]
    );
    const row = res.rows[0];
    return row ? mapAdminMemoryPhoto(row) : null;
  }

  async compareAndSetMemoryModeration(input: MemoryModerationTransition): Promise<boolean> {
    const res = await this.query(
      `
        UPDATE wedding_photos
        SET moderation_status = $5
        WHERE invitation_slug = $1 AND id = $2
          AND storage_path = $3 AND moderation_status = $4
        RETURNING id
      `,
      [input.slug, input.id, input.storagePath, input.expectedStatus, input.status]
    );
    return res.rows.length === 1;
  }

  async countMemoriesByStatus(slug: string): Promise<MemoriesStatusCounts> {
    const res = await this.query(
      `
        SELECT moderation_status, COUNT(*)::int AS count
        FROM wedding_photos
        WHERE invitation_slug = $1
        GROUP BY moderation_status
      `,
      [slug]
    );
    const counts: MemoriesStatusCounts = { pending: 0, approved: 0, rejected: 0, total: 0 };
    for (const row of res.rows) {
      const count = Number(row.count ?? 0);
      if (row.moderation_status === 'pending') counts.pending = count;
      else if (row.moderation_status === 'approved') counts.approved = count;
      else if (row.moderation_status === 'rejected') counts.rejected = count;
      counts.total += count;
    }
    return counts;
  }

  async insertPendingPhoto(input: InsertPendingPhotoInput): Promise<boolean> {
    const query = `
      INSERT INTO wedding_photos (
        id, invitation_slug, storage_path, original_filename, content_type,
        file_size_bytes, guest_name, caption, challenge_id, table_id,
        participant_id, moderation_status
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'pending'
      )
      ON CONFLICT (id) DO NOTHING
      RETURNING id
    `;
    const values = [
      input.id,
      input.invitationSlug,
      input.storagePath,
      input.originalFilename,
      input.contentType,
      input.fileSizeBytes,
      input.guestName?.trim() || null,
      input.caption?.trim() || null,
      input.challengeId?.trim() || null,
      input.tableId?.trim() || null,
      input.participantId?.trim() || null,
    ];
    try {
      const res = await this.query(query, values);
      if (res.rows.length > 0) return true;
      // Idempotência: se já existir para o mesmo evento (tentativa repetida), confirma sucesso.
      return await this.checkPhotoExists(input.id, input.invitationSlug);
    } catch (err) {
      console.error('[NeonDatabaseProvider] insertPendingPhoto error:', err);
      return false;
    }
  }

  async checkPhotoExists(photoId: string, slug: string): Promise<boolean> {
    try {
      const res = await this.query(
        `SELECT 1 FROM wedding_photos WHERE id = $1 AND invitation_slug = $2 LIMIT 1`,
        [photoId, slug]
      );
      return res.rows.length > 0;
    } catch {
      return false;
    }
  }

  async getUploadIntent(input: {
    photoId: string;
    slug: string;
    bucketName: string;
  }): Promise<PhotoUploadIntentRecord | null> {
    const query = `
      SELECT id, invitation_slug, bucket_name, storage_path, content_type,
             declared_file_size_bytes, status, created_at, expires_at, consumed_at
      FROM photo_upload_intents
      WHERE id = $1
        AND invitation_slug = $2
        AND bucket_name = $3
      LIMIT 1
    `;
    const res = await this.query(query, [input.photoId, input.slug, input.bucketName]);
    if (res.rows.length === 0) return null;
    const r = res.rows[0];
    return {
      photoId: r.id,
      slug: r.invitation_slug,
      bucketName: r.bucket_name,
      storagePath: r.storage_path,
      contentType: r.content_type,
      declaredFileSizeBytes: Number(r.declared_file_size_bytes),
      status: r.status,
      createdAt: typeof r.created_at === 'object' && r.created_at ? r.created_at.toISOString() : String(r.created_at),
      expiresAt: typeof r.expires_at === 'object' && r.expires_at ? r.expires_at.toISOString() : String(r.expires_at),
      consumedAt: r.consumed_at ? (typeof r.consumed_at === 'object' ? r.consumed_at.toISOString() : String(r.consumed_at)) : null,
    };
  }

  async createUploadIntent(input: CreatePhotoUploadIntentRecordInput): Promise<void> {
    const pool = getNeonPool();
    const query = `
      INSERT INTO photo_upload_intents (
        id, invitation_slug, bucket_name, storage_path, content_type,
        declared_file_size_bytes, status, expires_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, 'pending', $7
      )
    `;
    await this.query(query, [
      input.photoId,
      input.slug,
      input.bucketName,
      input.storagePath,
      input.contentType,
      input.declaredFileSizeBytes,
      input.expiresAt,
    ]);
  }

  async consumeUploadIntent(input: ConsumePhotoUploadIntentInput): Promise<PhotoUploadIntentRecord | null> {
    const query = `
      UPDATE photo_upload_intents
      SET status = 'consumed', consumed_at = $4
      WHERE id = $1
        AND invitation_slug = $2
        AND bucket_name = $3
        AND status = 'pending'
        AND expires_at > $4
      RETURNING id, invitation_slug, bucket_name, storage_path, content_type,
                declared_file_size_bytes, status, created_at, expires_at, consumed_at
    `;
    const res = await this.query(query, [input.photoId, input.slug, input.bucketName, input.nowIso]);
    if (res.rows.length === 0) return null;
    const r = res.rows[0];
    return {
      photoId: r.id,
      slug: r.invitation_slug,
      bucketName: r.bucket_name,
      storagePath: r.storage_path,
      contentType: r.content_type,
      declaredFileSizeBytes: Number(r.declared_file_size_bytes),
      status: r.status,
      createdAt: typeof r.created_at === 'object' && r.created_at ? r.created_at.toISOString() : String(r.created_at),
      expiresAt: typeof r.expires_at === 'object' && r.expires_at ? r.expires_at.toISOString() : String(r.expires_at),
      consumedAt: r.consumed_at ? (typeof r.consumed_at === 'object' ? r.consumed_at.toISOString() : String(r.consumed_at)) : null,
    };
  }

  async checkApiRateLimit(bucketKey: string, maxRequests: number, windowSeconds: number): Promise<RateLimitCheckResult> {
    const query = `
      SELECT check_api_rate_limit($1, $2, $3) AS result
    `;
    const res = await this.query(query, [bucketKey, maxRequests, windowSeconds]);
    if (res.rows.length === 0 || !res.rows[0]?.result) {
      return { allowed: true, remaining: maxRequests, retryAfterSeconds: 0 };
    }
    const r = res.rows[0].result;
    return {
      allowed: Boolean(r.allowed),
      remaining: Number(r.remaining ?? 0),
      retryAfterSeconds: Number(r.retry_after_seconds ?? 0),
    };
  }

  async getLeaderboardPhotos(slug: string): Promise<LeaderboardPhotoRow[]> {
    const query = `
      SELECT id, invitation_slug, participant_id, guest_name, challenge_id, created_at, moderation_status
      FROM wedding_photos
      WHERE invitation_slug = $1
        AND participant_id IS NOT NULL
    `;
    const res = await this.query(query, [slug]);
    return res.rows.map((r: any) => ({
      id: r.id,
      invitation_slug: r.invitation_slug,
      participant_id: r.participant_id,
      guest_name: r.guest_name,
      challenge_id: r.challenge_id,
      created_at: typeof r.created_at === 'object' && r.created_at ? r.created_at.toISOString() : String(r.created_at),
      moderation_status: r.moderation_status,
    }));
  }

  async getParticipantPhotos(slug: string, participantId: string): Promise<LeaderboardPhotoRow[]> {
    const query = `
      SELECT id, invitation_slug, participant_id, guest_name, challenge_id, created_at, moderation_status
      FROM wedding_photos
      WHERE invitation_slug = $1
        AND participant_id = $2
    `;
    const res = await this.query(query, [slug, participantId]);
    return res.rows.map((r: any) => ({
      id: r.id,
      invitation_slug: r.invitation_slug,
      participant_id: r.participant_id,
      guest_name: r.guest_name,
      challenge_id: r.challenge_id,
      created_at: typeof r.created_at === 'object' && r.created_at ? r.created_at.toISOString() : String(r.created_at),
      moderation_status: r.moderation_status,
    }));
  }

  async updateModerationStatus(id: string, slug: string, status: 'approved' | 'rejected'): Promise<boolean> {
    const query = `
      UPDATE wedding_photos
      SET moderation_status = $1
      WHERE id = $2
        AND invitation_slug = $3
    `;
    const res = await this.query(query, [status, id, slug]);
    return (res.rowCount ?? 0) > 0;
  }
  async listGiftReservations(registryKey: string): Promise<GiftReservationRow[]> {
    const query = `
      SELECT gift_id, reserved_by, created_at
      FROM edition_gift_reservations
      WHERE registry_key = $1
      ORDER BY created_at ASC
    `;
    const res = await this.query(query, [registryKey]);
    return res.rows.map((r: any) => ({
      gift_id: r.gift_id,
      reserved_by: r.reserved_by,
      created_at: typeof r.created_at === 'object' && r.created_at ? r.created_at.toISOString() : String(r.created_at),
    }));
  }

  async reserveGift(
    registryKey: string,
    giftId: string,
    reservedBy: string,
    giftName = ''
  ): Promise<ReserveGiftResult> {
    const query = `
      SELECT reserve_edition_gift($1, $2, $3, $4) AS result
    `;
    const res = await this.query(query, [registryKey, giftId, reservedBy.trim(), giftName]);
    if (res.rows.length === 0 || !res.rows[0]?.result) {
      return { ok: false, error: 'Ocorreu um erro interno ao processar a reserva.' };
    }
    const payload = res.rows[0].result;
    return {
      ok: Boolean(payload.ok),
      error: payload.error,
      reservedBy: payload.reservedBy,
      timestamp: payload.timestamp,
    };
  }
}
