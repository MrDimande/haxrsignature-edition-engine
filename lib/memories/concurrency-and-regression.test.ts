import { createHash } from "node:crypto";
import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import { getInvitation, getActiveInvitations } from "@data/invitations";
import { POST as uploadIntentPost } from "../../app/api/memories/upload-intent/route";
import { POST as sessionPost } from "../../app/api/memories/session/route";
import { completeMemoryUpload, createMemoryUploadIntent } from "./upload";
import { __setEditionDatabaseProviderForTests } from "@lib/db";
import type { EditionDatabaseProvider, PhotoUploadIntentRecord } from "@lib/db/types";
import { __setMemoriesStorageProviderForTests } from "./storage";
import { __setPhotoUploadIntentRepositoryForTests } from "@lib/jessica-samuel-wedding/photo-wall/upload-intent-store";
import { __setPublicMutationRateLimitForTests } from "@lib/security/mutation-rate-limit";

function mockDb(overrides: Partial<EditionDatabaseProvider> = {}): EditionDatabaseProvider {
  return {
    name: "neon",
    isConfigured: () => true,
    listMemoriesPhotos: async () => [],
    insertPendingPhoto: async () => true,
    createUploadIntent: async () => {},
    consumeUploadIntent: async () => null,
    checkApiRateLimit: async () => ({ allowed: true, remaining: 10, retryAfterSeconds: 0 }),
    getLeaderboardPhotos: async () => [],
    getParticipantPhotos: async () => [],
    updateModerationStatus: async () => true,
    listGiftReservations: async () => [],
    reserveGift: async () => ({ ok: true }),
    ...overrides,
  };
}

const origGuestSecret = process.env.MEMORIES_GUEST_SESSION_SECRET;

afterEach(() => {
  __setEditionDatabaseProviderForTests(null);
  __setMemoriesStorageProviderForTests(null);
  __setPhotoUploadIntentRepositoryForTests(null);
  __setPublicMutationRateLimitForTests(null);
  if (origGuestSecret !== undefined) process.env.MEMORIES_GUEST_SESSION_SECRET = origGuestSecret;
  else delete process.env.MEMORIES_GUEST_SESSION_SECRET;
});

describe("Phase 6 QA — Concurrency, Rate Limits & Multi-Invitation Regressions", () => {
  it("Handles concurrent duplicate completeMemoryUpload calls idempotently without double consuming or corrupting state", async () => {
    const store = new Map<string, PhotoUploadIntentRecord>();
    const persistedIds = new Set<string>();
    let consumeWins = 0;
    const prefix = new Uint8Array([0xff, 0xd8, 0xff]);
    const sha256 = createHash("sha256").update(prefix).digest("hex");
    let objectSha256 = "0".repeat(64);

    __setPhotoUploadIntentRepositoryForTests({
      async create(input) {
        store.set(input.photoId, {
          photoId: input.photoId,
          slug: input.slug,
          bucketName: input.bucketName,
          storagePath: input.storagePath,
          contentType: input.contentType,
          declaredFileSizeBytes: input.declaredFileSizeBytes,
          status: "pending",
          createdAt: new Date().toISOString(),
          expiresAt: input.expiresAt,
          consumedAt: null,
        });
      },
      async getById(input) {
        const rec = store.get(input.photoId);
        if (!rec || rec.slug !== input.slug || rec.bucketName !== input.bucketName) return null;
        return { ...rec };
      },
      async consume(input) {
        await new Promise((r) => setTimeout(r, 15));
        const rec = store.get(input.photoId);
        if (!rec || rec.status !== "pending") return null;
        rec.status = "consumed";
        rec.consumedAt = input.nowIso;
        consumeWins += 1;
        return { ...rec };
      },
    });

    __setEditionDatabaseProviderForTests(
      mockDb({
        insertPendingPhoto: async (input) => {
          persistedIds.add(input.id);
          return true;
        },
        checkPhotoExists: async (id) => persistedIds.has(id),
      })
    );
    __setMemoriesStorageProviderForTests({
      providerName: "r2-s3",
      createSignedUploadUrl: async () => ({ uploadUrl: "https://mock/put", ifNoneMatch: "*" }),
      createSignedDownloadUrl: async () => ({ downloadUrl: "https://mock/get" }),
      getObjectInfo: async () => ({ exists: true, contentLength: 1024 }),
      readObjectPrefix: async () => new Uint8Array([0xff, 0xd8, 0xff]),
      verifyObject: async () => ({
        contentType: "image/jpeg",
        byteLength: prefix.length,
        prefix,
        sha256: objectSha256,
      }),
      remove: async () => assert.fail("Never delete an immutable upload from completion"),
    });
    __setPublicMutationRateLimitForTests(async () => ({
      allowed: true,
      remaining: 9,
      retryAfterSeconds: 0,
    }));

    const duringWedding = new Date("2026-12-05T14:00:00+02:00");
    const intent = await createMemoryUploadIntent(
      {
        slug: "neidyejosewedding",
        fileName: "concorrente.jpg",
        contentType: "image/jpeg",
        fileSizeBytes: prefix.length,
        sha256,
      },
      new Request("https://edition.haxrsignature.com/api/memories/upload-intent", { method: "POST" }),
      { now: duringWedding }
    );
    assert.equal(intent.success, true);
    if (!intent.success) return;

    const completeReq = new Request("https://edition.haxrsignature.com/api/memories/complete", {
      method: "POST",
    });

    const legacy = store.get(intent.photoId)!;
    const immutablePath = legacy.storagePath;
    legacy.storagePath = `neidyejosewedding/${intent.photoId}/original.jpg`;
    const legacyResult = await completeMemoryUpload(
      "neidyejosewedding", intent.photoId, completeReq, {}, { now: duringWedding }
    );
    assert.equal(legacyResult.code, "INTENT_EXPIRED");
    legacy.storagePath = immutablePath;

    const otherEvent = await completeMemoryUpload(
      "jessicasamuelwedding", intent.photoId, completeReq, {}, { now: duringWedding }
    );
    assert.equal(otherEvent.code, "INTENT_EXPIRED");

    const mismatch = await completeMemoryUpload(
      "neidyejosewedding", intent.photoId, completeReq, {}, { now: duringWedding }
    );
    assert.equal(mismatch.code, "INVALID_SIGNATURE");
    assert.equal(persistedIds.size, 0);
    assert.equal(consumeWins, 0);
    objectSha256 = sha256;

    const [r1, r2] = await Promise.all([
      completeMemoryUpload("neidyejosewedding", intent.photoId, completeReq, {}, { now: duringWedding }),
      completeMemoryUpload("neidyejosewedding", intent.photoId, completeReq, {}, { now: duringWedding }),
    ]);

    assert.equal(r1.success, true);
    assert.equal(r2.success, true);
    assert.equal(consumeWins, 1, "Atomic consume must win at most once");
    assert.equal(persistedIds.size, 1);
  });

  it("Returns HTTP 429 + Retry-After when upload-intent rate limit triggers", async () => {
    process.env.MEMORIES_GUEST_SESSION_SECRET = "guest-session-secret-key-32-chars!";
    __setEditionDatabaseProviderForTests(mockDb());
    __setPublicMutationRateLimitForTests(async (key) => ({
      allowed: key.includes(":session:"),
      remaining: 0,
      retryAfterSeconds: 120,
    }));

    const sessionRes = await sessionPost(
      new Request("https://edition.haxrsignature.com/api/memories/session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "https://edition.haxrsignature.com",
        },
        body: JSON.stringify({ slug: "jessicasamuelwedding" }),
      })
    );
    assert.equal(sessionRes.status, 200);
    const cookiePair = (sessionRes.headers.get("set-cookie") || "").split(";")[0];

    const limitedRes = await uploadIntentPost(
      new Request("https://edition.haxrsignature.com/api/memories/upload-intent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "https://edition.haxrsignature.com",
          Cookie: cookiePair,
        },
        body: JSON.stringify({
          slug: "jessicasamuelwedding",
          fileName: "foto.jpg",
          contentType: "image/jpeg",
          fileSizeBytes: 2048,
        }),
      })
    );

    assert.equal(limitedRes.status, 429);
    assert.equal(limitedRes.headers.get("retry-after"), "120");

    __setPublicMutationRateLimitForTests(async () => ({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 120,
    }));
    const blockedSession = await sessionPost(new Request("https://edition.haxrsignature.com/api/memories/session", {
      method: "POST",
      headers: { origin: "https://edition.haxrsignature.com" },
      body: JSON.stringify({ slug: "jessicasamuelwedding" }),
    }));
    assert.equal(blockedSession.status, 429);
    assert.equal(blockedSession.headers.get("retry-after"), "120");
    assert.equal(blockedSession.headers.get("set-cookie"), null);
  });

  it("Preserves all existing published invitations intact alongside neidyejosewedding memories", () => {
    const activeSlugs = getActiveInvitations().map((i) => i.slug);
    const expectedActive = [
      "jessicakulaya",
      "jessicaesamueltraditionalwedding",
      "jessicachadelingerie",
      "jessicasamuelwedding",
      "stanturns5",
      "nianwebnight",
      "queenkailanecrisma",
      "neidyejosewedding",
      "alexandrinaekennethwedding",
      "babyaylla",
      "atalianatanielswedding",
    ];
    for (const slug of expectedActive) {
      assert.ok(activeSlugs.includes(slug), `Active invitation '${slug}' must remain active`);
    }

    // Legacy memories preserved without breaking gallery compat
    assert.equal(
      getInvitation("jessicasamuelwedding")?.features?.memories?.galleryModerationPolicy,
      "legacy-exclude-rejected"
    );
    assert.equal(
      getInvitation("jessicaesamueltraditionalwedding")?.features?.memories?.galleryModerationPolicy,
      "legacy-exclude-rejected"
    );
    // Unrelated invites do NOT gain memories unexpectedly
    assert.equal(getInvitation("alexandrinaekennethwedding")?.features?.memories, undefined);
    assert.equal(getInvitation("stanturns5")?.features?.memories, undefined);
    assert.equal(getInvitation("cha-de-lingerie")?.status, "draft");
  });
});
