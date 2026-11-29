import type { Transition, Variants } from "framer-motion";

/**
 * Sistema Cinematográfico de Movimento — "The Unfolding of Forever"
 * Atália & Nataniel · Midnight Blue (#142C43), Dusty Rose (#D5A3AE), Champagne Gold (#B89B70), Ivory Silk (#F7F2EA).
 *
 * Isolamento estrito: tokens, curvas e variantes exclusivos do perfil `nataniel-atalia-wedding`.
 * Apenas propriedades GPU-friendly (`transform`, `opacity`, `clip-path`).
 * Zero scroll-hijacking. Respeito total a `prefers-reduced-motion: reduce`.
 */

export const LUXURY_EASE = [0.22, 1, 0.36, 1] as const;
export const REVEAL_EASE = [0.16, 1, 0.3, 1] as const;
export const ENVELOPE_EASE = [0.65, 0, 0.35, 1] as const;

export const NATANIEL_ATALIA_VIEWPORT = {
  once: true,
  amount: "some",
} as const;

export const NATANIEL_ATALIA_TRANSITIONS = {
  envelopeCurtain: {
    duration: 1.05,
    ease: ENVELOPE_EASE,
  } satisfies Transition,
  envelopeFlap: {
    duration: 0.82,
    ease: LUXURY_EASE,
  } satisfies Transition,
  monogramSeal: {
    duration: 1.05,
    delay: 0.12,
    ease: LUXURY_EASE,
  } satisfies Transition,
  heroStage: {
    duration: 1.4,
    ease: LUXURY_EASE,
  } satisfies Transition,
  veilText: {
    duration: 0.9,
    ease: REVEAL_EASE,
  } satisfies Transition,
  silkSection: {
    duration: 0.85,
    ease: LUXURY_EASE,
  } satisfies Transition,
  hairlineDraw: {
    duration: 0.95,
    ease: REVEAL_EASE,
  } satisfies Transition,
  lineageSide: {
    duration: 0.92,
    ease: LUXURY_EASE,
  } satisfies Transition,
  photoUnmask: {
    duration: 1.05,
    ease: REVEAL_EASE,
  } satisfies Transition,
  tactilePress: {
    duration: 0.24,
    ease: LUXURY_EASE,
  } satisfies Transition,
  modalBackdrop: {
    duration: 0.32,
    ease: REVEAL_EASE,
  } satisfies Transition,
  modalSurface: {
    duration: 0.42,
    ease: LUXURY_EASE,
  } satisfies Transition,
} as const;

export const coverMonogramSealVariants: Variants = {
  hidden: {
    opacity: 0,
    scale: 0.92,
    y: 12,
  },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: NATANIEL_ATALIA_TRANSITIONS.monogramSeal,
  },
  exit: {
    opacity: 0,
    scale: 1.04,
    y: -14,
    transition: {
      duration: 0.55,
      ease: ENVELOPE_EASE,
    },
  },
};

export const heroBackgroundVariants: Variants = {
  dormant: {
    scale: 1.045,
    opacity: 0.92,
  },
  entered: {
    scale: 1,
    opacity: 1,
    transition: NATANIEL_ATALIA_TRANSITIONS.heroStage,
  },
};

export const heroLineRevealVariants: Variants = {
  dormant: {
    opacity: 0,
    y: 22,
  },
  entered: (customDelay = 0) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.95,
      delay: customDelay,
      ease: REVEAL_EASE,
    },
  }),
};

export const hairlineExpandVariants: Variants = {
  hidden: {
    scaleX: 0,
    opacity: 0,
  },
  visible: {
    scaleX: 1,
    opacity: 1,
    transition: NATANIEL_ATALIA_TRANSITIONS.hairlineDraw,
  },
};

export const silkPassageVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 20,
  },
  visible: (customDelay = 0) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.85,
      delay: customDelay,
      ease: LUXURY_EASE,
    },
  }),
};

export const lineageConvergeLeftVariants: Variants = {
  hidden: {
    opacity: 0,
    x: -18,
  },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.9,
      delay: 0.14,
      ease: LUXURY_EASE,
    },
  },
};

export const lineageConvergeRightVariants: Variants = {
  hidden: {
    opacity: 0,
    x: 18,
  },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.9,
      delay: 0.22,
      ease: LUXURY_EASE,
    },
  },
};

export const galleryUnmaskVariants: Variants = {
  hidden: {
    opacity: 0,
    clipPath: "inset(6% 0% 6% 0% round 24px)",
    scale: 1.025,
  },
  visible: (customDelay = 0) => ({
    opacity: 1,
    clipPath: "inset(0% 0% 0% 0% round 24px)",
    scale: 1,
    transition: {
      duration: 1.05,
      delay: customDelay,
      ease: REVEAL_EASE,
    },
  }),
};

export const ceremonyDiptychVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 26,
    scale: 0.988,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.95,
      ease: LUXURY_EASE,
    },
  },
};
