import { NATANIEL_ATALIA_SLUG } from "./event-details";

export type NatanielAtaliaMomentChoice =
  | "casamento"
  | "xiguiane"
  | "ambos"
  | "declined";

export const NATANIEL_ATALIA_RSVP_MAX_GUESTS = 2 as const;
export const NATANIEL_ATALIA_RSVP_NOTE_LIMIT = 280 as const;

export const NATANIEL_ATALIA_MOMENT_OPTIONS: Readonly<
  Record<
    NatanielAtaliaMomentChoice,
    {
      choice: NatanielAtaliaMomentChoice;
      attending: boolean;
      label: string;
      marker: string;
    }
  >
> = {
  casamento: {
    choice: "casamento",
    attending: true,
    label: "Casamento — 05/12/2026",
    marker: "[Momento: Casamento 05/12/2026]",
  },
  xiguiane: {
    choice: "xiguiane",
    attending: true,
    label: "Xiguiane — 06/12/2026",
    marker: "[Momento: Xiguiane 06/12/2026]",
  },
  ambos: {
    choice: "ambos",
    attending: true,
    label: "Ambos os momentos",
    marker: "[Momentos: Casamento 05/12 + Xiguiane 06/12]",
  },
  declined: {
    choice: "declined",
    attending: false,
    label: "Não poderei comparecer",
    marker: "[Momentos: Não comparecerá]",
  },
};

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
 * Alternativa de evento único Neon via `messageForBride` → `guest_notes`.
 * Nota: trata-se exclusivamente de registo informativo para a organização/admin
 * e notificações, NÃO constituindo controlo independente de elegibilidade por dia.
 */
export function buildNatanielAtaliaTwoMomentNote(input: {
  attending: boolean;
  requestedMoment?: unknown;
  rawMessageForBride?: unknown;
  existingGuestNotes?: string | null;
}): BuildTwoMomentRsvpNoteResult {
  const rawMessageStr =
    typeof input.rawMessageForBride === "string" ? input.rawMessageForBride : "";

  const explicit = normalizeMomentChoice(input.requestedMoment);
  const fromPayloadNotes = extractNatanielAtaliaMomentFromNotes(rawMessageStr);
  const fromExistingDb = extractNatanielAtaliaMomentFromNotes(
    input.existingGuestNotes
  );

  if (
    input.requestedMoment !== undefined &&
    input.requestedMoment !== null &&
    String(input.requestedMoment).trim() !== "" &&
    !explicit
  ) {
    return {
      ok: false,
      error:
        "Seleccione um momento válido (Casamento 05/12, Xiguiane 06/12, Ambos ou Não poderei comparecer).",
    };
  }

  let chosen: NatanielAtaliaMomentChoice | null = explicit ?? fromPayloadNotes;
  if (!chosen) {
    if (!input.attending) {
      chosen = "declined";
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
        "Inconsistência: não pode confirmar presença com o marcador 'Não poderei comparecer'.",
    };
  }
  if (!input.attending && meta.attending) {
    return {
      ok: false,
      error:
        "Inconsistência: seleccione 'Não poderei comparecer' quando não puder estar presente.",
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
    NATANIEL_ATALIA_RSVP_NOTE_LIMIT - prefix.length
  );
  const fittedPersonal = cleanPersonal.slice(0, remainingBudget).trimEnd();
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
