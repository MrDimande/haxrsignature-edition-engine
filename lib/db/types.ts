export type DatabaseProviderName = 'neon' | 'supabase';

export type ModerationStatus = 'pending' | 'approved' | 'rejected';

export type ListMemoriesPhotosOptions = {
  allowedStatuses?: readonly ModerationStatus[];
  requireImmutableStoragePath?: boolean;
  offset?: number;
};

export type AdminListMemoriesPhotosOptions = {
  status?: ModerationStatus | 'all';
  limit?: number;
  offset?: number;
};

export type PublicMemoryPhotoRow = {
  id: string;
  caption: string | null;
  guest_name: string | null;
  challenge_id: string | null;
  table_id: string | null;
  created_at: string;
  storage_path: string;
  content_type: string;
};

export type AdminMemoryPhotoRow = PublicMemoryPhotoRow & {
  moderation_status: ModerationStatus;
  file_size_bytes: number;
  original_filename: string;
  participant_id: string | null;
};

export type MemoriesStatusCounts = {
  pending: number;
  approved: number;
  rejected: number;
  total: number;
};

export type InsertPendingPhotoInput = {
  id: string;
  invitationSlug: string;
  storagePath: string;
  originalFilename: string;
  contentType: string;
  fileSizeBytes: number;
  guestName?: string | null;
  caption?: string | null;
  challengeId?: string | null;
  tableId?: string | null;
  participantId?: string | null;
};

export type CreatePhotoUploadIntentRecordInput = {
  photoId: string;
  slug: string;
  bucketName: string;
  storagePath: string;
  contentType: string;
  declaredFileSizeBytes: number;
  expiresAt: string;
};

export type ConsumePhotoUploadIntentInput = {
  photoId: string;
  slug: string;
  bucketName: string;
  nowIso: string;
};

export type PhotoUploadIntentRecord = {
  photoId: string;
  slug: string;
  bucketName: string;
  storagePath: string;
  contentType: string;
  declaredFileSizeBytes: number;
  status: 'pending' | 'consumed' | 'expired';
  createdAt: string;
  expiresAt: string;
  consumedAt: string | null;
};

export type RateLimitCheckResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

export type LeaderboardPhotoRow = {
  id: string;
  invitation_slug: string;
  participant_id: string | null;
  guest_name: string | null;
  challenge_id: string | null;
  created_at: string;
  moderation_status: string;
};

export type MemoryModerationTransition = {
  slug: string;
  id: string;
  storagePath: string;
  expectedStatus: ModerationStatus;
  status: 'approved' | 'rejected';
};

export interface EditionDatabaseProvider {
  readonly name: DatabaseProviderName;
  isConfigured(): boolean;
  listMemoriesPhotos(
    slug: string,
    limit?: number,
    options?: ListMemoriesPhotosOptions
  ): Promise<PublicMemoryPhotoRow[]>;
  countMemoriesPhotos?(slug: string, options?: ListMemoriesPhotosOptions): Promise<number>;
  listMemoriesPhotosForAdmin?(
    slug: string,
    options?: AdminListMemoriesPhotosOptions
  ): Promise<AdminMemoryPhotoRow[]>;
  getMemoryForStudio?(slug: string, id: string): Promise<AdminMemoryPhotoRow | null>;
  compareAndSetMemoryModeration?(input: MemoryModerationTransition): Promise<boolean>;
  countMemoriesByStatus?(slug: string): Promise<MemoriesStatusCounts>;
  insertPendingPhoto(input: InsertPendingPhotoInput): Promise<boolean>;
  checkPhotoExists?(photoId: string, slug: string): Promise<boolean>;
  createUploadIntent(input: CreatePhotoUploadIntentRecordInput): Promise<void>;
  getUploadIntent?(input: {
    photoId: string;
    slug: string;
    bucketName: string;
  }): Promise<PhotoUploadIntentRecord | null>;
  consumeUploadIntent(input: ConsumePhotoUploadIntentInput): Promise<PhotoUploadIntentRecord | null>;
  checkApiRateLimit(bucketKey: string, maxRequests: number, windowSeconds: number): Promise<RateLimitCheckResult>;
  getLeaderboardPhotos(slug: string): Promise<LeaderboardPhotoRow[]>;
  getParticipantPhotos(slug: string, participantId: string): Promise<LeaderboardPhotoRow[]>;
  updateModerationStatus(id: string, slug: string, status: 'approved' | 'rejected'): Promise<boolean>;
  listGiftReservations(registryKey: string): Promise<GiftReservationRow[]>;
  reserveGift(registryKey: string, giftId: string, reservedBy: string, giftName?: string): Promise<ReserveGiftResult>;
}

export type GiftReservationRow = {
  gift_id: string;
  reserved_by: string;
  created_at: string;
};

export type ReserveGiftResult = {
  ok: boolean;
  error?: string;
  reservedBy?: string;
  timestamp?: string;
};

