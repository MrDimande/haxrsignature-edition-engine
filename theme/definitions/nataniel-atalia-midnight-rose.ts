import type { TrueTheme } from "../true-types";
import {
  NATANIEL_ATALIA_COLORS,
  NATANIEL_ATALIA_COUPLE,
  NATANIEL_ATALIA_MEDIA,
} from "@lib/nataniel-atalia-wedding/event-details";

export const natanielAtaliaMidnightRoseTheme: TrueTheme = {
  identity: "nataniel-atalia-midnight-rose",
  renderProfile: "nataniel-atalia-wedding",
  structure: "ceremonial",
  flow: "ritual-entry",
  visuals: {
    shapes: "soft-curves",
    spacing: "expansive",
    composition: "center-focus",
  },
  mood: {
    energy: "high",
    emotion: "luxury",
  },
  audio: {
    type: "ambient",
    fadeIn: 1.2,
    volume: 0.35,
    src: "",
    audioStartMode: "explicit-user-choice",
    credit: {
      title: "Technicolor Steamboat",
      artist: "Nickelback",
      rightsHolder: "Nickelback",
      disclaimer:
        "Faixa sonora indicada para o casamento de Atália Mabessa e Nataniel Cossa; ficheiro oficial de áudio pendente de entrega.",
    },
  },
  colors: {
    primary: NATANIEL_ATALIA_COLORS.primary,
    secondary: NATANIEL_ATALIA_COLORS.secondary,
    accent: NATANIEL_ATALIA_COLORS.accent,
    background: NATANIEL_ATALIA_COLORS.surface,
  },
  assets: {
    logoImage: NATANIEL_ATALIA_MEDIA.monograma,
    monogram: NATANIEL_ATALIA_MEDIA.monograma,
    faviconImage: "/images/haxr-favicon.png",
  },
  copy: {
    enterCta: "Ver convite",
    heroEyebrow: "Família e amigos, o casamento de",
    detailsTitle: "Celebração do Matrimónio",
    detailsQuote: NATANIEL_ATALIA_COUPLE.ceremonialMessage,
    intro: {
      headline: NATANIEL_ATALIA_COUPLE.fullNames,
      surname: "Mabessa & Cossa",
      subline: "05 e 06 de Dezembro de 2026 · Xai-Xai & Maputo",
    },
    story: {
      title: "Com Amor",
      subtitle: NATANIEL_ATALIA_COUPLE.ceremonialMessage,
    },
    dressCode: {
      label: "Código de Vestuário",
      title: "Formal Elegante",
      description:
        "Midnight Blue, Dusty Rose, Champagne Gold e Warm Ivory.",
    },
    location: {
      name: "Celebração em Dois Momentos",
      address: "Xai-Xai & Maputo, Moçambique",
      directions:
        "Casamento no Sábado, 05 de Dezembro de 2026 às 11h00 no Bairro de Marien Ngouabi, Xai-Xai. Xiguiane no Domingo, 06 de Dezembro de 2026 às 11h00 no Bairro do Fomento Sial, Maputo.",
      mapCoordinates: "-25.038901, 33.706685",
      externalMapUrl:
        "https://www.google.com/maps/search/?api=1&query=-25.038901,33.706685",
      mapFilter: "",
    },
    rsvpClosing: "A vossa presença é a nossa maior alegria.",
    rsvp: {
      title: "Confirmação de Presença",
      subtitle: "Convite Individual · Válido para até 2 pessoas.",
      deadlineIso: "2026-12-05",
      deadlineLabel: "05 de Dezembro de 2026",
    },
  },
  palette: {
    bgBase: NATANIEL_ATALIA_COLORS.surface,
    textPrimary: NATANIEL_ATALIA_COLORS.text,
    textSecondary: NATANIEL_ATALIA_COLORS.midnightLight,
    accent: NATANIEL_ATALIA_COLORS.accent,
    accentLight: NATANIEL_ATALIA_COLORS.champagneHighlight,
    cardBg: "#ffffff",
    blob1: "rgba(20, 44, 67, 0.14)",
    blob2: "rgba(213, 163, 174, 0.22)",
    blob3: "rgba(184, 155, 112, 0.14)",
    divider: "rgba(184, 155, 112, 0.35)",
  },
};
