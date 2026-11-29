import { NATANIEL_ATALIA_SLUG } from "./event-details";

export type NatanielAtaliaMomentChoice =
  | "casamento"
  | "xiguiane"
  | "ambos"
  | "declined";

export type NatanielAtaliaActiveCeremonyChoice = "casamento" | "declined";

export type NatanielAtaliaHistoricalCategory =
  | "casamento_confirmed"
  | "xiguiane_legacy_only"
  | "ambos_legacy"
  | "declined"
  | "unmarked";

export const NATANIEL_ATALIA_RSVP_MAX_GUESTS = 2 as const;
export const NATANIEL_ATALIA_RSVP_NOTE_LIMIT = 280 as const;

export const NATANIEL_ATALIA_MOMENT_OPTIONS: Readonly<
  Record<
    NatanielAtaliaMomentChoice,
    {
      choice: NatanielAtaliaMomentChoice;
      attending: boolean;
      label: string;
      shortLabel: string;
      marker: string;
    }
  >
> = {
  casamento: {
    choice: "casamento",
    attending: true,
    label: "Casamento — 05/12/2026",
    shortLabel: "Casamento (05 Dez)",
    marker: "[Momento: Casamento 05/12/2026]",
  },
  xiguiane: {
    choice: "xiguiane",
    attending: true,
    label: "Xiguiane — 06/12/2026",
    shortLabel: "Xiguiane (06 Dez)",
    marker: "[Momento: Xiguiane 06/12/2026]",
  },
  ambos: {
    choice: "ambos",
    attending: true,
    label: "Ambos os momentos",
    shortLabel: "Casamento (05 Dez) & Xiguiane (06 Dez)",
    marker: "[Momentos: Casamento 05/12 + Xiguiane 06/12]",
  },
  declined: {
    choice: "declined",
    attending: false,
    label: "Não comparecerá",
    shortLabel: "Ausência notificada",
    marker: "[Momentos: Não comparecerá]",
  },
};

// Personal blessing budget when the longest marker ("[Momentos: Casamento 05/12 + Xiguiane 06/12] | ", 48 chars) is prepended
export const NATANIEL_ATALIA_PERSONAL_NOTE_MAX_CHARS =
  NATANIEL_ATALIA_RSVP_NOTE_LIMIT -
  (NATANIEL_ATALIA_MOMENT_OPTIONS.ambos.marker.length + 3);

const SPOOFED_MOMENT_MARKER_PATTERN = /\[\s*momento(?:s)?\s*:[^\]]*\]?/i;

export function countCodePoints(text: string): number {
  return Array.from(text).length;
}

export function sliceCodePoints(text: string, maxCodePoints: number): string {
  if (maxCodePoints <= 0) return "";
  return Array.from(text).slice(0, maxCodePoints).join("");
}

export function hasInjectedMomentMarker(text?: string | null): boolean {
  if (!text) return false;
  return SPOOFED_MOMENT_MARKER_PATTERN.test(text);
}

export function normalizeMomentChoice(
  raw: unknown
): NatanielAtaliaMomentChoice | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().toLowerCase();
  if (trimmed === "casamento") return "casamento";
  if (trimmed === "xiguiane") return "xiguiane";
  if (trimmed === "ambos") return "ambos";
  if (trimmed === "declined" || trimmed === "nao") return "declined";
  return null;
}

export function extractNatanielAtaliaMomentFromNotes(
  rawNotes?: string | null
): NatanielAtaliaMomentChoice | null {
  if (!rawNotes) return null;
  const text = String(rawNotes);
  for (const option of Object.values(NATANIEL_ATALIA_MOMENT_OPTIONS)) {
    if (text.includes(option.marker)) {
      return option.choice;
    }
  }
  return null;
}

export function stripExistingMomentMarkers(rawMessage?: string | null): string {
  if (!rawMessage) return "";
  let cleaned = rawMessage;
  for (const option of Object.values(NATANIEL_ATALIA_MOMENT_OPTIONS)) {
    cleaned = cleaned.split(option.marker).join("");
  }
  return cleaned.replace(/^\s*\|\s*/, "").trim();
}

/**
 * Extracts only the preserved personal note/metadata section stored after the moment marker
 * on the `Mensagem: ...` line of `public.guests.guest_notes`.
 */
export function extractNatanielAtaliaPersonalMessageFromNotes(
  rawGuestNotes?: string | null
): string {
  if (!rawGuestNotes) return "";
  const text = String(rawGuestNotes);
  const idx = text.indexOf("Mensagem:");
  if (idx === -1) return "";
  let msgSegment = text.slice(idx + "Mensagem:".length).trim();
  const nextMeta = msgSegment.search(/\r?\n(?:Tamanho|Dress code):/);
  if (nextMeta !== -1) {
    msgSegment = msgSegment.slice(0, nextMeta);
  }
  return stripExistingMomentMarkers(msgSegment);
}

export type BuildTwoMomentRsvpNoteResult =
  | {
      ok: true;
      momentChoice: NatanielAtaliaMomentChoice;
      marker: string;
      messageForBride: string;
      personalMessage: string;
    }
  | {
      ok: false;
      error: string;
    };

/**
 * Classifica um registo de convidado histórico sem mutar marcadores gravados na BD.
 * Utilizado em auditorias para distinguir confirmações válidas para 05/12 de registos
 * históricos que mencionavam o extinto Xiguiane de 06/12.
 */
export function classifyNatanielAtaliaHistoricalRsvp(input: {
  attending?: boolean | null;
  status?: string | null;
  guestNotes?: string | null;
}): {
  marker: NatanielAtaliaMomentChoice | null;
  category: NatanielAtaliaHistoricalCategory;
  requiresReconfirmation: boolean;
} {
  const marker = extractNatanielAtaliaMomentFromNotes(input.guestNotes);
  const isDeclined =
    input.attending === false ||
    input.status === "declined" ||
    marker === "declined";

  if (isDeclined) {
    return { marker, category: "declined", requiresReconfirmation: false };
  }
  if (marker === "casamento") {
    return { marker, category: "casamento_confirmed", requiresReconfirmation: false };
  }
  if (marker === "xiguiane") {
    return { marker, category: "xiguiane_legacy_only", requiresReconfirmation: true };
  }
  if (marker === "ambos") {
    return { marker, category: "ambos_legacy", requiresReconfirmation: false };
  }
  return { marker: null, category: "unmarked", requiresReconfirmation: false };
}

/**
 * Evento único Neon com marcador canónico via `messageForBride` → `guest_notes`.
 * Registo informativo para organização/admin/notificações. Na V2 (Single Ceremony),
 * `singleCeremonyOnly: true` aceita exclusivamente `casamento` (05/12/2026) ou `declined`,
 * rejeitando payloads obsoletos (`xiguiane` / `ambos`) sem conversão silenciosa.
 */
export function buildNatanielAtaliaTwoMomentNote(input: {
  attending: boolean;
  requestedMoment?: unknown;
  rawMessageForBride?: unknown;
  existingGuestNotes?: string | null;
  allowExistingDbFallback?: boolean;
  allowTrustedFormattedInput?: boolean;
  singleCeremonyOnly?: boolean;
}): BuildTwoMomentRsvpNoteResult {
  if (
    input.rawMessageForBride !== undefined &&
    input.rawMessageForBride !== null &&
    typeof input.rawMessageForBride !== "string"
  ) {
    return {
      ok: false,
      error: "Formato inválido no campo de mensagem aos noivos.",
    };
  }

  const rawMessageStr =
    typeof input.rawMessageForBride === "string" ? input.rawMessageForBride : "";

  if (!input.allowTrustedFormattedInput && hasInjectedMomentMarker(rawMessageStr)) {
    return {
      ok: false,
      error:
        "Identificador de momento não é permitido dentro do texto da mensagem; utilize as opções oficiais.",
    };
  }

  const explicit = normalizeMomentChoice(input.requestedMoment);
  const fromExistingDb = input.allowExistingDbFallback
    ? extractNatanielAtaliaMomentFromNotes(input.existingGuestNotes)
    : null;

  if (
    input.requestedMoment !== undefined &&
    input.requestedMoment !== null &&
    String(input.requestedMoment).trim() !== "" &&
    !explicit
  ) {
    return {
      ok: false,
      error: input.singleCeremonyOnly
        ? "Seleccione uma opção válida de presença (Casamento — 05/12/2026 em Xai-Xai ou Não comparecerá)."
        : "Seleccione um momento válido (Casamento — 05/12/2026, Xiguiane — 06/12/2026, Ambos os momentos ou Não comparecerá).",
    };
  }

  if (
    input.singleCeremonyOnly &&
    (explicit === "xiguiane" || explicit === "ambos")
  ) {
    return {
      ok: false,
      error:
        "Esta versão do formulário está desactualizada: apenas a cerimónia de Casamento (05/12/2026 em Xai-Xai) se encontra activa. Por favor, actualiza a página e confirma novamente a tua presença.",
    };
  }

  let chosen: NatanielAtaliaMomentChoice | null = explicit;
  if (!chosen) {
    if (!input.attending) {
      chosen = "declined";
    } else if (input.singleCeremonyOnly) {
      chosen = "casamento";
    } else if (fromExistingDb && fromExistingDb !== "declined") {
      chosen = fromExistingDb;
    }
  }

  if (!chosen) {
    return {
      ok: false,
      error:
        "Indique em qual momento irá participar (Casamento — 05/12/2026, Xiguiane — 06/12/2026 ou Ambos os momentos).",
    };
  }

  const meta = NATANIEL_ATALIA_MOMENT_OPTIONS[chosen];
  if (input.attending && !meta.attending) {
    return {
      ok: false,
      error:
        "Inconsistência: não pode confirmar presença com a opção 'Não comparecerá'.",
    };
  }
  if (!input.attending && meta.attending) {
    return {
      ok: false,
      error:
        "Inconsistência: seleccione 'Não comparecerá' quando não puder estar presente.",
    };
  }

  const cleanPersonal = stripExistingMomentMarkers(rawMessageStr);
  if (!cleanPersonal) {
    return {
      ok: true,
      momentChoice: chosen,
      marker: meta.marker,
      messageForBride: meta.marker,
      personalMessage: "",
    };
  }

  const prefix = `${meta.marker} | `;
  const remainingBudget = Math.max(
    0,
    NATANIEL_ATALIA_RSVP_NOTE_LIMIT - countCodePoints(prefix)
  );
  const fittedPersonal = sliceCodePoints(cleanPersonal, remainingBudget).trimEnd();
  const formatted = fittedPersonal ? `${prefix}${fittedPersonal}` : meta.marker;

  return {
    ok: true,
    momentChoice: chosen,
    marker: meta.marker,
    messageForBride: formatted,
    personalMessage: fittedPersonal,
  };
}

export function isNatanielAtaliaSlug(slug: string): boolean {
  return slug.trim().toLowerCase() === NATANIEL_ATALIA_SLUG;
}
