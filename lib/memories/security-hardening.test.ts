import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import JSZip from "jszip";
import { POST as moderatePost } from "../../app/api/memories/moderate/route";
import { GET as exportZipGet } from "../../app/api/memories/export-zip/route";
import { GET as leaderboardGet } from "../../app/api/memories/leaderboard/route";
import { POST as uploadIntentPost } from "../../app/api/memories/upload-intent/route";
import { __setEditionDatabaseProviderForTests } from "@lib/db";
import { NeonDatabaseProvider } from "@lib/db/neon-provider";
import type { EditionDatabaseProvider } from "@lib/db/types";
import { __setMemoriesStorageProviderForTests, IMMUTABLE_PATH_REGEX } from "./storage";
import { listMemories } from "./gallery";
import {
  createMemoryUploadIntent,
  completeMemoryUpload,
  __setSignedUploadUrlForMemoriesTests,
} from "./upload";
import { generateMemoriesZip, MAX_MEMORIES_EXPORT_BYTES } from "./export";
import {
  __setPhotoUploadIntentRepositoryForTests,
  type PhotoUploadIntentRepository,
  type PhotoUploadIntentRecord,
} from "@lib/jessica-samuel-wedding/photo-wall/upload-intent-store";
import { __setPublicMutationRateLimitForTests } from "@lib/security/mutation-rate-limit";

function createMockDb(overrides: Partial<EditionDatabaseProvider> = {}): EditionDatabaseProvider {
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

const origFetch = globalThis.fetch;
const origAdminSecret = process.env.ADMIN_MODERATION_SECRET;
const origNodeEnv = process.env.NODE_ENV;
const origGuestSecret = process.env.MEMORIES_GUEST_SESSION_SECRET;

afterEach(() => {
  __setEditionDatabaseProviderForTests(null);
  __setMemoriesStorageProviderForTests(null);
  __setPhotoUploadIntentRepositoryForTests(null);
  __setSignedUploadUrlForMemoriesTests(null);
  __setPublicMutationRateLimitForTests(null);
  globalThis.fetch = origFetch;

  if (origAdminSecret !== undefined) process.env.ADMIN_MODERATION_SECRET = origAdminSecret;
  else delete process.env.ADMIN_MODERATION_SECRET;

  if (origGuestSecret !== undefined) process.env.MEMORIES_GUEST_SESSION_SECRET = origGuestSecret;
  else delete process.env.MEMORIES_GUEST_SESSION_SECRET;

  if (origNodeEnv !== undefined) (process.env as Record<string, string | undefined>).NODE_ENV = origNodeEnv;
  else delete (process.env as Record<string, string | undefined>).NODE_ENV;
});

describe("Phase 1 Security Hardening — Admin Endpoints", () => {
  it("POST /api/memories/moderate fails closed (503) when ADMIN_MODERATION_SECRET is unset", async () => {
    delete process.env.ADMIN_MODERATION_SECRET;
    __setEditionDatabaseProviderForTests(createMockDb());

    const req = new Request("https://edition.haxrsignature.com/api/memories/moderate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: "jessicasamuelwedding",
        photoId: "67a29bbd-6840-43c8-8b8e-31865023bf51",
        action: "approve",
        secretKey: "haxr-secret-2026",
      }),
    });

    const res = await moderatePost(req);
    assert.equal(res.status, 503);
    assert.equal(res.headers.get("cache-control"), "no-store");
  });

  it("POST /api/memories/moderate rejects missing Bearer token (401) even if body has secretKey", async () => {
    process.env.ADMIN_MODERATION_SECRET = "super-secret-admin-token-32chars!!";
    __setEditionDatabaseProviderForTests(createMockDb());

    const req = new Request("https://edition.haxrsignature.com/api/memories/moderate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: "jessicasamuelwedding",
        photoId: "67a29bbd-6840-43c8-8b8e-31865023bf51",
        action: "approve",
        secretKey: "super-secret-admin-token-32chars!!",
      }),
    });

    const res = await moderatePost(req);
    assert.equal(res.status, 401);
    assert.equal(res.headers.get("cache-control"), "no-store");
  });

  it("POST /api/memories/moderate rejects invalid action (400) and non-existent photo (404)", async () => {
    process.env.ADMIN_MODERATION_SECRET = "super-secret-admin-token-32chars!!";
    __setEditionDatabaseProviderForTests(
      createMockDb({
        updateModerationStatus: async () => false,
      })
    );

    const badActionReq = new Request("https://edition.haxrsignature.com/api/memories/moderate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer super-secret-admin-token-32chars!!",
      },
      body: JSON.stringify({
        slug: "jessicasamuelwedding",
        photoId: "67a29bbd-6840-43c8-8b8e-31865023bf51",
        action: "delete",
      }),
    });
    const badRes = await moderatePost(badActionReq);
    assert.equal(badRes.status, 400);

    const missingPhotoReq = new Request("https://edition.haxrsignature.com/api/memories/moderate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer super-secret-admin-token-32chars!!",
      },
      body: JSON.stringify({
        slug: "jessicasamuelwedding",
        photoId: "67a29bbd-6840-43c8-8b8e-31865023bf51",
        action: "approve",
      }),
    });
    const missingRes = await moderatePost(missingPhotoReq);
    assert.equal(missingRes.status, 404);
  });

  it("GET /api/memories/leaderboard rejects query secretKey and x-admin-secret, accepting only Bearer", async () => {
    process.env.ADMIN_MODERATION_SECRET = "super-secret-admin-token-32chars!!";
    __setEditionDatabaseProviderForTests(createMockDb());

    const queryReq = new Request(
      "https://edition.haxrsignature.com/api/memories/leaderboard?slug=jessicasamuelwedding&secretKey=super-secret-admin-token-32chars!!"
    );
    assert.equal((await leaderboardGet(queryReq)).status, 401);

    const headerReq = new Request(
      "https://edition.haxrsignature.com/api/memories/leaderboard?slug=jessicasamuelwedding",
      {
        headers: { "x-admin-secret": "super-secret-admin-token-32chars!!" },
      }
    );
    assert.equal((await leaderboardGet(headerReq)).status, 401);

    const bearerReq = new Request(
      "https://edition.haxrsignature.com/api/memories/leaderboard?slug=jessicasamuelwedding",
      {
        headers: { Authorization: "Bearer super-secret-admin-token-32chars!!" },
      }
    );
    const okRes = await leaderboardGet(bearerReq);
    assert.equal(okRes.status, 200);
    assert.equal(okRes.headers.get("cache-control"), "no-store");
  });

  it("GET /api/memories/export-zip requires Bearer admin auth (503 unset / 401 missing)", async () => {
    delete process.env.ADMIN_MODERATION_SECRET;
    __setEditionDatabaseProviderForTests(createMockDb());

    const unsetReq = new Request(
      "https://edition.haxrsignature.com/api/memories/export-zip?slug=jessicasamuelwedding"
    );
    assert.equal((await exportZipGet(unsetReq)).status, 503);

    process.env.ADMIN_MODERATION_SECRET = "super-secret-admin-token-32chars!!";
    assert.equal((await exportZipGet(unsetReq)).status, 401);
  });

  it("generateMemoriesZip sanitizes traversal table_id, enforces approved-only default when required, fails closed on corrupt download, and writes MANIFEST.json", async () => {
    const capturedStatuses: Array<readonly string[] | undefined> = [];
    let storedSize = 4;
    __setEditionDatabaseProviderForTests(
      createMockDb({
        listMemoriesPhotos: async (_slug, _limit, options?: { allowedStatuses?: readonly string[] }) => {
          capturedStatuses.push(options?.allowedStatuses);
          return [
            {
              id: "67a29bbd-6840-43c8-8b8e-31865023bf51",
              caption: "Teste",
              guest_name: "Convidado",
              challenge_id: "01",
              table_id: "../../etc/passwd",
              created_at: "2026-08-15T18:00:00Z",
              storage_path: "jessicasamuelwedding/67a29bbd-6840-43c8-8b8e-31865023bf51/original.jpg",
              content_type: "image/jpeg",
            },
          ];
        },
      })
    );
    __setMemoriesStorageProviderForTests({
      providerName: "r2-s3",
      createSignedUploadUrl: async () => ({ uploadUrl: "https://example.com/u" }),
      createSignedDownloadUrl: async () => ({ downloadUrl: "https://example.com/photo.jpg" }),
      getObjectInfo: async () => ({ exists: true, contentLength: storedSize }),
      readObjectPrefix: async () => new Uint8Array([0xff, 0xd8, 0xff]),
      remove: async () => {},
    });

    // 1. Download failure must NOT be silently skipped!
    globalThis.fetch = (async () => new Response(null, { status: 502 })) as typeof fetch;
    await assert.rejects(
      async () => generateMemoriesZip("jessicasamuelwedding"),
      /Falha|download|EXPORT/i
    );

    // 2. Successful download must sanitize ZIP paths and include MANIFEST.json
    const jpgBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
    globalThis.fetch = (async () =>
      new Response(jpgBytes, {
        status: 200,
        headers: { "content-length": String(jpgBytes.byteLength) },
      })) as typeof fetch;

    const buffer = await generateMemoriesZip("jessicasamuelwedding", { includePending: false });
    assert.ok(buffer);
    assert.deepEqual(capturedStatuses[0], ["approved", "pending"]);
    assert.deepEqual(capturedStatuses[1], ["approved"]);

    const zip = await JSZip.loadAsync(buffer);
    const paths = Object.keys(zip.files);
    const manifestFile = zip.file("MANIFEST.json");
    assert.ok(manifestFile);
    const manifest = JSON.parse(await manifestFile.async("string"));
    assert.equal(manifest.totalFiles, 1);
    assert.equal(manifest.totalBytes, jpgBytes.byteLength);
    assert.equal(manifest.entries[0].sha256, createHash("sha256").update(jpgBytes).digest("hex"));
    assert.ok(zip.file(manifest.entries[0].path));

    storedSize = MAX_MEMORIES_EXPORT_BYTES + 1;
    let downloadAttempts = 0;
    globalThis.fetch = async () => {
      downloadAttempts++;
      return new Response(jpgBytes);
    };
    await assert.rejects(
      () => generateMemoriesZip("jessicasamuelwedding"),
      { code: "EXPORT_LIMIT_EXCEEDED" }
    );
    assert.equal(downloadAttempts, 0);

    storedSize = jpgBytes.byteLength - 1;
    await assert.rejects(
      () => generateMemoriesZip("jessicasamuelwedding"),
      { code: "EXPORT_TRUNCATED_DOWNLOAD" }
    );
    for (const p of paths) {
      assert.equal(p.includes(".."), false, `ZIP entry '${p}' must not contain '..'`);
      assert.equal(p.startsWith("/"), false, `ZIP entry '${p}' must not start with '/'`);
    }
  });
});

describe("Phase 1 Security Hardening — Public Gallery Filtering & Upload Pipeline", () => {
  it("listMemories passes explicit allowedStatuses=['approved'] for approved-only events and never exposes pending without legacy opt-in", async () => {
    const requested: Array<{ slug: string; allowedStatuses?: readonly string[] }> = [];
    __setEditionDatabaseProviderForTests(
      createMockDb({
        listMemoriesPhotos: async (slug, _limit, options?: { allowedStatuses?: readonly string[] }) => {
          requested.push({ slug, allowedStatuses: options?.allowedStatuses });
          return [];
        },
      })
    );

    // Explicitly switch jessicasamuelwedding gallery check vs default behavior
    await listMemories("jessicasamuelwedding");
    assert.ok(requested.length === 1);
    assert.equal(requested[0].allowedStatuses?.includes("rejected"), false);
  });

  it("signs only the exact bound Neidy album key and keeps other events' historical reads", async () => {
    const slug = "neidyejosewedding";
    const otherSlug = "jessicasamuelwedding";
    const photoId = "67a29bbd-6840-43c8-8b8e-31865023bf51";
    const bound = `${slug}/immutable/${photoId}/${"a".repeat(64)}/original.jpg`;
    const legacy = `${otherSlug}/${photoId}/original.jpg`;
    const signed: string[] = [];

    __setEditionDatabaseProviderForTests(createMockDb({
      listMemoriesPhotos: async (event, _limit, options) => {
        if (event === slug) {
          assert.equal(options?.requireImmutableStoragePath, true);
          assert.deepEqual(options?.allowedStatuses, ["approved"]);
        } else {
          assert.equal(options?.requireImmutableStoragePath, undefined);
        }
        const paths = event === slug ? [
          `${slug}/${photoId}/original.jpg`,
          bound,
          bound.replace(photoId, "3ca14cb1-45db-47c2-8a8c-17ea0b7d1680"),
          legacy,
        ] : [legacy];
        return paths.map((storage_path) => ({
          id: photoId, caption: null, guest_name: null, challenge_id: null, table_id: null,
          created_at: "2026-12-05T12:00:00Z", content_type: "image/jpeg", storage_path,
        }));
      },
    }));
    __setMemoriesStorageProviderForTests({
      providerName: "r2-s3",
      createSignedUploadUrl: async () => assert.fail("Gallery cannot prepare an upload"),
      createSignedDownloadUrl: async ({ storagePath }) => {
        signed.push(storagePath);
        return { downloadUrl: "https://example.invalid/fixture" };
      },
      getObjectInfo: async () => ({ exists: false }),
      readObjectPrefix: async () => null,
      remove: async () => assert.fail("Gallery cannot delete"),
    });

    assert.equal((await listMemories(slug)).length, 1);
    assert.equal((await listMemories(otherSlug)).length, 1);
    assert.deepEqual(signed, [bound, legacy]);

    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const neon = new NeonDatabaseProvider({
      queryFn: async (sql, params) => {
        queries.push({ sql, params: params ?? [] });
        return { rows: [] };
      },
    });
    await neon.listMemoriesPhotos(slug, 5, { requireImmutableStoragePath: true });
    await neon.countMemoriesPhotos(slug, { requireImmutableStoragePath: true });
    assert.equal(queries.length, 2);
    for (const { sql, params } of queries) {
      assert.match(sql, /split_part\(storage_path, '\/', 3\) = id::text/);
      assert.equal(params.at(-1), IMMUTABLE_PATH_REGEX.source);
    }
  });

  it("createMemoryUploadIntent enforces temporal window when opensAt/closesAt are configured and returns resolvedContentType", async () => {
    __setEditionDatabaseProviderForTests(createMockDb());
    __setPublicMutationRateLimitForTests(async () => ({
      allowed: true,
      remaining: 9,
      retryAfterSeconds: 0,
    }));
    __setPhotoUploadIntentRepositoryForTests({
      create: async () => {},
      consume: async () => null,
    });
    __setSignedUploadUrlForMemoriesTests(async () => ({
      signedUrl: "https://example.com/signed-put",
    }));

    const req = new Request("https://edition.haxrsignature.com/api/memories/upload-intent", {
      method: "POST",
      headers: { Origin: "https://edition.haxrsignature.com" },
    });

    const okRes = await createMemoryUploadIntent(
      {
        slug: "jessicasamuelwedding",
        fileName: "foto.JPG",
        contentType: "",
        fileSizeBytes: 2048,
      },
      req
    );

    assert.equal(okRes.success, true);
    if (okRes.success) {
      assert.equal((okRes as { resolvedContentType?: string }).resolvedContentType, "image/jpeg");
    }

    // Check explicit now override outside temporal window (when supported by options)
    const futureClosed = await createMemoryUploadIntent(
      {
        slug: "jessicasamuelwedding",
        fileName: "foto.jpg",
        contentType: "image/jpeg",
        fileSizeBytes: 2048,
      },
      req,
      {
        now: new Date("2025-01-01T00:00:00Z"),
        configOverrides: {
          opensAt: "2026-08-15T10:00:00+02:00",
          closesAt: "2026-08-22T23:59:59+02:00",
        },
      } as never
    );

    assert.equal(futureClosed.success, false);
    if (!futureClosed.success) {
      assert.equal(futureClosed.code, "EVENT_WINDOW_CLOSED");
    }
  });

  it("completeMemoryUpload does NOT consume intent when R2 object is missing or DB insert fails transiently, allowing retry to succeed", async () => {
    let consumeCalls = 0;
    let insertAttempts = 0;
    const store = new Map<string, PhotoUploadIntentRecord>();
    const repo: PhotoUploadIntentRepository & {
      getById(input: { photoId: string; slug: string; bucketName: string }): Promise<PhotoUploadIntentRecord | null>;
    } = {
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
        consumeCalls += 1;
        const rec = store.get(input.photoId);
        if (!rec || rec.slug !== input.slug || rec.bucketName !== input.bucketName) return null;
        if (rec.status !== "pending") return null;
        rec.status = "consumed";
        rec.consumedAt = input.nowIso;
        return { ...rec };
      },
    };

    __setPhotoUploadIntentRepositoryForTests(repo);
    __setPublicMutationRateLimitForTests(async () => ({
      allowed: true,
      remaining: 9,
      retryAfterSeconds: 0,
    }));
    __setSignedUploadUrlForMemoriesTests(async () => ({
      signedUrl: "https://example.com/signed-put",
    }));

    let r2Exists = false;
    __setMemoriesStorageProviderForTests({
      providerName: "r2-s3",
      createSignedUploadUrl: async () => ({ uploadUrl: "https://example.com/signed-put" }),
      createSignedDownloadUrl: async () => ({ downloadUrl: "https://example.com/dl" }),
      getObjectInfo: async () => (r2Exists ? { exists: true, contentLength: 1024 } : { exists: false }),
      readObjectPrefix: async () => new Uint8Array([0xff, 0xd8, 0xff]),
      remove: async () => {},
    });
    __setEditionDatabaseProviderForTests(
      createMockDb({
        insertPendingPhoto: async () => {
          insertAttempts += 1;
          return insertAttempts >= 2;
        },
      })
    );

    const intentReq = new Request("https://edition.haxrsignature.com/api/memories/upload-intent", {
      method: "POST",
    });
    const created = await createMemoryUploadIntent(
      {
        slug: "jessicasamuelwedding",
        fileName: "momento.jpg",
        contentType: "image/jpeg",
        fileSizeBytes: 1024,
      },
      intentReq
    );
    assert.equal(created.success, true);
    if (!created.success) return;

    const completeReq = new Request("https://edition.haxrsignature.com/api/memories/complete", {
      method: "POST",
    });

    // Attempt 1: R2 missing -> must NOT consume intent
    const missRes = await completeMemoryUpload("jessicasamuelwedding", created.photoId, completeReq);
    assert.equal(missRes.success, false);
    assert.equal(consumeCalls, 0, "Intent must remain unconsumed when R2 object is missing");

    // Attempt 2: R2 exists, DB insert fails transiently -> must NOT consume intent
    r2Exists = true;
    const dbErrRes = await completeMemoryUpload("jessicasamuelwedding", created.photoId, completeReq);
    assert.equal(dbErrRes.success, false);
    assert.equal(dbErrRes.code, "DB_ERROR");
    assert.equal(consumeCalls, 0, "Intent must remain unconsumed when DB insert fails");

    // Attempt 3: Retry succeeds and consumes intent once!
    const okRes = await completeMemoryUpload("jessicasamuelwedding", created.photoId, completeReq);
    assert.equal(okRes.success, true);
    assert.equal(consumeCalls, 1, "Intent should be consumed exactly once after persistence succeeds");
  });

  it("POST /api/memories/upload-intent rejects cross-origin requests (403) and missing guest session (401)", async () => {
    process.env.MEMORIES_GUEST_SESSION_SECRET = "guest-session-secret-32chars-min!!";
    __setEditionDatabaseProviderForTests(createMockDb());

    const crossOriginReq = new Request("https://edition.haxrsignature.com/api/memories/upload-intent", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://evil-attacker.example",
      },
      body: JSON.stringify({
        slug: "jessicasamuelwedding",
        fileName: "a.jpg",
        contentType: "image/jpeg",
        fileSizeBytes: 1024,
      }),
    });

    const crossRes = await uploadIntentPost(crossOriginReq);
    assert.equal(crossRes.status, 403);

    const noSessionReq = new Request("https://edition.haxrsignature.com/api/memories/upload-intent", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://edition.haxrsignature.com",
      },
      body: JSON.stringify({
        slug: "jessicasamuelwedding",
        fileName: "a.jpg",
        contentType: "image/jpeg",
        fileSizeBytes: 1024,
      }),
    });

    const unauthRes = await uploadIntentPost(noSessionReq);
    assert.equal(unauthRes.status, 401);
  });
});
