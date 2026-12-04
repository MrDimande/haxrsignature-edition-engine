import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import { resolveMemoriesConfig, isWithinMemoriesWindow } from "./config";
import { getMemoriesEventProfile } from "./events/registry";
import { getParticipantProgress } from "./leaderboard";
import { createMemoryUploadIntent, completeMemoryUpload } from "./upload";
import { validateClientMediaLimits, uploadMemoryClient } from "./client-upload";
import { __setMemoriesStorageProviderForTests, R2MemoriesStorageProvider } from "./storage";
import { __setEditionDatabaseProviderForTests } from "@lib/db";
import type { EditionDatabaseProvider } from "@lib/db/types";
import { __setPhotoUploadIntentRepositoryForTests } from "@lib/jessica-samuel-wedding/photo-wall/upload-intent-store";
import { __setPublicMutationRateLimitForTests } from "@lib/security/mutation-rate-limit";

function mockDb(): EditionDatabaseProvider {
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
  };
}

afterEach(() => {
  __setEditionDatabaseProviderForTests(null);
  __setPhotoUploadIntentRepositoryForTests(null);
  __setMemoriesStorageProviderForTests(null);
  __setPublicMutationRateLimitForTests(null);
});

describe("Phase 3 — Neidy & José Wedding Edition (neidyejosewedding/memorias)", () => {
  it("Resolves neidyejosewedding and aliases with approved-only policy, no tables, disabled competition, and conservative size limits", () => {
    const config = resolveMemoriesConfig("neidyejosewedding");
    assert.ok(config);
    assert.equal(config.invitationSlug, "neidyejosewedding");
    assert.equal(config.variant, "plus-memories");
    assert.equal(config.galleryModerationPolicy, "approved-only");
    assert.equal(config.tablePolicy, "none");
    assert.deepEqual(config.tableIds, []);
    assert.equal(config.competition?.enabled, false);
    assert.equal(config.challengeWhitelist.length, 12);
    assert.equal(config.maxImageFileSizeBytes, 15 * 1024 * 1024);
    assert.equal(config.maxVideoFileSizeBytes, 20 * 1024 * 1024);
    assert.equal(config.exportMaxVideoFileSizeBytes, 60 * 1024 * 1024);
    assert.equal(config.opensAt, "2026-12-05T10:00:00+02:00");
    assert.equal(config.closesAt, "2026-12-12T23:59:59+02:00");

    // Aliases resolve cleanly to same canonical config
    const aliasConfig = resolveMemoriesConfig("neidy-jose");
    assert.ok(aliasConfig);
    assert.equal(aliasConfig.invitationSlug, "neidyejosewedding");

    // Existing weddings preserve original size limits automatically
    const legacyConfig = resolveMemoriesConfig("jessicasamuelwedding");
    assert.ok(legacyConfig);
    assert.equal(legacyConfig.maxImageFileSizeBytes, 25 * 1024 * 1024);
    assert.equal(legacyConfig.maxVideoFileSizeBytes, 100 * 1024 * 1024);
    assert.equal(legacyConfig.exportMaxVideoFileSizeBytes, 100 * 1024 * 1024);
  });

  it("Enforces Africa/Maputo temporal window (opens Dec 5 10:00 +02:00, closes Dec 12 23:59:59 +02:00)", () => {
    const config = resolveMemoriesConfig("neidyejosewedding");
    assert.ok(config);

    assert.equal(
      isWithinMemoriesWindow(config, new Date("2026-12-02T12:00:00+02:00")),
      false,
      "Must be closed before Dec 5"
    );
    assert.equal(
      isWithinMemoriesWindow(config, new Date("2026-12-05T13:30:00+02:00")),
      true,
      "Must be open during ceremony"
    );
    assert.equal(
      isWithinMemoriesWindow(config, new Date("2026-12-10T18:00:00+02:00")),
      true,
      "Must stay open during 7-day post-wedding window"
    );
    assert.equal(
      isWithinMemoriesWindow(config, new Date("2026-12-13T00:00:05+02:00")),
      false,
      "Must close after Dec 12 23:59:59 +02:00"
    );
  });

  it("Rejects tableId and oversized files according to Neidy & José policy, while using 'neidyejosewedding/' storage prefix", async () => {
    __setEditionDatabaseProviderForTests(mockDb());
    __setPublicMutationRateLimitForTests(async () => ({
      allowed: true,
      remaining: 9,
      retryAfterSeconds: 0,
    }));
    __setPhotoUploadIntentRepositoryForTests({
      create: async () => {},
      consume: async () => null,
    });
    __setMemoriesStorageProviderForTests(new R2MemoriesStorageProvider({
      accessKeyId: "fixture-only-id",
      secretAccessKey: "fixture-only-key",
      endpoint: "https://example.invalid",
      bucketName: "synthetic-memories",
    }));

    const req = new Request("https://edition.haxrsignature.com/api/memories/upload-intent", {
      method: "POST",
    });
    const duringWedding = new Date("2026-12-05T14:00:00+02:00");

    // 1. tableId must be rejected cleanly
    const withTable = await createMemoryUploadIntent(
      {
        slug: "neidyejosewedding",
        fileName: "foto.jpg",
        contentType: "image/jpeg",
        fileSizeBytes: 1024 * 1024,
        tableId: "07",
      },
      req,
      { now: duringWedding }
    );
    assert.equal(withTable.success, false);

    // 2. Exact boundary validation for 15 MB photo and 20 MiB video (20,971,520 bytes)
    const exactPhoto = await createMemoryUploadIntent(
      {
        slug: "neidyejosewedding",
        fileName: "exact.jpg",
        contentType: "image/jpeg",
        fileSizeBytes: 15 * 1024 * 1024,
        sha256: "b".repeat(64),
      },
      req,
      { now: duringWedding }
    );
    assert.equal(exactPhoto.success, true);

    const overPhoto = await createMemoryUploadIntent(
      {
        slug: "neidyejosewedding",
        fileName: "oversized.jpg",
        contentType: "image/jpeg",
        fileSizeBytes: 15 * 1024 * 1024 + 1,
        sha256: "b".repeat(64),
      },
      req,
      { now: duringWedding }
    );
    assert.equal(overPhoto.success, false);
    assert.match(overPhoto.error ?? "", /15 MB/);

    const exactVideo = await createMemoryUploadIntent(
      {
        slug: "neidyejosewedding",
        fileName: "exact.mp4",
        contentType: "video/mp4",
        fileSizeBytes: 20 * 1024 * 1024,
        sha256: "c".repeat(64),
      },
      req,
      { now: duringWedding }
    );
    assert.equal(exactVideo.success, true);

    const overVideo = await createMemoryUploadIntent(
      {
        slug: "neidyejosewedding",
        fileName: "oversized.mp4",
        contentType: "video/mp4",
        fileSizeBytes: 20 * 1024 * 1024 + 1,
        sha256: "c".repeat(64),
      },
      req,
      { now: duringWedding }
    );
    assert.equal(overVideo.success, false);
    assert.match(overVideo.error ?? "", /20 MB/);

    // 2b. Client preflight validator + uploadMemoryClient enforce exact boundaries
    const limits = { maxImageFileSizeBytes: 15 * 1024 * 1024, maxVideoFileSizeBytes: 20 * 1024 * 1024 };
    assert.equal(validateClientMediaLimits({ name: "ok.jpg", type: "image/jpeg", size: limits.maxImageFileSizeBytes }, limits), null);
    assert.match(validateClientMediaLimits({ name: "big.jpg", type: "image/jpeg", size: limits.maxImageFileSizeBytes + 1 }, limits) ?? "", /15 MB/);
    assert.equal(validateClientMediaLimits({ name: "ok.mp4", type: "video/mp4", size: limits.maxVideoFileSizeBytes }, limits), null);
    assert.match(validateClientMediaLimits({ name: "big.mp4", type: "video/mp4", size: limits.maxVideoFileSizeBytes + 1 }, limits) ?? "", /20 MB/);

    const oversizedClient = await uploadMemoryClient({
      slug: "neidyejosewedding",
      file: { name: "big.mp4", type: "video/mp4", size: limits.maxVideoFileSizeBytes + 1 } as File,
      privateConsent: true,
      ...limits,
    });
    assert.equal(oversizedClient.status, "error");
    if (oversizedClient.status === "error") {
      assert.equal(oversizedClient.code, "FILE_TOO_LARGE");
      assert.equal(oversizedClient.retryable, false);
    }

    // 2c. Confirmation (completeMemoryUpload) validates actual byte size against config
    const fakePhotoId = "22222222-2222-4222-8222-222222222222";
    const overCompleteSha = "d".repeat(64);
    const overCompletePath = `neidyejosewedding/immutable/${fakePhotoId}/${overCompleteSha}/original.mp4`;
    const r2Provider = new R2MemoriesStorageProvider({
      accessKeyId: "fixture-only-id",
      secretAccessKey: "fixture-only-key",
      endpoint: "https://example.invalid",
      bucketName: "synthetic-memories",
    });
    r2Provider.verifyObject = async () => ({
      contentType: "video/mp4",
      byteLength: 20 * 1024 * 1024 + 1,
      prefix: Buffer.from([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70]),
      sha256: overCompleteSha,
    });
    __setMemoriesStorageProviderForTests(r2Provider);
    __setPhotoUploadIntentRepositoryForTests({
      create: async () => {},
      consume: async () => null,
      getById: async () => ({
        photoId: fakePhotoId,
        slug: "neidyejosewedding",
        bucketName: "wedding-photos",
        storagePath: overCompletePath,
        contentType: "video/mp4",
        declaredFileSizeBytes: 20 * 1024 * 1024 + 1,
        status: "pending",
        expiresAt: new Date(duringWedding.getTime() + 60_000).toISOString(),
        createdAt: duringWedding.toISOString(),
        consumedAt: null,
      }),
    });
    const rejectedComplete = await completeMemoryUpload(
      "neidyejosewedding",
      fakePhotoId,
      req,
      {},
      { now: duringWedding }
    );
    assert.equal(rejectedComplete.success, false);
    assert.equal(rejectedComplete.code, "INVALID_INTENT");
    assert.match(rejectedComplete.error ?? "", /20 MB/);

    // Declared 20 MiB passes intent check, but actual object over limit fails integrity check at completion
    __setPhotoUploadIntentRepositoryForTests({
      create: async () => {},
      consume: async () => null,
      getById: async () => ({
        photoId: fakePhotoId,
        slug: "neidyejosewedding",
        bucketName: "wedding-photos",
        storagePath: overCompletePath,
        contentType: "video/mp4",
        declaredFileSizeBytes: 20 * 1024 * 1024,
        status: "pending",
        expiresAt: new Date(duringWedding.getTime() + 60_000).toISOString(),
        createdAt: duringWedding.toISOString(),
        consumedAt: null,
      }),
    });
    const mismatchedComplete = await completeMemoryUpload(
      "neidyejosewedding",
      fakePhotoId,
      req,
      {},
      { now: duringWedding }
    );
    assert.equal(mismatchedComplete.success, false);
    assert.equal(mismatchedComplete.code, "INVALID_SIGNATURE");

    // 3. Valid upload uses isolated prefix
    const valid = await createMemoryUploadIntent(
      {
        slug: "neidyejosewedding",
        fileName: "votos.jpg",
        contentType: "image/jpeg",
        fileSizeBytes: 2 * 1024 * 1024,
        challengeId: "05",
        sha256: "a".repeat(64),
      },
      req,
      { now: duringWedding }
    );
    assert.equal(valid.success, true);
    if (valid.success) {
      assert.equal(valid.storagePath.startsWith("neidyejosewedding/immutable/"), true);
      assert.equal(valid.ifNoneMatch, "*");
    }
  });

  it("Keeps Explorador da Noite competition disabled on getParticipantProgress and builds bespoke Neidy & José visual profile", async () => {
    const prog = await getParticipantProgress(
      "neidyejosewedding",
      "11111111-1111-4111-8111-111111111111"
    );
    assert.equal(prog.success, false);
    assert.match(prog.error ?? "", /Competição não activada/i);

    const profile = getMemoriesEventProfile("neidyejosewedding");
    assert.ok(profile);
    assert.equal(profile.copy.couplePrimary, "Neidy Marino");
    assert.equal(profile.copy.coupleSecondary, "José Mateus");
    assert.equal(profile.copy.monogramSrc, "/images/neidy-jose/monogram-nj-transparent.png");
    assert.equal(profile.theme.accentBg, "#0A211A");
    assert.equal(profile.theme.surfaceBg, "#FCFDFC");
    assert.equal(profile.challenges.length, 12);
    assert.equal(profile.tables.length, 0);
    assert.equal(profile.copy.captureModal.consentRequired, true);
  });
});
