export type NatanielAtaliaMomentId = "casamento" | "xiguiane";

export interface NatanielAtaliaMoment {
  id: NatanielAtaliaMomentId;
  title: string;
  dateLabel: string;
  shortDateLabel: string;
  weekday: string;
  time: string;
  isoStart: string;
  locationLabel: string;
  city: string;
  country: string;
  referenceNote: string;
  scheduleNote: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  mapsUrl: string;
  directionsUrl: string;
  wazeUrl: string;
  embedUrl: string;
  icsUid: string;
  icsFilename: string;
  calendarStartUtc: string;
  calendarDescription: string;
  photoSrc: string;
  photoAlt: string;
}

export const NATANIEL_ATALIA_SLUG = "atalianatanielswedding" as const;
export const NATANIEL_ATALIA_CANONICAL_URL =
  "https://edition.haxrsignature.com/atalianatanielswedding" as const;
export const NATANIEL_ATALIA_REGISTRY_KEY =
  "nataniel-atalia-midnight-rose" as const;
export const NATANIEL_ATALIA_ADMIN_ENV_VAR =
  "EDITION_EVENT_NATANIEL_ATALIA_ID" as const;

export const NATANIEL_ATALIA_COUNTDOWN_TARGET_ISO =
  "2026-12-05T11:00:00+02:00" as const;
export const NATANIEL_ATALIA_XIGUIANE_ISO =
  "2026-12-06T11:00:00+02:00" as const;
export const NATANIEL_ATALIA_TIMEZONE = "Africa/Maputo" as const;

export const NATANIEL_ATALIA_COUPLE = {
  editorialName: "Atália & Nataniel",
  fullNames: "Atália Mabessa & Nataniel Cossa",
  bride: {
    fullName: "Atália Mabessa",
    shortName: "Atália",
    parents: "Daniel Mabessa e Margarida José Macamo",
    lineageLabel: "Filha de Daniel Mabessa e Margarida José Macamo",
  },
  groom: {
    fullName: "Nataniel Cossa",
    shortName: "Nataniel",
    parents: "Salvador Semende Cossa e Flora Andela",
    lineageLabel: "Filho de Salvador Semende Cossa e Flora Andela",
  },
  monogram: {
    letters: "A & N",
    imageSrc: "/images/nataniel-atalia/monograma.png",
    alt: "Monograma Oficial A & N de Atália & Nataniel",
  },
  ceremonialMessage:
    "Em nome do amor que nos une e sob a bênção de Deus, temos o prazer de convidá-lo para a celebração do nosso casamento.",
  guestPassNote: "Convite Individual · Válido para até 2 pessoas",
  maxGuestsPerInvite: 2,
  copyright:
    "© 2026 Atália Mabessa & Nataniel Cossa · Todos os direitos reservados.",
} as const;

export const NATANIEL_ATALIA_COLORS = {
  primary: "#142C43",
  secondary: "#D5A3AE",
  accent: "#B89B70",
  surface: "#F7F2EA",
  text: "#29343D",
  midnightDeep: "#0C1C2C",
  midnightLight: "#28465F",
  dustyRoseShadow: "#AC7585",
  dustyRoseHighlight: "#E7BCC5",
  champagneShadow: "#8D7047",
  champagneHighlight: "#DCC6A1",
  ivoryBorder: "#D9CEBC",
  mutedEditorial: "#85765F",
} as const;

/**
 * Curadoria Fotográfica Oficial (cópias byte-a-byte sem degradação de qualidade).
 * - IMG_8269 -> capa.jpg / og-image.jpg (imagem principal, casal frente a frente)
 * - IMG_8077 -> segunda-capa.jpg (imagem complementar sorridente)
 * - IMG_8268 -> jornada-intimidade.jpg (momento íntimo espontâneo)
 * - IMG_8078 -> os-noivos.jpg (retrato formal para Noivos & Contagem Regressiva)
 */
export const NATANIEL_ATALIA_MEDIA = {
  capa: "/images/nataniel-atalia/capa.jpg",
  ogImage: "/images/nataniel-atalia/og-image.jpg",
  segundaCapa: "/images/nataniel-atalia/segunda-capa.jpg",
  jornadaIntimidade: "/images/nataniel-atalia/jornada-intimidade.jpg",
  osNoivos: "/images/nataniel-atalia/os-noivos.jpg",
  monograma: "/images/nataniel-atalia/monograma.png",
} as const;

export const NATANIEL_ATALIA_MOMENTS: readonly NatanielAtaliaMoment[] = [
  {
    id: "casamento",
    title: "Casamento",
    dateLabel: "Sábado, 05 de Dezembro de 2026",
    shortDateLabel: "05 de Dezembro de 2026",
    weekday: "Sábado",
    time: "11h00",
    isoStart: NATANIEL_ATALIA_COUNTDOWN_TARGET_ISO,
    locationLabel: "Xai-Xai · Bairro de Marien Ngouabi",
    city: "Xai-Xai",
    country: "Moçambique",
    referenceNote: "Bairro de Marien Ngouabi, Cidade de Xai-Xai",
    scheduleNote:
      "Início às 11h00 (hora local de Maputo). Celebração do Casamento de Atália & Nataniel.",
    coordinates: {
      lat: -25.038901,
      lng: 33.706685,
    },
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=-25.038901,33.706685",
    directionsUrl:
      "https://www.google.com/maps/dir/?api=1&destination=-25.038901%2C33.706685",
    wazeUrl: "https://waze.com/ul?ll=-25.038901%2C33.706685&navigate=yes",
    embedUrl:
      "https://maps.google.com/maps?q=-25.038901,33.706685&hl=pt&z=16&output=embed",
    icsUid: "nataniel-atalia-casamento-20261205@haxrsignature.com",
    icsFilename: "Casamento-Atalia-e-Nataniel-05-12-2026.ics",
    calendarStartUtc: "20261205T090000Z",
    calendarDescription:
      "Casamento de Atália Mabessa & Nataniel Cossa — Sábado, 05 de Dezembro de 2026 às 11h00 em Xai-Xai, Bairro de Marien Ngouabi.",
    photoSrc: NATANIEL_ATALIA_MEDIA.segundaCapa,
    photoAlt: "Atália Mabessa & Nataniel Cossa — Casamento em Xai-Xai",
  },
  {
    id: "xiguiane",
    title: "Xiguiane",
    dateLabel: "Domingo, 06 de Dezembro de 2026",
    shortDateLabel: "06 de Dezembro de 2026",
    weekday: "Domingo",
    time: "11h00",
    isoStart: NATANIEL_ATALIA_XIGUIANE_ISO,
    locationLabel: "Bairro do Fomento Sial · Maputo",
    city: "Maputo",
    country: "Moçambique",
    referenceNote: "Bairro do Fomento Sial, Cidade de Maputo",
    scheduleNote:
      "Início às 11h00 (hora local de Maputo). Celebração do Xiguiane de Atália & Nataniel.",
    coordinates: {
      lat: -25.931031,
      lng: 32.484805,
    },
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=-25.931031,32.484805",
    directionsUrl:
      "https://www.google.com/maps/dir/?api=1&destination=-25.931031%2C32.484805",
    wazeUrl: "https://waze.com/ul?ll=-25.931031%2C32.484805&navigate=yes",
    embedUrl:
      "https://maps.google.com/maps?q=-25.931031,32.484805&hl=pt&z=16&output=embed",
    icsUid: "nataniel-atalia-xiguiane-20261206@haxrsignature.com",
    icsFilename: "Xiguiane-Atalia-e-Nataniel-06-12-2026.ics",
    calendarStartUtc: "20261206T090000Z",
    calendarDescription:
      "Xiguiane de Atália Mabessa & Nataniel Cossa — Domingo, 06 de Dezembro de 2026 às 11h00 no Bairro do Fomento Sial, Maputo.",
    photoSrc: NATANIEL_ATALIA_MEDIA.jornadaIntimidade,
    photoAlt: "Atália Mabessa & Nataniel Cossa — Xiguiane no Bairro do Fomento Sial",
  },
];

export interface MonetaryContributionChannel {
  id: "emola" | "bim";
  providerLabel: string;
  badgeText: string;
  accountNumber: string;
  copyValue: string;
  holderName?: string;
}

export const NATANIEL_ATALIA_CONTRIBUTION_CHANNELS: readonly MonetaryContributionChannel[] = [
  {
    id: "emola",
    providerLabel: "e-Mola",
    badgeText: "CARTEIRA MÓVEL",
    accountNumber: "87 413 5951",
    copyValue: "874135951",
    holderName: "Atália Daniel Mabessa",
  },
  {
    id: "bim",
    providerLabel: "Banco BIM",
    badgeText: "TRANSFERÊNCIA BANCÁRIA",
    accountNumber: "0001 000 000 251 452 422 57",
    copyValue: "0001 000 000 251 452 422 57",
  },
];

export const NATANIEL_ATALIA_STORAGE_KEYS = {
  photosRecord: "natanielAtaliaPhotosRecord",
  rsvpDraftNoticeDismissed: "natanielAtaliaDraftNotice",
} as const;

export function buildMomentGoogleCalendarUrl(moment: NatanielAtaliaMoment): string {
  const title = encodeURIComponent(
    `${moment.title} — Atália Mabessa & Nataniel Cossa`
  );
  // Sem horário de encerramento inventado: evento pontual às 11h00 Africa/Maputo (09h00Z)
  const dates = `${moment.calendarStartUtc}/${moment.calendarStartUtc}`;
  const details = encodeURIComponent(
    `${moment.calendarDescription}\n\nLocalização: ${moment.locationLabel}\nGoogle Maps: ${moment.mapsUrl}`
  );
  const location = encodeURIComponent(
    `${moment.locationLabel}, ${moment.country}`
  );
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dates}&details=${details}&location=${location}`;
}

export function buildMomentIcsContent(moment: NatanielAtaliaMoment): string {
  const escapedDesc = moment.calendarDescription.replace(/,/g, "\\,");
  const escapedLocation = `${moment.locationLabel}, ${moment.country}`.replace(
    /,/g,
    "\\,"
  );
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//HAXR Signature//Atalia & Nataniel Wedding//PT",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${moment.icsUid}`,
    "DTSTAMP:20261128T000000Z",
    `DTSTART:${moment.calendarStartUtc}`,
    `SUMMARY:${moment.title} — Atália & Nataniel`,
    `DESCRIPTION:${escapedDesc}\\nGoogle Maps: ${moment.mapsUrl}`,
    `LOCATION:${escapedLocation}`,
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
