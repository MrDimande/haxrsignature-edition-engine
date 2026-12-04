import { resolveSlug } from "@lib/engine";
import {
  getInvitation,
  type InvitationConfig,
  type MemoriesVariant,
  type InvitationCompetitionConfig,
  type GalleryModerationPolicy,
  type MemoriesTablePolicy,
} from "@data/invitations";
import type { ModerationStatus } from "@lib/db/types";
import {
  JESSICA_SAMUEL_CHALLENGE_LABELS,
  JESSICA_SAMUEL_TABLE_LABELS,
  JESSICA_SAMUEL_TABLES,
} from "./events/jessica-samuel";
import { NEIDY_JOSE_CHALLENGE_LABELS } from "./events/neidy-jose";

/**
 * Whitelist oficial padrão dos 12 desafios do Plus Memories no servidor.
 */
export const PLUS_MEMORIES_CHALLENGE_WHITELIST = [
  "01", "02", "03", "04", "05", "06",
  "07", "08", "09", "10", "11", "12",
] as const;

export const TRADITIONAL_MEMORIES_CHALLENGE_WHITELIST = [
  "01", "02", "03", "04", "05", "06", "07", "08",
] as const;

export const JESSICA_SAMUEL_TABLE_IDS = JESSICA_SAMUEL_TABLES.map((t) => t.id);

export interface MemoriesChallengeMeta {
  number: string;
  title: string;
}

export interface MemoriesEventConfig {
  enabled: true;
  variant: MemoriesVariant;
  invitationSlug: string;
  bucket: string;
  opensAt: string | null;
  closesAt: string | null;
  uploadsEnabled: boolean;
  moderationRequired: boolean;
  publicGalleryEnabled: boolean;
  galleryModerationPolicy: GalleryModerationPolicy;
  tablePolicy: MemoriesTablePolicy;
  tableIds: readonly string[];
  tableLabels: Readonly<Record<string, string>>;
  challengeLabels: Readonly<Record<string, MemoriesChallengeMeta>>;
  maxImageFileSizeBytes: number;
  maxVideoFileSizeBytes: number;
  exportMaxVideoFileSizeBytes: number;
  acceptedImageMimeTypes: readonly string[];
  acceptedVideoMimeTypes: readonly string[];
  maxCaptionLength: number;
  maxGuestNameLength: number;
  signedUrlTtlSeconds: number;
  uploadIntentTtlSeconds: number;
  competition: InvitationCompetitionConfig | null;
  challengeWhitelist: readonly string[];
}

const DEFAULT_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
] as const;

const DEFAULT_VIDEO_MIME_TYPES = [
  "video/mp4",
  "video/quicktime",
  "video/webm",
] as const;

/** Defaults partilhados por todos os eventos */
const MEMORIES_DEFAULTS = {
  bucket: "wedding-photos",
  opensAt: null,
  closesAt: null,
  moderationRequired: true,
  publicGalleryEnabled: true,
  uploadsEnabled: true,
  maxImageFileSizeBytes: 25 * 1024 * 1024,
  maxVideoFileSizeBytes: 100 * 1024 * 1024,
  acceptedImageMimeTypes: DEFAULT_IMAGE_MIME_TYPES,
  acceptedVideoMimeTypes: DEFAULT_VIDEO_MIME_TYPES,
  maxCaptionLength: 200,
  maxGuestNameLength: 80,
  signedUrlTtlSeconds: 300,
  uploadIntentTtlSeconds: 15 * 60,
} as const;

export const MEMORIES_ACCEPTED_MIME_TYPES = [
  ...DEFAULT_IMAGE_MIME_TYPES,
  ...DEFAULT_VIDEO_MIME_TYPES,
] as const;

export type MemoriesMimeType = (typeof MEMORIES_ACCEPTED_MIME_TYPES)[number];

function envKillSwitchDisabled(slug: string, kind: "UPLOADS" | "GALLERY"): boolean {
  const normalizedSlug = slug.trim().toUpperCase().replace(/[^A-Z0-9]+/g, "_");
  const globalVal = process.env[`MEMORIES_${kind}_DISABLED`]?.trim().toLowerCase();
  const slugVal = process.env[`MEMORIES_${kind}_DISABLED_${normalizedSlug}`]?.trim().toLowerCase();
  return globalVal === "1" || globalVal === "true" || slugVal === "1" || slugVal === "true";
}

export function getAllowedPublicStatusesForConfig(
  config: Pick<MemoriesEventConfig, "galleryModerationPolicy" | "moderationRequired">
): ModerationStatus[] {
  if (config.galleryModerationPolicy === "legacy-exclude-rejected") {
    return ["approved", "pending"];
  }
  return ["approved"];
}

export function isWithinMemoriesWindow(
  config: Pick<MemoriesEventConfig, "opensAt" | "closesAt">,
  now: Date = new Date()
): boolean {
  const nowMs = now.getTime();
  if (config.opensAt) {
    const opensMs = Date.parse(config.opensAt);
    if (Number.isFinite(opensMs) && nowMs < opensMs) return false;
  }
  if (config.closesAt) {
    const closesMs = Date.parse(config.closesAt);
    if (Number.isFinite(closesMs) && nowMs > closesMs) return false;
  }
  return true;
}

function resolveEnvIsoOverride(envKey: string): string | null {
  if (typeof window !== "undefined") return null;
  const raw = process.env[envKey]?.trim();
  if (!raw) return null;
  return Number.isFinite(Date.parse(raw)) ? raw : null;
}

/**
 * Resolve a config de memórias para um dado slug.
 * Retorna `null` se o slug não existir, não estiver activo,
 * ou não tiver `features.memories.enabled`.
 */
export function resolveMemoriesConfig(slug: string): MemoriesEventConfig | null {
  const canonical = resolveSlug(slug);
  if (!canonical) return null;

  const invitation = getInvitation(canonical);
  if (!invitation || invitation.status !== "active") return null;
  if (!invitation.features?.memories?.enabled) return null;

  const memoriesFeature = invitation.features.memories;
  const competition = memoriesFeature.competition ?? null;
  const isPlus = memoriesFeature.variant === "plus-memories";

  const uploadsKillSwitched = envKillSwitchDisabled(invitation.slug, "UPLOADS");
  const galleryKillSwitched = envKillSwitchDisabled(invitation.slug, "GALLERY");

  const tablePolicy: MemoriesTablePolicy =
    memoriesFeature.tablePolicy ??
    (invitation.slug === "jessicasamuelwedding"
      ? "whitelist"
      : invitation.slug === "jessicaesamueltraditionalwedding"
        ? "legacy-optional"
        : "none");

  const tableIds: readonly string[] =
    memoriesFeature.tableIds ??
    (tablePolicy === "whitelist" ? JESSICA_SAMUEL_TABLE_IDS : []);

  const normalizedSlugKey = invitation.slug.trim().toUpperCase().replace(/[^A-Z0-9]+/g, "_");
  const envOpensAt = resolveEnvIsoOverride(`MEMORIES_${normalizedSlugKey}_OPENS_AT`);
  const envClosesAt = resolveEnvIsoOverride(`MEMORIES_${normalizedSlugKey}_CLOSES_AT`);

  const tableLabels: Readonly<Record<string, string>> =
    invitation.slug === "jessicasamuelwedding" ? JESSICA_SAMUEL_TABLE_LABELS : {};

  const challengeLabels: Readonly<Record<string, MemoriesChallengeMeta>> =
    invitation.slug === "jessicasamuelwedding"
      ? JESSICA_SAMUEL_CHALLENGE_LABELS
      : invitation.slug === "neidyejosewedding"
        ? NEIDY_JOSE_CHALLENGE_LABELS
        : {};

  return {
    ...MEMORIES_DEFAULTS,
    enabled: true,
    variant: memoriesFeature.variant,
    invitationSlug: invitation.slug,
    opensAt: envOpensAt ?? memoriesFeature.opensAt ?? MEMORIES_DEFAULTS.opensAt,
    closesAt: envClosesAt ?? memoriesFeature.closesAt ?? MEMORIES_DEFAULTS.closesAt,
    uploadsEnabled: (memoriesFeature.uploadsEnabled ?? true) && !uploadsKillSwitched,
    publicGalleryEnabled:
      (memoriesFeature.publicGalleryEnabled ?? true) && !galleryKillSwitched,
    galleryModerationPolicy:
      memoriesFeature.galleryModerationPolicy ?? "approved-only",
    tablePolicy,
    tableIds,
    tableLabels,
    challengeLabels,
    maxImageFileSizeBytes:
      memoriesFeature.maxImageFileSizeBytes ?? MEMORIES_DEFAULTS.maxImageFileSizeBytes,
    maxVideoFileSizeBytes:
      memoriesFeature.maxVideoFileSizeBytes ?? MEMORIES_DEFAULTS.maxVideoFileSizeBytes,
    exportMaxVideoFileSizeBytes: Math.max(
      memoriesFeature.maxVideoFileSizeBytes ?? MEMORIES_DEFAULTS.maxVideoFileSizeBytes,
      memoriesFeature.exportMaxVideoFileSizeBytes ??
        memoriesFeature.maxVideoFileSizeBytes ??
        MEMORIES_DEFAULTS.maxVideoFileSizeBytes,
    ),
    competition,
    challengeWhitelist:
      memoriesFeature.challengeWhitelist ??
      (isPlus ? PLUS_MEMORIES_CHALLENGE_WHITELIST : TRADITIONAL_MEMORIES_CHALLENGE_WHITELIST),
  };
}

/**
 * Verifica se um slug tem memórias activadas.
 */
export function isMemoriesEnabledForSlug(slug: string): boolean {
  return resolveMemoriesConfig(slug) !== null;
}

/**
 * Retorna o convite completo se tem memórias activadas.
 */
export function getMemoriesInvitation(slug: string): InvitationConfig | null {
  const canonical = resolveSlug(slug);
  if (!canonical) return null;
  const invitation = getInvitation(canonical);
  if (!invitation || invitation.status !== "active") return null;
  if (!invitation.features?.memories?.enabled) return null;
  return invitation;
}
