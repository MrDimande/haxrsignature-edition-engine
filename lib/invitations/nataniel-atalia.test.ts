import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { Pool } from "pg";

import {
  getInvitation,
  getActiveInvitations,
  INVITATIONS,
} from "../../data/invitations";
import {
  ACTIVE_INVITATION_ALLOWLIST,
  isValidInvitationSlug,
  resolveActiveInvitationSlug,
  resolveSlug,
} from "../engine";
import { resolveInvitationContext } from "../context-resolver";
import { getRegistryTheme } from "../../theme/registry";
import {
  validateLocalRsvpPayload,
  validateResolvedLocalRsvpPayload,
} from "../rsvp/validate-local";
import { buildKulayaRsvpTeamEmail } from "../email/templates/kulaya-rsvp";
import {
  NATANIEL_ATALIA_MOMENT_OPTIONS,
  NATANIEL_ATALIA_PERSONAL_NOTE_MAX_CHARS,
  buildNatanielAtaliaTwoMomentNote,
  countCodePoints,
  extractNatanielAtaliaMomentFromNotes,
  extractNatanielAtaliaPersonalMessageFromNotes,
} from "../nataniel-atalia-wedding/rsvp-moments";
import {
  NATANIEL_ATALIA_ADMIN_ENV_VAR,
  NATANIEL_ATALIA_CANONICAL_URL,
  NATANIEL_ATALIA_COLORS,
  NATANIEL_ATALIA_CONTRIBUTION_CHANNELS,
  NATANIEL_ATALIA_COUNTDOWN_TARGET_ISO,
  NATANIEL_ATALIA_COUPLE,
  NATANIEL_ATALIA_MEDIA,
  NATANIEL_ATALIA_MOMENTS,
  NATANIEL_ATALIA_REGISTRY_KEY,
  NATANIEL_ATALIA_SLUG,
  NATANIEL_ATALIA_STORAGE_KEYS,
  NATANIEL_ATALIA_XIGUIANE_ISO,
  buildMomentGoogleCalendarUrl,
  buildMomentIcsContent,
} from "../nataniel-atalia-wedding/event-details";
import {
  NATANIEL_ATALIA_GIFT_CATALOG,
  NATANIEL_ATALIA_GIFT_CATEGORIES,
  getNatanielAtaliaInitialPublicGifts,
} from "../../data/gifts/nataniel-atalia";
import {
  __clearNatanielAtaliaReservationsForTests,
  getNatanielAtaliaPublicGifts,
  isNatanielAtaliaDraftLocked,
  isNatanielAtaliaGiftFileStoreAllowed,
  isNatanielAtaliaGiftReservationsOpen,
  isNatanielAtaliaProductionRuntime,
  isValidUuid,
  reserveNatanielAtaliaGift,
  resolveNatanielAtaliaEventId,
} from "../nataniel-atalia-wedding/gifts/inventory";
import {
  buildNatanielAtaliaGiftReserveTeamEmail,
  sendNatanielAtaliaGiftNotificationEmail,
} from "../nataniel-atalia-wedding/gifts/send-notification";
import { GET as getGiftsRoute } from "../../app/api/gifts/route";
import { POST as reserveGiftsRoute } from "../../app/api/gifts/reserve/route";

const TEST_ROOT = process.cwd();

describe("Atália & Nataniel — Registry, Isolation, Draft Security & Fidelity", () => {
  const tempStores: string[] = [];

  afterEach(async () => {
    delete process.env.NATANIEL_ATALIA_GIFTS_STORE_PATH;
    delete process.env.GIFT_REGISTRY_FORCE_FILE;
    delete process.env.NATANIEL_ATALIA_GIFT_RESERVATIONS_ENABLED;
    delete process.env.NATANIEL_ATALIA_GIFT_NOTIFY_ENABLED;
    for (const dir of tempStores) {
      await fsp.rm(dir, { recursive: true, force: true }).catch(() => {});
    }
    tempStores.length = 0;
  });

  it("registers atalianatanielswedding exclusively in active launch state, rejects old slug, and preserves other routes", () => {
    const inv = getInvitation(NATANIEL_ATALIA_SLUG);
    assert.ok(inv, "Expected atalianatanielswedding invitation entry");
    assert.equal(inv.slug, "atalianatanielswedding");
    assert.equal(inv.status, "active");
    assert.equal(inv.theme, "nataniel-atalia-midnight-rose");
    assert.equal(inv.metadata.date, "2026-12-05");
    assert.equal(inv.metadata.time, "11h00");
    assert.equal(inv.metadata.ogImage, "/images/nataniel-atalia/og-image.jpg");
    assert.equal(inv.admin?.envVar, NATANIEL_ATALIA_ADMIN_ENV_VAR);
    assert.equal(
      inv.admin?.clientName,
      "Atália Mabessa & Nataniel Cossa"
    );
    assert.equal(
      inv.admin?.adminEventName,
      "Edition · Casamento · Atália & Nataniel"
    );
    assert.equal(
      inv.admin?.expectedRegistryKey,
      "nataniel-atalia-midnight-rose"
    );

    assert.equal(isValidInvitationSlug(NATANIEL_ATALIA_SLUG), true);
    assert.equal(
      resolveActiveInvitationSlug(NATANIEL_ATALIA_SLUG),
      "atalianatanielswedding"
    );
    assert.equal(
      ACTIVE_INVITATION_ALLOWLIST.includes(NATANIEL_ATALIA_SLUG),
      true
    );
    assert.equal(
      getActiveInvitations().some((i) => i.slug === NATANIEL_ATALIA_SLUG),
      true
    );
    assert.equal(resolveSlug("atalianatanielswedding"), "atalianatanielswedding");
    assert.equal(
      NATANIEL_ATALIA_CANONICAL_URL,
      "https://edition.haxrsignature.com/atalianatanielswedding"
    );

    // Deprecated slug must NOT resolve or remain as a second invite/alias
    assert.equal(getInvitation("nataniel-atalia"), null);
    assert.equal(resolveSlug("nataniel-atalia"), null);
    assert.equal(resolveInvitationContext("nataniel-atalia"), null);

    // Must never reuse Alexandrina & Kenneth env var or slug
    const ak = INVITATIONS.alexandrinaekennethwedding;
    assert.ok(ak);
    assert.notEqual(inv.admin?.envVar, ak.admin?.envVar);
    assert.notEqual(inv.theme, ak.theme);
  });

  it("registers isolated Midnight Blue & Dusty Rose theme in ThemeRegistry", () => {
    const theme = getRegistryTheme("nataniel-atalia-midnight-rose");
    assert.ok(theme);
    assert.equal(theme.identity, "nataniel-atalia-midnight-rose");
    assert.equal(theme.renderProfile, "nataniel-atalia-wedding");
    assert.equal(theme.colors.primary, "#142C43");
    assert.equal(theme.colors.secondary, "#D5A3AE");
    assert.equal(theme.colors.accent, "#B89B70");
    assert.equal(theme.colors.background, "#F7F2EA");
    assert.equal(theme.assets.monogram, "/images/nataniel-atalia/monograma.png");
    assert.equal(NATANIEL_ATALIA_COLORS.text, "#29343D");
  });

  it("isolates context resolver, storage keys, validates active multi-ceremony RSVP, and keeps unrelated drafts locked", () => {
    const ctx = resolveInvitationContext("atalianatanielswedding");
    assert.ok(ctx);
    assert.equal(ctx.slug, "atalianatanielswedding");
    assert.equal(ctx.giftsRegistryKey, NATANIEL_ATALIA_REGISTRY_KEY);

    assert.equal(
      NATANIEL_ATALIA_STORAGE_KEYS.photosRecord,
      "natanielAtaliaPhotosRecord"
    );

    // Unselected moment still fails cleanly even in active state
    const missingMomentGate = validateLocalRsvpPayload({
      slug: "atalianatanielswedding",
      name: "Convidado Teste",
      attending: true,
      guests: 2,
      phone: "+258 84 123 4567",
      honeypot: "",
    });
    assert.equal(missingMomentGate.ok, false);

    // Valid active multi-ceremony payload passes
    const validActiveRsvp = validateLocalRsvpPayload({
      slug: "atalianatanielswedding",
      name: "Convidado Teste",
      attending: true,
      guests: 2,
      phone: "+258 84 123 4567",
      ceremonyMoment: "ambos",
      honeypot: "",
    });
    assert.equal(validActiveRsvp.ok, true);

    // Other drafts stay fail-closed
    const draftOther = validateLocalRsvpPayload({
      slug: "lobolo-jessica-samuel",
      name: "Convidado Teste",
      attending: true,
      guests: 1,
      phone: "+258 84 123 4567",
      honeypot: "",
    });
    assert.equal(draftOther.ok, false);
  });

  it("preserves exact couple data (bride first), parents order, monogram A & N, dates (2026), two moments, coordinates and calendars", () => {
    assert.equal(NATANIEL_ATALIA_COUPLE.editorialName, "Atália & Nataniel");
    assert.equal(
      NATANIEL_ATALIA_COUPLE.fullNames,
      "Atália Mabessa & Nataniel Cossa"
    );
    assert.equal(NATANIEL_ATALIA_COUPLE.monogram.letters, "A & N");
    assert.equal(
      NATANIEL_ATALIA_COUPLE.monogram.alt,
      "Monograma Oficial A & N de Atália & Nataniel"
    );
    assert.equal(NATANIEL_ATALIA_COUPLE.groom.fullName, "Nataniel Cossa");
    assert.equal(
      NATANIEL_ATALIA_COUPLE.groom.parents,
      "Salvador Semende Cossa e Flora Andela"
    );
    assert.equal(NATANIEL_ATALIA_COUPLE.bride.fullName, "Atália Mabessa");
    assert.equal(
      NATANIEL_ATALIA_COUPLE.bride.parents,
      "Daniel Mabessa e Margarida José Macamo"
    );

    // Enforces bride-before-groom rendering order in UI components
    const coupleSource = fs.readFileSync(
      path.join(
        TEST_ROOT,
        "engines/true-theme/profiles/nataniel-atalia-wedding/NatanielAtaliaCouple.tsx"
      ),
      "utf8"
    );
    const brideCardIdx = coupleSource.indexOf("couple-card--bride");
    const groomCardIdx = coupleSource.indexOf("couple-card--groom");
    assert.ok(brideCardIdx > -1 && groomCardIdx > -1);
    assert.ok(
      brideCardIdx < groomCardIdx,
      "Bride & bride's parents card must appear before groom card"
    );
    assert.equal(
      NATANIEL_ATALIA_COUPLE.ceremonialMessage,
      "Em nome do amor que nos une e sob a bênção de Deus, temos o prazer de convidá-lo para a celebração do nosso casamento."
    );
    assert.equal(NATANIEL_ATALIA_COUPLE.maxGuestsPerInvite, 2);

    assert.equal(
      NATANIEL_ATALIA_COUNTDOWN_TARGET_ISO,
      "2026-12-05T11:00:00+02:00"
    );
    assert.equal(NATANIEL_ATALIA_XIGUIANE_ISO, "2026-12-06T11:00:00+02:00");

    assert.equal(NATANIEL_ATALIA_MOMENTS.length, 2);
    const [casamento, xiguiane] = NATANIEL_ATALIA_MOMENTS;

    assert.equal(casamento.title, "Casamento");
    assert.equal(casamento.dateLabel, "Sábado, 05 de Dezembro de 2026");
    assert.equal(casamento.time, "11h00");
    assert.deepEqual(casamento.coordinates, {
      lat: -25.038901,
      lng: 33.706685,
    });
    assert.equal(
      casamento.mapsUrl,
      "https://www.google.com/maps/search/?api=1&query=-25.038901,33.706685"
    );

    assert.equal(xiguiane.title, "Xiguiane");
    assert.equal(xiguiane.dateLabel, "Domingo, 06 de Dezembro de 2026");
    assert.equal(xiguiane.time, "11h00");
    assert.equal(xiguiane.locationLabel, "Bairro do Fomento Sial · Maputo");
    assert.deepEqual(xiguiane.coordinates, {
      lat: -25.931031,
      lng: 32.484805,
    });
    assert.equal(
      xiguiane.mapsUrl,
      "https://www.google.com/maps/search/?api=1&query=-25.931031,32.484805"
    );

    const gcal = buildMomentGoogleCalendarUrl(casamento);
    assert.ok(gcal.includes("20261205T090000Z"));
    assert.ok(gcal.includes("At%C3%A1lia%20Mabessa"));
    const icsCasamento = buildMomentIcsContent(casamento);
    const icsXiguiane = buildMomentIcsContent(xiguiane);
    assert.equal(
      casamento.icsFilename,
      "Casamento-Atalia-e-Nataniel-05-12-2026.ics"
    );
    assert.equal(
      xiguiane.icsFilename,
      "Xiguiane-Atalia-e-Nataniel-06-12-2026.ics"
    );
    assert.ok(icsCasamento.includes("DTSTART:20261205T090000Z"));
    assert.ok(icsCasamento.includes("Atália & Nataniel"));
    assert.ok(icsXiguiane.includes("DTSTART:20261206T090000Z"));
    assert.ok(icsXiguiane.includes("Atália & Nataniel"));
    // No invented closing hour (DTEND)
    assert.equal(icsCasamento.includes("DTEND:"), false);
    assert.equal(icsXiguiane.includes("DTEND:"), false);
  });

  it("configures exact 5 gifts without prices/reservations and both official monetary channels", () => {
    assert.equal(NATANIEL_ATALIA_GIFT_CATALOG.length, 5);
    assert.deepEqual(
      NATANIEL_ATALIA_GIFT_CATALOG.map((g) => g.name),
      [
        "Guarda-fatos",
        "Máquina de lavar roupa",
        "Exaustor para cozinha",
        "Sofá",
        "Mesa de jantar",
      ]
    );
    assert.equal(
      NATANIEL_ATALIA_GIFT_CATEGORIES.some((c) => c.id === "todas"),
      true
    );

    const initial = getNatanielAtaliaInitialPublicGifts();
    assert.equal(initial.length, 5);
    assert.ok(initial.every((g) => g.selectedQuantity === 0));
    assert.ok(initial.every((g) => g.availableQuantity === 1));
    assert.ok(initial.every((g) => g.id.startsWith("na-")));

    assert.equal(NATANIEL_ATALIA_CONTRIBUTION_CHANNELS.length, 2);
    const emola = NATANIEL_ATALIA_CONTRIBUTION_CHANNELS.find(
      (c) => c.id === "emola"
    );
    const bim = NATANIEL_ATALIA_CONTRIBUTION_CHANNELS.find(
      (c) => c.id === "bim"
    );
    assert.equal(emola?.accountNumber, "87 413 5951");
    assert.equal(emola?.holderName, "Atália Daniel Mabessa");
    assert.equal(bim?.providerLabel, "Banco BIM");
    assert.equal(bim?.accountNumber, "0001 000 000 251 452 422 57");
    assert.equal(bim?.holderName, undefined);
  });

  it("serves read-only gifts via GET /api/gifts and blocks mutations fail-closed on POST /api/gifts/reserve until NATANIEL_ATALIA_GIFT_RESERVATIONS_ENABLED=true", async () => {
    assert.equal(isNatanielAtaliaDraftLocked(), false);
    assert.equal(isNatanielAtaliaGiftReservationsOpen(), false);

    const getRes = await getGiftsRoute(
      new Request(
        "http://localhost:3099/api/gifts?slug=atalianatanielswedding"
      )
    );
    assert.equal(getRes.status, 200);
    const getBody = await getRes.json();
    assert.equal(getBody.success, true);
    assert.equal(getBody.registry?.reservationsEnabled, false);
    assert.equal(getBody.gifts?.length, 5);

    const oldSlugRes = await getGiftsRoute(
      new Request("http://localhost:3099/api/gifts?slug=nataniel-atalia")
    );
    if (oldSlugRes.ok) {
      const oldBody = await oldSlugRes.json();
      assert.notEqual(
        oldBody?.registry?.registryKey,
        NATANIEL_ATALIA_REGISTRY_KEY
      );
    }

    const postRes = await reserveGiftsRoute(
      new Request("http://localhost:3099/api/gifts/reserve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: "atalianatanielswedding",
          itemId: "na-sofa",
          guestName: "Teste Bloqueado",
          quantity: 1,
        }),
      })
    );
    assert.equal(postRes.status, 403);
    const postBody = await postRes.json();
    assert.equal(postBody.success, false);
    assert.equal(postBody.code, "GIFT_REGISTRY_CLOSED");

    const directBlocked = await reserveNatanielAtaliaGift({
      itemId: "na-sofa",
      guestName: "Teste Directo",
      quantity: 1,
      slug: "atalianatanielswedding",
    });
    assert.equal(directBlocked.success, false);
    if (!directBlocked.success) {
      assert.equal(directBlocked.code, "GIFT_REGISTRY_CLOSED");
    }
  });

  it("handles exclusive, idempotent, and concurrent reservations deterministically in isolated test store", async () => {
    const tmpDir = await fsp.mkdtemp(path.join(os.tmpdir(), "na-gifts-"));
    tempStores.push(tmpDir);
    process.env.NATANIEL_ATALIA_GIFTS_STORE_PATH = path.join(
      tmpDir,
      "reservations.json"
    );
    await __clearNatanielAtaliaReservationsForTests();

    const first = await reserveNatanielAtaliaGift({
      itemId: "na-guarda-fatos",
      guestName: "Convidado Um",
      quantity: 1,
      slug: "atalianatanielswedding",
      allowDraftTestOverride: true,
    });
    assert.equal(first.success, true);
    if (first.success) {
      assert.equal(first.alreadyReserved, false);
    }

    // Same guest repeated -> idempotent
    const repeatSameGuest = await reserveNatanielAtaliaGift({
      itemId: "na-guarda-fatos",
      guestName: "Convidado Um",
      quantity: 1,
      slug: "atalianatanielswedding",
      allowDraftTestOverride: true,
    });
    assert.equal(repeatSameGuest.success, true);
    if (repeatSameGuest.success) {
      assert.equal(repeatSameGuest.alreadyReserved, true);
    }

    // Concurrent race from two different guests on single-quantity Sofá
    const [r1, r2] = await Promise.all([
      reserveNatanielAtaliaGift({
        itemId: "na-sofa",
        guestName: "Convidado A",
        quantity: 1,
        slug: "atalianatanielswedding",
        allowDraftTestOverride: true,
      }),
      reserveNatanielAtaliaGift({
        itemId: "na-sofa",
        guestName: "Convidado B",
        quantity: 1,
        slug: "atalianatanielswedding",
        allowDraftTestOverride: true,
      }),
    ]);

    const wins = [r1, r2].filter((r) => r.success);
    const losses = [r1, r2].filter((r) => !r.success);
    assert.equal(wins.length, 1);
    assert.equal(losses.length, 1);
    if (!losses[0].success) {
      assert.equal(losses[0].code, "GIFT_SOLD_OUT");
    }

    const updated = await getNatanielAtaliaPublicGifts();
    const sofa = updated.find((g) => g.id === "na-sofa");
    assert.equal(sofa?.availableQuantity, 0);
    assert.equal(sofa?.status, "sold_out");
  });

  it("blocks file store in production and Vercel preview even when NATANIEL_ATALIA_GIFTS_STORE_PATH and GIFT_REGISTRY_FORCE_FILE=1 are set", async () => {
    const tmpDir = await fsp.mkdtemp(path.join(os.tmpdir(), "na-sec-"));
    tempStores.push(tmpDir);
    const fakeStore = path.join(tmpDir, "forbidden.json");
    await fsp.writeFile(
      fakeStore,
      JSON.stringify([
        {
          id: "fake",
          itemId: "na-sofa",
          itemName: "Sofá",
          quantity: 1,
          guestName: "Injected",
          slug: "atalianatanielswedding",
          registryKey: NATANIEL_ATALIA_REGISTRY_KEY,
          createdAt: "2026-01-01T00:00:00Z",
        },
      ])
    );

    const prevNodeEnv = process.env.NODE_ENV;
    const prevVercelEnv = process.env.VERCEL_ENV;
    const prevVercel = process.env.VERCEL;
    try {
      process.env.NATANIEL_ATALIA_GIFTS_STORE_PATH = fakeStore;
      process.env.GIFT_REGISTRY_FORCE_FILE = "1";

      // Production
      (process.env as Record<string, string | undefined>).NODE_ENV = "production";
      delete process.env.VERCEL_ENV;
      delete process.env.VERCEL;
      assert.equal(isNatanielAtaliaProductionRuntime(), true);
      assert.equal(isNatanielAtaliaGiftFileStoreAllowed(), false);

      // Even if a file path is configured, getNatanielAtaliaPublicGifts fails closed without Neon and never reads the file store
      await assert.rejects(
        () => getNatanielAtaliaPublicGifts(),
        /Fail-closed: Neon database unconfigured in production\/preview runtime/
      );

      // allowDraftTestOverride must also fail closed in production
      const draftBypassBlocked = await reserveNatanielAtaliaGift({
        itemId: "na-sofa",
        guestName: "Tentativa Prod",
        quantity: 1,
        slug: "atalianatanielswedding",
        allowDraftTestOverride: true,
      });
      assert.equal(draftBypassBlocked.success, false);
      if (!draftBypassBlocked.success) {
        assert.equal(draftBypassBlocked.code, "GIFT_REGISTRY_CLOSED");
      }

      // Even if reservation flag is explicitly enabled, file store remains blocked without Neon
      process.env.NATANIEL_ATALIA_GIFT_RESERVATIONS_ENABLED = "true";
      const fileBlockedEvenIfOpen = await reserveNatanielAtaliaGift({
        itemId: "na-sofa",
        guestName: "Tentativa File Prod",
        quantity: 1,
        slug: "atalianatanielswedding",
        allowDraftTestOverride: true,
      });
      assert.equal(fileBlockedEvenIfOpen.success, false);
      delete process.env.NATANIEL_ATALIA_GIFT_RESERVATIONS_ENABLED;

      // Vercel Preview
      (process.env as Record<string, string | undefined>).NODE_ENV = "development";
      process.env.VERCEL_ENV = "preview";
      assert.equal(isNatanielAtaliaProductionRuntime(), true);
      assert.equal(isNatanielAtaliaGiftFileStoreAllowed(), false);

      // VERCEL=1
      delete process.env.VERCEL_ENV;
      process.env.VERCEL = "1";
      assert.equal(isNatanielAtaliaProductionRuntime(), true);
      assert.equal(isNatanielAtaliaGiftFileStoreAllowed(), false);
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;
      if (prevVercelEnv !== undefined) process.env.VERCEL_ENV = prevVercelEnv;
      else delete process.env.VERCEL_ENV;
      if (prevVercel !== undefined) process.env.VERCEL = prevVercel;
      else delete process.env.VERCEL;
    }
  });

  it("rejects invalid UUIDs, cross-event UUIDs, invalid slugs, nonexistent items, and invalid quantities", async () => {
    assert.equal(isValidUuid("b99e7136-987d-487a-a1c7-62988239e504"), true);
    assert.equal(isValidUuid("not-a-valid-uuid"), false);

    const invalidUuidEnv = resolveNatanielAtaliaEventId(undefined, {
      EDITION_EVENT_NATANIEL_ATALIA_ID: "bad-uuid",
    });
    assert.equal(invalidUuidEnv.ok, false);
    if (!invalidUuidEnv.ok) {
      assert.equal(invalidUuidEnv.code, "INVALID_EVENT_UUID");
    }

    const crossEnv = resolveNatanielAtaliaEventId(undefined, {
      EDITION_EVENT_NATANIEL_ATALIA_ID: "b99e7136-987d-487a-a1c7-62988239e504",
      EDITION_EVENT_ALEXANDRINA_KENNETH_ID: "b99e7136-987d-487a-a1c7-62988239e504",
    });
    assert.equal(crossEnv.ok, false);
    if (!crossEnv.ok) {
      assert.equal(crossEnv.code, "CROSS_EVENT_OPERATION");
    }

    const wrongSlug = await reserveNatanielAtaliaGift({
      itemId: "na-sofa",
      guestName: "Convidado",
      quantity: 1,
      slug: "alexandrinaekennethwedding",
      allowDraftTestOverride: true,
    });
    assert.equal(wrongSlug.success, false);
    if (!wrongSlug.success) assert.equal(wrongSlug.code, "INVALID_SLUG");

    const badEventArg = await reserveNatanielAtaliaGift({
      itemId: "na-sofa",
      guestName: "Convidado",
      quantity: 1,
      slug: "atalianatanielswedding",
      eventId: "invalid-uuid-123",
      allowDraftTestOverride: true,
    });
    assert.equal(badEventArg.success, false);
    if (!badEventArg.success) assert.equal(badEventArg.code, "INVALID_EVENT_UUID");

    const tmpDir = await fsp.mkdtemp(path.join(os.tmpdir(), "na-valid-"));
    tempStores.push(tmpDir);
    process.env.NATANIEL_ATALIA_GIFTS_STORE_PATH = path.join(tmpDir, "r.json");

    const missingItem = await reserveNatanielAtaliaGift({
      itemId: "batedeira",
      guestName: "Convidado",
      quantity: 1,
      slug: "atalianatanielswedding",
      allowDraftTestOverride: true,
    });
    assert.equal(missingItem.success, false);
    if (!missingItem.success) assert.equal(missingItem.code, "GIFT_NOT_FOUND");
  });

  it("executes transactional ACID DB path against edition_gift_reservations + reserve_edition_gift with advisory lock, idempotency, concurrency, and rollback", async () => {
    const dbRows: Array<{
      id: string;
      registry_key: string;
      gift_id: string;
      gift_name: string;
      reserved_by: string;
      created_at: string;
    }> = [];
    const seenQueries: string[] = [];
    let lockChain: Promise<void> = Promise.resolve();
    let rollbackCount = 0;

    const queryReservations = (sql: string, params: unknown[] = []) => {
      seenQueries.push(sql.replace(/\s+/g, " ").trim());
      if (sql.includes("FROM public.edition_gift_reservations")) {
        const [regKey, itemId] = params as [string, string | undefined];
        const filtered = dbRows.filter(
          (r) =>
            r.registry_key === regKey &&
            (!itemId || r.gift_id === itemId || r.gift_id.startsWith(`${itemId}#`))
        );
        return { rows: filtered };
      }
      throw new Error(`Unexpected direct SQL: ${sql}`);
    };

    const fakePool = {
      query: async (sql: string, params: unknown[] = []) =>
        queryReservations(sql, params),
      connect: async () => {
        let pendingRow: (typeof dbRows)[number] | null = null;
        let releaseLock: (() => void) | null = null;
        return {
          query: async (sql: string, params: unknown[] = []) => {
            if (sql.includes("FROM public.edition_gift_reservations")) {
              return queryReservations(sql, params);
            }
            seenQueries.push(sql.replace(/\s+/g, " ").trim());
            if (sql === "BEGIN") return { rows: [] };
            if (sql.includes("pg_advisory_xact_lock")) {
              const prev = lockChain;
              let rel!: () => void;
              lockChain = new Promise<void>((resolve) => {
                rel = resolve;
              });
              await prev;
              releaseLock = rel;
              return { rows: [{ pg_advisory_xact_lock: "" }] };
            }
            if (sql.includes("public.reserve_edition_gift")) {
              const [regKey, giftId, reservedBy, giftName] = params as string[];
              const conflict = dbRows.find(
                (r) => r.registry_key === regKey && r.gift_id === giftId
              );
              if (conflict) {
                return { rows: [{ result: { ok: false, error: "already_reserved" } }] };
              }
              pendingRow = {
                id: `uuid-${dbRows.length + 1}`,
                registry_key: regKey,
                gift_id: giftId,
                gift_name: giftName,
                reserved_by: reservedBy,
                created_at: new Date().toISOString(),
              };
              return { rows: [{ result: { ok: true } }] };
            }
            if (sql === "COMMIT") {
              if (pendingRow) {
                dbRows.push(pendingRow);
                pendingRow = null;
              }
              releaseLock?.();
              releaseLock = null;
              return { rows: [] };
            }
            if (sql === "ROLLBACK") {
              pendingRow = null;
              rollbackCount++;
              releaseLock?.();
              releaseLock = null;
              return { rows: [] };
            }
            throw new Error(`Unexpected SQL: ${sql}`);
          },
          release: () => {
            releaseLock?.();
            releaseLock = null;
          },
        };
      },
    } as unknown as Pool;

    const r1 = await reserveNatanielAtaliaGift({
      itemId: "na-mesa-jantar",
      guestName: "Convidada Ana",
      quantity: 1,
      slug: "atalianatanielswedding",
      allowDraftTestOverride: true,
      dbOptions: { poolOverride: fakePool },
    });
    assert.equal(r1.success, true);
    if (r1.success) assert.equal(r1.alreadyReserved, false);

    // Must never reference non-existent public.gift_reservations
    assert.equal(
      seenQueries.some((q) => q.includes("public.gift_reservations")),
      false
    );
    assert.ok(seenQueries.some((q) => q.includes("pg_advisory_xact_lock")));
    assert.ok(seenQueries.some((q) => q.includes("public.edition_gift_reservations")));
    assert.ok(seenQueries.some((q) => q.includes("public.reserve_edition_gift")));

    // Idempotent repeat
    const rRepeat = await reserveNatanielAtaliaGift({
      itemId: "na-mesa-jantar",
      guestName: "convidada ana",
      quantity: 1,
      slug: "atalianatanielswedding",
      allowDraftTestOverride: true,
      dbOptions: { poolOverride: fakePool },
    });
    assert.equal(rRepeat.success, true);
    if (rRepeat.success) assert.equal(rRepeat.alreadyReserved, true);

    // Concurrent race on na-exaustor-cozinha
    const [raceA, raceB] = await Promise.all([
      reserveNatanielAtaliaGift({
        itemId: "na-exaustor-cozinha",
        guestName: "Convidado C",
        quantity: 1,
        slug: "atalianatanielswedding",
        allowDraftTestOverride: true,
        dbOptions: { poolOverride: fakePool },
      }),
      reserveNatanielAtaliaGift({
        itemId: "na-exaustor-cozinha",
        guestName: "Convidado D",
        quantity: 1,
        slug: "atalianatanielswedding",
        allowDraftTestOverride: true,
        dbOptions: { poolOverride: fakePool },
      }),
    ]);
    assert.equal([raceA, raceB].filter((x) => x.success).length, 1);
    assert.equal([raceA, raceB].filter((x) => !x.success).length, 1);
    assert.ok(rollbackCount >= 1);

    const dbRead = await getNatanielAtaliaPublicGifts({
      allowDraftTestOverride: true,
      dbOptions: { poolOverride: fakePool },
    });
    assert.equal(dbRead.find((g) => g.id === "na-mesa-jantar")?.status, "sold_out");
    assert.equal(dbRead.find((g) => g.id === "na-exaustor-cozinha")?.status, "sold_out");
    assert.equal(dbRead.find((g) => g.id === "na-sofa")?.status, "available");
  });

  it("prepares gated exclusive gift email notification without sending real emails in tests/draft", async () => {
    const built = buildNatanielAtaliaGiftReserveTeamEmail({
      reservedBy: "Joana Macamo",
      giftName: "Mesa de jantar",
      quantity: 1,
      message: "Felicidades aos noivos!",
    });
    assert.ok(built.subject.includes("Atália & Nataniel"));
    assert.ok(built.html.includes("Mesa de jantar"));
    assert.ok(built.html.includes("atalianatanielswedding"));

    // Suppressed automatically in active runtime when gift notifications flag is off (and in NODE_ENV=test)
    const suppressedByFlag = await sendNatanielAtaliaGiftNotificationEmail({
      reservedBy: "Joana Macamo",
      giftName: "Mesa de jantar",
    });
    assert.equal(suppressedByFlag.sent, false);
    assert.equal(
      suppressedByFlag.reason === "suppressed_in_test_runtime" ||
        suppressedByFlag.reason === "gift_notifications_disabled",
      true
    );

    const prevNodeEnv = process.env.NODE_ENV;
    try {
      (process.env as Record<string, string | undefined>).NODE_ENV = "production";
      delete process.env.NATANIEL_ATALIA_GIFT_NOTIFY_ENABLED;
      const suppressedInProd = await sendNatanielAtaliaGiftNotificationEmail({
        reservedBy: "Joana Macamo",
        giftName: "Mesa de jantar",
      });
      assert.equal(suppressedInProd.sent, false);
      assert.equal(suppressedInProd.reason, "gift_notifications_disabled");

      (process.env as Record<string, string | undefined>).NODE_ENV = "test";
      const suppressedTest = await sendNatanielAtaliaGiftNotificationEmail({
        reservedBy: "Joana Macamo",
        giftName: "Mesa de jantar",
      });
      assert.equal(suppressedTest.sent, false);
      assert.equal(suppressedTest.reason, "suppressed_in_test_runtime");
    } finally {
      if (prevNodeEnv === undefined) {
        delete (process.env as Record<string, string | undefined>).NODE_ENV;
      } else {
        (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;
      }
    }

    // Mock transport verification
    let calledTo = "";
    const mocked = await sendNatanielAtaliaGiftNotificationEmail(
      { reservedBy: "Joana Macamo", giftName: "Mesa de jantar" },
      {
        testRecipientOverride: "qa-test@example.com",
        bypassRuntimeGuardsForMockTest: true,
        transport: async (payload) => {
          calledTo = Array.isArray(payload.to) ? payload.to[0] : payload.to;
          return { ok: true, id: "mock-id" };
        },
      }
    );
    assert.equal(mocked.sent, true);
    assert.equal(calledTo, "qa-test@example.com");
  });

  it("blocks parameter tampering (quantity > totalQuantity) before idempotency match", async () => {
    const tmpDir = await fsp.mkdtemp(path.join(os.tmpdir(), "na-tamper-"));
    tempStores.push(tmpDir);
    process.env.NATANIEL_ATALIA_GIFTS_STORE_PATH = path.join(tmpDir, "r.json");

    const ok = await reserveNatanielAtaliaGift({
      itemId: "na-guarda-fatos",
      guestName: "Convidada Laura",
      quantity: 1,
      slug: "atalianatanielswedding",
      allowDraftTestOverride: true,
    });
    assert.equal(ok.success, true);

    const tampered = await reserveNatanielAtaliaGift({
      itemId: "na-guarda-fatos",
      guestName: "Convidada Laura",
      quantity: 2,
      slug: "atalianatanielswedding",
      allowDraftTestOverride: true,
    });
    assert.equal(tampered.success, false);
    if (!tampered.success) {
      assert.equal(tampered.code, "GIFT_INVALID_QUANTITY");
    }
  });

  it("validates two-moment RSVP server-side within 280 chars, enforces max 2 guests, preserves markers, and blocks draft slugs", () => {
    // Public entrypoint accepts active multi-ceremony atalianatanielswedding payload
    const publicAttempt = validateLocalRsvpPayload({
      slug: "atalianatanielswedding",
      name: "Convidado Real",
      attending: true,
      guests: 1,
      phone: "841234567",
      ceremonyMoment: "ambos",
    });
    assert.equal(publicAttempt.ok, true);

    // Other drafts still fail closed
    const draftBlocked = validateLocalRsvpPayload({
      slug: "lobolo-jessica-samuel",
      name: "Convidado Real",
      attending: true,
      guests: 1,
      phone: "841234567",
    });
    assert.equal(draftBlocked.ok, false);

    // Resolved validator enforces <= 2 guests
    const overTwo = validateResolvedLocalRsvpPayload(
      {
        name: "Convidado Excesso",
        attending: true,
        guests: 3,
        phone: "+258 84 123 4567",
        ceremonyMoment: "casamento",
      },
      NATANIEL_ATALIA_SLUG
    );
    assert.equal(overTwo.ok, false);

    // Rejects inconsistent attending vs moment choice
    const mismatch = validateResolvedLocalRsvpPayload(
      {
        name: "Convidado Contraditório",
        attending: true,
        guests: 1,
        phone: "+258 84 123 4567",
        ceremonyMoment: "declined",
      },
      NATANIEL_ATALIA_SLUG
    );
    assert.equal(mismatch.ok, false);

    // Preserves marker intact while truncating personal blessing inside 280-char limit
    const longPersonal = "X".repeat(320);
    const validAmbos = validateResolvedLocalRsvpPayload(
      {
        name: "Rosa Mabessa",
        attending: true,
        guests: 2,
        phone: "+258 84 123 4567",
        ceremonyMoment: "ambos",
        messageForBride: longPersonal,
      },
      NATANIEL_ATALIA_SLUG
    );
    assert.equal(validAmbos.ok, true);
    if (validAmbos.ok) {
      assert.ok(validAmbos.submission.messageForBride);
      assert.ok(validAmbos.submission.messageForBride.length <= 280);
      assert.ok(
        validAmbos.submission.messageForBride.startsWith(
          "[Momentos: Casamento 05/12 + Xiguiane 06/12] | "
        )
      );

      // Email notification template includes Observação with preserved moment marker
      const email = buildKulayaRsvpTeamEmail(
        validAmbos.submission,
        "Edition · Casamento · Atália & Nataniel",
        NATANIEL_ATALIA_SLUG
      );
      assert.ok(email.html.includes("[Momentos: Casamento 05/12 + Xiguiane 06/12]"));
    }

    // Repeat submission preserves previous DB marker when omitted in repeat update
    const preserved = buildNatanielAtaliaTwoMomentNote({
      attending: true,
      rawMessageForBride: "Chegaremos às 10h45",
      existingGuestNotes:
        "atalianatanielswedding · convite digital\nMensagem: [Momento: Xiguiane 06/12/2026] | Nota anterior",
      allowExistingDbFallback: true,
    });
    assert.equal(preserved.ok, true);
    if (preserved.ok) {
      assert.equal(preserved.momentChoice, "xiguiane");
      assert.equal(
        preserved.messageForBride,
        "[Momento: Xiguiane 06/12/2026] | Chegaremos às 10h45"
      );
      assert.equal(
        extractNatanielAtaliaMomentFromNotes(preserved.messageForBride),
        "xiguiane"
      );
    }

    // P3 Adversarial checks: no selection when attending, invalid moment id, spoofed marker inside messageForBride
    const missingMoment = validateResolvedLocalRsvpPayload(
      {
        name: "Convidado Sem Momento",
        attending: true,
        guests: 1,
        phone: "+258 84 123 4567",
      },
      NATANIEL_ATALIA_SLUG
    );
    assert.equal(missingMoment.ok, false);

    const invalidMoment = validateResolvedLocalRsvpPayload(
      {
        name: "Convidado Momento Falso",
        attending: true,
        guests: 1,
        phone: "+258 84 123 4567",
        ceremonyMoment: "vip-exclusivo",
      },
      NATANIEL_ATALIA_SLUG
    );
    assert.equal(invalidMoment.ok, false);

    const spoofedMarker = validateResolvedLocalRsvpPayload(
      {
        name: "Convidado Spoof",
        attending: true,
        guests: 1,
        phone: "+258 84 123 4567",
        ceremonyMoment: "casamento",
        messageForBride: "[Momento: Xiguiane 06/12/2026] tentativa de injecção",
      },
      NATANIEL_ATALIA_SLUG
    );
    assert.equal(spoofedMarker.ok, false);

    // Unicode emoji/accent boundary (must fit within 280 code points without breaking surrogate pairs)
    const unicodeMax = "Áç✨💙🌹".repeat(46) + "A".repeat(3);
    assert.equal(countCodePoints(unicodeMax), NATANIEL_ATALIA_PERSONAL_NOTE_MAX_CHARS);
    const validUnicode = validateResolvedLocalRsvpPayload(
      {
        name: "Margarida Macamo",
        attending: true,
        guests: 2,
        phone: "+258 84 765 4321",
        ceremonyMoment: "ambos",
        messageForBride: unicodeMax,
      },
      NATANIEL_ATALIA_SLUG
    );
    assert.equal(validUnicode.ok, true);
    if (validUnicode.ok && validUnicode.submission.messageForBride) {
      assert.equal(countCodePoints(validUnicode.submission.messageForBride), 280);
      assert.ok(validUnicode.submission.messageForBride.endsWith("🌹AAA"));
      const extracted = extractNatanielAtaliaPersonalMessageFromNotes(
        `atalianatanielswedding · convite digital · 2026-11-28 14:00\nMensagem: ${validUnicode.submission.messageForBride}`
      );
      assert.equal(extracted, unicodeMax);
    }

    // Verify UI component presents all 4 mandatory moments and leaves initial state unselected
    const rsvpComponentSource = fs.readFileSync(
      path.join(
        TEST_ROOT,
        "engines/true-theme/profiles/nataniel-atalia-wedding/NatanielAtaliaRsvp.tsx"
      ),
      "utf8"
    );
    for (const key of ["casamento", "xiguiane", "ambos", "declined"] as const) {
      assert.ok(
        rsvpComponentSource.includes(NATANIEL_ATALIA_MOMENT_OPTIONS[key].label),
        `Missing moment label in UI: ${NATANIEL_ATALIA_MOMENT_OPTIONS[key].label}`
      );
    }
    assert.ok(rsvpComponentSource.includes('ceremonyMoment: ""'));
  });

  it("enforces fail-closed runtime gift reservation and notification gates independent of draft status", async () => {
    assert.equal(isNatanielAtaliaGiftReservationsOpen({}), false);
    assert.equal(
      isNatanielAtaliaGiftReservationsOpen({
        NATANIEL_ATALIA_GIFT_RESERVATIONS_ENABLED: "false",
      }),
      false
    );

    const prevNodeEnv = process.env.NODE_ENV;
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    try {
      const notifSuppressed = await sendNatanielAtaliaGiftNotificationEmail({
        reservedBy: "Joana Macamo",
        giftName: "Mesa de jantar",
      });
      assert.equal(notifSuppressed.sent, false);
      assert.ok(
        notifSuppressed.reason === "suppressed_while_draft" ||
          notifSuppressed.reason === "gift_notifications_disabled"
      );
    } finally {
      if (prevNodeEnv === undefined) {
        delete (process.env as Record<string, string | undefined>).NODE_ENV;
      } else {
        (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;
      }
    }
  });

  it("keeps POST /api/gifts/reserve fail-closed (403) in hosted active runtime until NATANIEL_ATALIA_GIFT_RESERVATIONS_ENABLED=true", async () => {
    const prevVercel = process.env.VERCEL;
    process.env.VERCEL = "1";
    try {
      const res = await reserveGiftsRoute(
        new Request("https://edition.haxrsignature.com/api/gifts/reserve", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slug: "atalianatanielswedding",
            itemId: "na-sofa",
            guestName: "Convidado Sem Abertura",
            quantity: 1,
          }),
        })
      );
      assert.equal(res.status, 403);
      const body = (await res.json()) as { code?: string };
      assert.equal(body.code, "GIFT_REGISTRY_CLOSED");
    } finally {
      if (prevVercel === undefined) delete process.env.VERCEL;
      else process.env.VERCEL = prevVercel;
    }
  });

  it("has all required isolated media files on disk and zero residual Alexandrina & Kenneth references", () => {
    const publicMedia = [
      NATANIEL_ATALIA_MEDIA.capa,
      NATANIEL_ATALIA_MEDIA.ogImage,
      NATANIEL_ATALIA_MEDIA.segundaCapa,
      NATANIEL_ATALIA_MEDIA.jornadaIntimidade,
      NATANIEL_ATALIA_MEDIA.osNoivos,
      NATANIEL_ATALIA_MEDIA.monograma,
    ];
    for (const rel of publicMedia) {
      const abs = path.join(TEST_ROOT, "public", rel.replace(/^\//, ""));
      assert.ok(fs.existsSync(abs), `Missing media asset: ${abs}`);
    }

    const filesToScan = [
      "lib/nataniel-atalia-wedding/event-details.ts",
      "lib/nataniel-atalia-wedding/audio.ts",
      "lib/nataniel-atalia-wedding/gifts/inventory.ts",
      "lib/nataniel-atalia-wedding/rsvp-moments.ts",
      "data/gifts/nataniel-atalia.ts",
      "theme/definitions/nataniel-atalia-midnight-rose.ts",
      "engines/true-theme/profiles/nataniel-atalia-wedding/NatanielAtaliaExperience.tsx",
      "engines/true-theme/profiles/nataniel-atalia-wedding/NatanielAtaliaCoverGate.tsx",
      "engines/true-theme/profiles/nataniel-atalia-wedding/NatanielAtaliaHero.tsx",
      "engines/true-theme/profiles/nataniel-atalia-wedding/NatanielAtaliaScripture.tsx",
      "engines/true-theme/profiles/nataniel-atalia-wedding/NatanielAtaliaCouple.tsx",
      "engines/true-theme/profiles/nataniel-atalia-wedding/NatanielAtaliaEvents.tsx",
      "engines/true-theme/profiles/nataniel-atalia-wedding/NatanielAtaliaJourney.tsx",
      "engines/true-theme/profiles/nataniel-atalia-wedding/NatanielAtaliaLocation.tsx",
      "engines/true-theme/profiles/nataniel-atalia-wedding/NatanielAtaliaCountdown.tsx",
      "engines/true-theme/profiles/nataniel-atalia-wedding/NatanielAtaliaRsvp.tsx",
      "engines/true-theme/profiles/nataniel-atalia-wedding/NatanielAtaliaGifts.tsx",
      "engines/true-theme/profiles/nataniel-atalia-wedding/NatanielAtaliaArticlesModal.tsx",
      "engines/true-theme/profiles/nataniel-atalia-wedding/NatanielAtaliaPhotoUpload.tsx",
      "engines/true-theme/profiles/nataniel-atalia-wedding/NatanielAtaliaFooter.tsx",
      "engines/true-theme/profiles/nataniel-atalia-wedding/NatanielAtaliaFloatingNav.tsx",
      "engines/true-theme/profiles/nataniel-atalia-wedding/NatanielAtaliaAudioToggle.tsx",
      "engines/true-theme/profiles/nataniel-atalia-wedding/NatanielAtaliaAmbient.tsx",
      "engines/true-theme/profiles/nataniel-atalia-wedding/nataniel-atalia.css",
    ];

    const forbidden = [
      /alexandrina/i,
      /mitilane/i,
      /kenneth/i,
      /novele/i,
      /2027-01-09/i,
      /87\s*041\s*0112/,
      /84\s*967\s*4279/,
      /840000000/,
      /\b2024\b/,
      /#d4af37/i,
      /lucide.*Sparkles/i,
      /nataniel\s+(?:&|e)\s+at[áa]lia/i,
      /nataniel\s+cossa\s+(?:&|e)\s+at[áa]lia/i,
      /\bN\s*&\s*A\b/,
      /edition\.haxrsignature\.com\/nataniel-atalia/i,
    ];

    for (const rel of filesToScan) {
      const content = fs.readFileSync(path.join(TEST_ROOT, rel), "utf8");
      for (const re of forbidden) {
        assert.equal(
          re.test(content),
          false,
          `Forbidden residual pattern ${re} matched in ${rel}`
        );
      }
    }
  });
});
