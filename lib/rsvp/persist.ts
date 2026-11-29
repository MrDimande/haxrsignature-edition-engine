import { createAdminClient, isSupabaseConfigured } from "@lib/supabase/server";
import { getEditionEventBinding } from "@lib/rsvp/events";
import { resolveDatabaseProviderName } from "@lib/db/config";
import { getNeonPool } from "@lib/db/neon-client";
import {
  buildRsvpIdentityKey,
  normalizeGuestName,
  normalizeRsvpEmail,
  normalizeRsvpPhone,
} from "@lib/rsvp/normalize";
import type { RsvpSubmission } from "@lib/rsvp/send-notification";
import { NATANIEL_ATALIA_SLUG } from "@lib/nataniel-atalia-wedding/event-details";
import {
  buildNatanielAtaliaTwoMomentNote,
  extractNatanielAtaliaMomentFromNotes,
  extractNatanielAtaliaPersonalMessageFromNotes,
  stripExistingMomentMarkers,
} from "@lib/nataniel-atalia-wedding/rsvp-moments";

export type EditionRsvpPersistResult =
  | {
      ok: true;
      guestId: string;
      status: "confirmed" | "declined";
      created: boolean;
      partySize: number;
      plusOnes: number;
      qrToken?: string;
    }
  | {
      ok: false;
      error: string;
      skipped?: string;
    };

type ExistingEditionGuestIdentity = {
  name_normalized: string | null;
  email: string | null;
  phone: string | null;
  archived_at?: string | null;
  deleted_at?: string | null;
  is_incorrect?: boolean | null;
};

export function resolveExistingRsvpIdentityKey(
  candidates: ExistingEditionGuestIdentity[],
  submission: Pick<RsvpSubmission, "name" | "email" | "phone">
): string {
  const activeCandidates = candidates.filter(
    (candidate) =>
      !candidate.archived_at &&
      !candidate.deleted_at &&
      !candidate.is_incorrect
  );
  const email = normalizeRsvpEmail(submission.email);
  const phone = normalizeRsvpPhone(submission.phone);

  const contactMatch = activeCandidates.find((candidate) => {
    if (email && normalizeRsvpEmail(candidate.email) === email) return true;
    if (phone && normalizeRsvpPhone(candidate.phone) === phone) return true;
    return false;
  });

  if (contactMatch?.name_normalized) {
    return contactMatch.name_normalized;
  }

  // Name fallback is safe only when no contact was supplied.
  if (!email && !phone) {
    const normalizedName = normalizeGuestName(submission.name);
    const nameMatch = activeCandidates.find(
      (candidate) =>
        candidate.name_normalized === normalizedName ||
        candidate.name_normalized === `name:${normalizedName}`
    );
    if (nameMatch?.name_normalized) return nameMatch.name_normalized;
  }

  return buildRsvpIdentityKey(submission);
}

export function isRsvpDatabaseConfigured(): boolean {
  try {
    const provider = resolveDatabaseProviderName();
    if (provider === "neon") {
      return Boolean((process.env.DATABASE_URL || "").trim());
    }
  } catch {}
  return isSupabaseConfigured();
}

export async function persistEditionRsvp(
  submission: RsvpSubmission
): Promise<EditionRsvpPersistResult> {
  let provider: "neon" | "supabase" = "supabase";
  try {
    provider = resolveDatabaseProviderName();
  } catch {}

  if (provider === "neon") {
    if (!Boolean((process.env.DATABASE_URL || "").trim())) {
      return { ok: false, error: "neon_not_configured", skipped: "neon" };
    }
  } else if (!isSupabaseConfigured()) {
    return { ok: false, error: "supabase_not_configured", skipped: "supabase" };
  }

  const binding = getEditionEventBinding(submission.slug);
  if (!binding) {
    return {
      ok: false,
      error: "event_not_linked",
      skipped: "missing_event_id",
    };
  }

  const attending = submission.attending === true;
  const partySize = attending ? submission.guests : 0;
  const emailNormalized = normalizeRsvpEmail(submission.email);
  const phoneNormalized = normalizeRsvpPhone(submission.phone);

  if (provider === "neon") {
    try {
      const pool = getNeonPool();
      const { rows: existingGuests } = await pool.query(
        `SELECT name_normalized, email, phone, guest_notes
         FROM guests
         WHERE event_id = $1
           AND guest_source = 'edition_rsvp'
           AND archived_at IS NULL
           AND deleted_at IS NULL
           AND is_incorrect = false`,
        [binding.eventId]
      );

      const candidates = (existingGuests ?? []) as Array<
        ExistingEditionGuestIdentity & { guest_notes?: string | null }
      >;
      const identityKey = resolveExistingRsvpIdentityKey(
        candidates,
        submission
      );

      let finalMessageForBride = submission.messageForBride?.trim() ?? "";
      if (binding.slug === NATANIEL_ATALIA_SLUG) {
        const matchedRow = candidates.find(
          (c) => c.name_normalized === identityKey
        );
        const existingMoment = extractNatanielAtaliaMomentFromNotes(
          matchedRow?.guest_notes
        );
        const existingPersonal = extractNatanielAtaliaPersonalMessageFromNotes(
          matchedRow?.guest_notes
        );
        const incomingMoment =
          extractNatanielAtaliaMomentFromNotes(finalMessageForBride);
        const incomingPersonal =
          stripExistingMomentMarkers(finalMessageForBride);

        if (incomingMoment && !incomingPersonal && existingPersonal) {
          const rebuiltWithOldPersonal = buildNatanielAtaliaTwoMomentNote({
            attending,
            requestedMoment: incomingMoment,
            rawMessageForBride: existingPersonal,
            allowExistingDbFallback: true,
            allowTrustedFormattedInput: true,
          });
          if (rebuiltWithOldPersonal.ok) {
            finalMessageForBride = rebuiltWithOldPersonal.messageForBride;
          }
        } else if (existingMoment && !incomingMoment) {
          const rebuilt = buildNatanielAtaliaTwoMomentNote({
            attending,
            requestedMoment: attending ? existingMoment : "declined",
            rawMessageForBride: incomingPersonal || existingPersonal,
            existingGuestNotes: matchedRow?.guest_notes,
            allowExistingDbFallback: true,
            allowTrustedFormattedInput: true,
          });
          if (rebuilt.ok) {
            finalMessageForBride = rebuilt.messageForBride;
          }
        }
      }

      const { rows } = await pool.query(
        `SELECT public.submit_edition_rsvp($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) AS result`,
        [
          binding.eventId,
          submission.name.trim(),
          identityKey,
          attending,
          partySize,
          binding.slug,
          emailNormalized,
          phoneNormalized,
          finalMessageForBride,
          submission.size?.trim() ?? "",
          submission.dressCodeConfirmed ?? null,
        ]
      );

      const payload = rows[0]?.result as {
        ok?: boolean;
        error?: string;
        guestId?: string;
        status?: "confirmed" | "declined";
        created?: boolean;
        partySize?: number;
        plusOnes?: number;
      } | null;

      if (!payload?.ok || !payload.guestId || !payload.status) {
        return {
          ok: false,
          error: payload?.error ?? "persist_failed",
        };
      }

      let qrToken: string | undefined = undefined;
      // Emissão segura de token: apenas para novo registo confirmado (least privilege / anti-harvesting)
      if (payload.status === "confirmed" && Boolean(payload.created)) {
        try {
          const { rows: tokenRows } = await pool.query(
            `SELECT qr_token FROM public.guests WHERE id = $1::uuid LIMIT 1`,
            [payload.guestId]
          );
          if (tokenRows[0]?.qr_token) {
            qrToken = String(tokenRows[0].qr_token).trim();
          }
        } catch (tokenErr) {
          console.error("[RSVP] Failed to fetch qr_token after creation:", tokenErr);
        }
      }

      return {
        ok: true,
        guestId: payload.guestId,
        status: payload.status,
        created: Boolean(payload.created),
        partySize: payload.partySize ?? partySize,
        plusOnes: payload.plusOnes ?? Math.max(0, partySize - 1),
        ...(qrToken ? { qrToken } : {}),
      };
    } catch (err: unknown) {
      const isPgError = typeof err === "object" && err !== null && "code" in err;
      console.error("[RSVP] Neon persist failed", {
        code: isPgError ? String((err as { code: unknown }).code) : "unknown",
      });
      return { ok: false, error: "neon_error" };
    }
  }

  const supabase = createAdminClient();
  const { data: existingGuests, error: lookupError } = await supabase
    .from("guests")
    .select("name_normalized,email,phone")
    .eq("event_id", binding.eventId)
    .eq("guest_source", "edition_rsvp")
    .is("archived_at", null)
    .is("deleted_at", null)
    .eq("is_incorrect", false);

  if (lookupError) {
    console.error("[RSVP] Identity lookup failed:", lookupError.message);
    return { ok: false, error: lookupError.message };
  }

  const identityKey = resolveExistingRsvpIdentityKey(
    (existingGuests ?? []) as ExistingEditionGuestIdentity[],
    submission
  );

  const { data, error } = await supabase.rpc("submit_edition_rsvp", {
    p_event_id: binding.eventId,
    p_name: submission.name.trim(),
    p_name_normalized: identityKey,
    p_attending: attending,
    p_party_size: partySize,
    p_edition_slug: binding.slug,
    p_email: emailNormalized,
    p_phone: phoneNormalized,
    p_message_for_bride: submission.messageForBride?.trim() ?? "",
    p_size: submission.size?.trim() ?? "",
    p_dress_code_confirmed: submission.dressCodeConfirmed ?? null,
  });

  if (error) {
    console.error("[RSVP] Supabase persist failed:", error.message);
    return { ok: false, error: error.message };
  }

  const payload = data as {
    ok?: boolean;
    error?: string;
    guestId?: string;
    status?: "confirmed" | "declined";
    created?: boolean;
    partySize?: number;
    plusOnes?: number;
  } | null;

  if (!payload?.ok || !payload.guestId || !payload.status) {
    return {
      ok: false,
      error: payload?.error ?? "persist_failed",
    };
  }

  let qrToken: string | undefined = undefined;
  if (payload.status === "confirmed" && Boolean(payload.created)) {
    try {
      const { data: guestRow } = await supabase
        .from("guests")
        .select("qr_token")
        .eq("id", payload.guestId)
        .single();
      if (guestRow?.qr_token) {
        qrToken = String(guestRow.qr_token).trim();
      }
    } catch (tokenErr) {
      console.error("[RSVP] Failed to fetch qr_token from Supabase:", tokenErr);
    }
  }

  return {
    ok: true,
    guestId: payload.guestId,
    status: payload.status,
    created: Boolean(payload.created),
    partySize: payload.partySize ?? partySize,
    plusOnes: payload.plusOnes ?? Math.max(0, partySize - 1),
    ...(qrToken ? { qrToken } : {}),
  };
}
