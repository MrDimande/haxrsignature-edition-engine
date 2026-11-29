import { resolveSlug } from "@lib/engine";

export type InvitationContext = {
  slug: string;
  giftsRegistryKey?: string;
  photoWallEnabled?: boolean;
  photoWallBucket?: string;
};

const SLUG_ALIASES: Record<string, string> = {
  "jessica-samuel": "jessicasamuelwedding",
  "alexandrina-kenneth": "alexandrinaekennethwedding",
};

const INVITATION_FEATURES: Record<string, Omit<InvitationContext, "slug">> = {
  jessicasamuelwedding: {
    giftsRegistryKey: "jessica-samuel",
    photoWallEnabled: true,
    photoWallBucket: "wedding-photos",
  },
  jessicachadelingerie: {
    giftsRegistryKey: "rose-elegance",
  },
  alexandrinaekennethwedding: {
    giftsRegistryKey: "alexandrina-kenneth",
  },
  babyaylla: {
    giftsRegistryKey: "baby-aylla-couture",
  },
  "atalianatanielswedding": {
    giftsRegistryKey: "nataniel-atalia-midnight-rose",
  },
};

export function resolveInvitationContext(rawSlug: string): InvitationContext | null {
  const trimmed = rawSlug.trim();
  if (!trimmed) return null;

  const aliased = SLUG_ALIASES[trimmed] ?? SLUG_ALIASES[trimmed.toLowerCase()] ?? trimmed;
  const canonical = resolveSlug(aliased) ?? resolveSlug(trimmed) ?? aliased;
  const features = INVITATION_FEATURES[canonical];
  if (!features) return null;

  return { slug: canonical, ...features };
}
