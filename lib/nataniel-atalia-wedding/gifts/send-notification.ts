import {
  buildBrandEmailHtml,
  buildEmailDetailCard,
} from "@lib/email/brand-shell";
import { escapeHtml, sanitizeEmailText } from "@lib/email/escape-html";
import { HAXR_AUTH } from "@lib/brand/authorship";
import { areRsvpNotificationsEnabled } from "@lib/control-plane/rsvp-backend";
import { PRIMARY_INBOX, haxrMailboxes } from "@lib/email/addresses";
import { sendHaxrEmail } from "@lib/email/resend";
import { INVITATIONS } from "@data/invitations";
import {
  NATANIEL_ATALIA_CANONICAL_URL,
  NATANIEL_ATALIA_SLUG,
} from "@lib/nataniel-atalia-wedding/event-details";
import { isNatanielAtaliaDraftLocked } from "@lib/nataniel-atalia-wedding/gifts/inventory";
import { getEditionEventBinding } from "@lib/rsvp/events";

const ADMIN_BASE = "https://www.haxrsignature.com/admin/events";

export function buildNatanielAtaliaGiftReserveTeamEmail(input: {
  reservedBy: string;
  giftName: string;
  quantity?: number;
  message?: string;
  slug?: string;
}): { subject: string; html: string } {
  const slug = input.slug || NATANIEL_ATALIA_SLUG;
  const inv = INVITATIONS[NATANIEL_ATALIA_SLUG];
  const eventName =
    inv?.admin?.adminEventName || "Edition · Casamento · Atália & Nataniel";
  const binding = getEditionEventBinding(slug);
  const adminUrl = binding?.eventId
    ? `${ADMIN_BASE}/${binding.eventId}`
    : ADMIN_BASE;

  const timestamp = new Date().toLocaleString("pt-MZ", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Africa/Maputo",
  });

  const safeReserver = sanitizeEmailText(input.reservedBy.trim());
  const safeGift = sanitizeEmailText(input.giftName.trim());
  const subject = `${HAXR_AUTH.brand} · Presente reservado · ${safeReserver} · Atália & Nataniel`;

  const rows = [
    { label: "Casamento", value: "Atália & Nataniel" },
    { label: "Presente", value: input.giftName.trim() },
    { label: "Oferecido por", value: input.reservedBy.trim() },
    { label: "Quantidade", value: String(input.quantity ?? 1) },
    ...(input.message?.trim()
      ? [{ label: "Mensagem", value: input.message.trim() }]
      : []),
    { label: "Registado em", value: timestamp },
  ];

  const html = buildBrandEmailHtml({
    title: "Novo presente selecionado",
    subtitle: eventName,
    editionTag: "Edition · Atália & Nataniel",
    preheader: `${safeReserver} selecionou: ${safeGift}`,
    body: `<p style="margin:0;color:#8a8478;font-size:15px;line-height:1.7;"><strong style="color:#f5f0e8;font-weight:400;">${escapeHtml(input.reservedBy.trim())}</strong> selecionou um presente oficial da lista de Atália &amp; Nataniel.</p>
${buildEmailDetailCard(rows)}`,
    cta: { label: "Ver no admin", href: adminUrl },
    secondaryCta: { label: "Ver convite", href: NATANIEL_ATALIA_CANONICAL_URL },
    footerNote: `Notificação automática · ${HAXR_AUTH.product}`,
    signature: true,
  });

  return { subject, html };
}

export async function sendNatanielAtaliaGiftNotificationEmail(
  input: {
    reservedBy: string;
    giftName: string;
    quantity?: number;
    message?: string;
    slug?: string;
  },
  options?: {
    testRecipientOverride?: string;
    bypassRuntimeGuardsForMockTest?: boolean;
    transport?: typeof sendHaxrEmail;
  }
): Promise<{ sent: boolean; reason?: string }> {
  const isTest = process.env.NODE_ENV === "test";
  if (!options?.bypassRuntimeGuardsForMockTest) {
    if (isTest) {
      return { sent: false, reason: "suppressed_in_test_runtime" };
    }
    if (isNatanielAtaliaDraftLocked()) {
      return { sent: false, reason: "suppressed_while_draft" };
    }
    if (
      process.env.NATANIEL_ATALIA_GIFT_NOTIFY_ENABLED?.trim().toLowerCase() !==
      "true"
    ) {
      return { sent: false, reason: "gift_notifications_disabled" };
    }
    if (!areRsvpNotificationsEnabled()) {
      return { sent: false, reason: "notifications_disabled" };
    }
  }

  const { subject, html } = buildNatanielAtaliaGiftReserveTeamEmail(input);
  const recipient = options?.testRecipientOverride?.trim() || haxrMailboxes.rsvp;
  const transport = options?.transport ?? sendHaxrEmail;

  const result = await transport({
    channel: "rsvp",
    to: recipient,
    cc: [],
    replyTo: PRIMARY_INBOX,
    subject,
    html,
  });

  if (!result.ok) {
    return { sent: false, reason: result.error || "send_failed" };
  }
  return { sent: true };
}
