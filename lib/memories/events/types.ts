import type { MemoriesVariant } from "@data/invitations";

export interface MemoriesChallengeDefinition {
  id: string;
  number: string;
  title: string;
  description: string;
}

export interface MemoriesTableDefinition {
  id: string;
  number: number;
  label: string;
  shortLabel?: string;
}

export interface MemoriesThemeTokens {
  profileId: string;
  containerClass: string;
  surfaceBg: string;
  cardBg: string;
  cardCompletedBg: string;
  mutedSurfaceBg: string;
  footerBg: string;
  accentBg: string;
  accentHoverBg: string;
  accentText: string;
  accentSoftBg: string;
  inkText: string;
  secondaryText: string;
  mutedText: string;
  borderColor: string;
  accentBorderColor: string;
  highlightColor: string;
  ctaText: string;
}

export interface MemoriesEventContent {
  eyebrow: string;
  couplePrimary: string;
  coupleSecondary: string;
  coupleConnector: string;
  eventLocationLine: string;
  biblicalReference?: string;
  monogramSrc: string;
  monogramAlt: string;
  monogramSizePx: number;
  introQuote: string;
  introInstruction: string;
  tableGuestPrefix: string;
  timeCapsule?: {
    enabled: boolean;
    opensAfterIso: string | null;
    closesAfterIso: string | null;
    openTitle: string;
    openDescription: string;
    closedTitle?: string;
    closedDescription?: string;
  };
  challengesSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    badgePending: string;
    badgeCompleted: string;
    ctaPending: string;
    ctaCompleted: string;
  };
  progressSection: {
    title: string;
    counterUnitSingular: string;
    counterUnitPlural: string;
  };
  spontaneousSection: {
    title: string;
    description: string;
    ctaLabel: string;
  };
  liveGallery: {
    eyebrow: string;
    title: string;
    countSingular: string;
    countPlural: string;
    emptyTitle: string;
    emptySubtitle: string;
    loadMoreLabel: string;
    downloadPrefix: string;
    shareTitle: string;
    shareFallbackText: string;
    showToast: boolean;
    toastEyebrow: string;
    toastPromptPrefix: string;
    hiddenGalleryMessage: string;
  };
  captureModal: {
    freeMomentEyebrow: string;
    freeMomentTitle: string;
    choosePrompt: string;
    optimizeLabel: string;
    optimizeDescription: string;
    captionLabel: string;
    captionPlaceholder: string;
    nameToggleLabel: string;
    nameFieldLabel: string;
    namePlaceholder: string;
    consentRequired: boolean;
    submitLabel: string;
    optimizingLabel: string;
    uploadingLabel: string;
    confirmedTitle: string;
    confirmedDescription: string;
    moderatedDescription: string;
    queuedTitle: string;
    queuedDescription: string;
    retentionMonths: number;
  };
  footer: {
    signatureEyebrow: string;
    signatureQuote: string;
    editionBadge: string;
  };
}

export interface MemoriesEventProfile {
  slug: string;
  variant: MemoriesVariant;
  challenges: readonly MemoriesChallengeDefinition[];
  tables: readonly MemoriesTableDefinition[];
  tableLabels: Readonly<Record<string, string>>;
  challengeLabels: Readonly<Record<string, { number: string; title: string }>>;
  theme: MemoriesThemeTokens;
  copy: MemoriesEventContent;
}
