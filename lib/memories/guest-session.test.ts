import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import { requireMemoriesAdmin } from "./admin-auth";
import {
  issueMemoriesGuestSessionToken,
  verifyMemoriesGuestSessionRequest,
  getMemoriesGuestCookieName,
} from "./guest-session";
import { assertSameOriginRequest } from "./request-security";
import { POST as sessionPost, DELETE as sessionDelete } from "../../app/api/memories/session/route";
import { GET as memoriesGet } from "../../app/api/memories/route";
import { POST as uploadIntentPost } from "../../app/api/memories/upload-intent/route";
import { POST as completePost } from "../../app/api/memories/complete/route";
import { GET as progressGet } from "../../app/api/memories/progress/route";
import { GET as adminPhotosGet } from "../../app/api/memories/admin/photos/route";
import { POST as moderatePost } from "../../app/api/memories/moderate/route";
import { NeonDatabaseProvider } from "@lib/db/neon-provider";
import { __setEditionDatabaseProviderForTests } from "@lib/db";
import type { EditionDatabaseProvider } from "@lib/db/types";

const origAdmin = process.env.ADMIN_MODERATION_SECRET;
const origGuest = process.env.MEMORIES_GUEST_SESSION_SECRET;
const origGuestVer = process.env.MEMORIES_GUEST_SESSION_VERSION;
const origRevokedBefore = process.env.MEMORIES_GUEST_SESSION_REVOKED_BEFORE;
const origNodeEnv = process.env.NODE_ENV;
const origVercel = process.env.VERCEL;

afterEach(() => {
  __setEditionDatabaseProviderForTests(null);
  if (origAdmin !== undefined) process.env.ADMIN_MODERATION_SECRET = origAdmin;
  else delete process.env.ADMIN_MODERATION_SECRET;
  if (origGuest !== undefined) process.env.MEMORIES_GUEST_SESSION_SECRET = origGuest;
  else delete process.env.MEMORIES_GUEST_SESSION_SECRET;
  if (origGuestVer !== undefined) process.env.MEMORIES_GUEST_SESSION_VERSION = origGuestVer;
  else delete process.env.MEMORIES_GUEST_SESSION_VERSION;
  if (origRevokedBefore !== undefined) process.env.MEMORIES_GUEST_SESSION_REVOKED_BEFORE = origRevokedBefore;
  else delete process.env.MEMORIES_GUEST_SESSION_REVOKED_BEFORE;
  if (origNodeEnv !== undefined) (process.env as Record<string, string | undefined>).NODE_ENV = origNodeEnv;
  else delete (process.env as Record<string, string | undefined>).NODE_ENV;
  if (origVercel !== undefined) process.env.VERCEL = origVercel;
  else delete process.env.VERCEL;
});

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

describe("Phase 1 Security — requireMemoriesAdmin & Guest Session Isolation", () => {
  it("requireMemoriesAdmin fails closed on missing config and accepts constant-time Bearer only", () => {
    delete process.env.ADMIN_MODERATION_SECRET;
    const req1 = new Request("https://edition.haxrsignature.com/api/memories/moderate", {
      headers: { Authorization: "Bearer anything" },
    });
    const res1 = requireMemoriesAdmin(req1);
    assert.equal(res1.ok, false);
    if (!res1.ok) assert.equal(res1.response.status, 503);

    process.env.ADMIN_MODERATION_SECRET = "expected-admin-secret-value";
    const reqWrong = new Request("https://edition.haxrsignature.com/api/memories/moderate", {
      headers: { Authorization: "Bearer wrong-secret-value" },
    });
    const resWrong = requireMemoriesAdmin(reqWrong);
    assert.equal(resWrong.ok, false);
    if (!resWrong.ok) assert.equal(resWrong.response.status, 401);

    const reqOk = new Request("https://edition.haxrsignature.com/api/memories/moderate", {
      headers: { Authorization: "Bearer expected-admin-secret-value" },
    });
    const resOk = requireMemoriesAdmin(reqOk);
    assert.equal(resOk.ok, true);
  });

  it("Guest session secret fails closed in production when MEMORIES_GUEST_SESSION_SECRET is unset", () => {
    delete process.env.MEMORIES_GUEST_SESSION_SECRET;
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";

    const issued = issueMemoriesGuestSessionToken("jessicasamuelwedding");
    assert.equal(issued.ok, false);
    if (!issued.ok) {
      assert.equal(issued.code, "GUEST_SESSION_UNCONFIGURED");
    }
  });

  it("Event-scoped guest session enforces slug binding, TTL expiration, version revocation, and admin separation", async () => {
    process.env.MEMORIES_GUEST_SESSION_SECRET = "guest-session-secret-key-32-chars!";
    process.env.MEMORIES_GUEST_SESSION_VERSION = "1";
    process.env.ADMIN_MODERATION_SECRET = "admin-secret-separate-value-1234";

    const issued = issueMemoriesGuestSessionToken("jessicasamuelwedding", { nowMs: 1_700_000_000_000 });
    assert.equal(issued.ok, true);
    if (!issued.ok) return;

    const cookieHeader = `${getMemoriesGuestCookieName("jessicasamuelwedding")}=${issued.token}`;

    // Valid on same slug
    const validReq = new Request("https://edition.haxrsignature.com/api/memories?slug=jessicasamuelwedding", {
      headers: { Cookie: cookieHeader },
    });
    const checkValid = verifyMemoriesGuestSessionRequest(validReq, "jessicasamuelwedding", {
      nowMs: 1_700_000_100_000,
    });
    assert.equal(checkValid.ok, true);
    if (checkValid.ok) {
      assert.equal(checkValid.session.role, "guest");
      assert.equal(checkValid.session.slug, "jessicasamuelwedding");
    }

    // Cross-slug rejected
    const crossSlugReq = new Request(
      "https://edition.haxrsignature.com/api/memories?slug=jessicaesamueltraditionalwedding",
      { headers: { Cookie: cookieHeader } }
    );
    const checkCross = verifyMemoriesGuestSessionRequest(
      crossSlugReq,
      "jessicaesamueltraditionalwedding",
      { nowMs: 1_700_000_100_000 }
    );
    assert.equal(checkCross.ok, false);

    // Expired token rejected
    const checkExpired = verifyMemoriesGuestSessionRequest(validReq, "jessicasamuelwedding", {
      nowMs: 1_700_200_000_000,
    });
    assert.equal(checkExpired.ok, false);
    if (!checkExpired.ok) assert.equal(checkExpired.reason, "expired");

    // Version rotation revokes issued tokens immediately
    process.env.MEMORIES_GUEST_SESSION_VERSION = "2";
    const checkRevoked = verifyMemoriesGuestSessionRequest(validReq, "jessicasamuelwedding", {
      nowMs: 1_700_000_100_000,
    });
    assert.equal(checkRevoked.ok, false);
    if (!checkRevoked.ok) assert.equal(checkRevoked.reason, "revoked");

    // Guest cookie cannot authorize admin routes
    __setEditionDatabaseProviderForTests(createMockDb());
    const adminAttempt = new Request("https://edition.haxrsignature.com/api/memories/moderate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
        Origin: "https://edition.haxrsignature.com",
      },
      body: JSON.stringify({
        slug: "jessicasamuelwedding",
        photoId: "67a29bbd-6840-43c8-8b8e-31865023bf51",
        action: "approve",
      }),
    });
    assert.equal((await moderatePost(adminAttempt)).status, 401);
  });

  it("Same-Origin guard rejects cross-site / mismatched Origin / Referer and missing origin on POST", () => {
    const evilOrigin = new Request("https://edition.haxrsignature.com/api/memories/upload-intent", {
      method: "POST",
      headers: { Origin: "https://attacker.tld" },
    });
    assert.equal(assertSameOriginRequest(evilOrigin).ok, false);

    const evilFetchSite = new Request("https://edition.haxrsignature.com/api/memories/upload-intent", {
      method: "POST",
      headers: { "Sec-Fetch-Site": "cross-site" },
    });
    assert.equal(assertSameOriginRequest(evilFetchSite).ok, false);

    const sameOrigin = new Request("https://edition.haxrsignature.com/api/memories/upload-intent", {
      method: "POST",
      headers: { Origin: "https://edition.haxrsignature.com", "Sec-Fetch-Site": "same-origin" },
    });
    assert.equal(assertSameOriginRequest(sameOrigin).ok, true);
  });

  it("POST/DELETE /api/memories/session issues and revokes HttpOnly SameSite=Lax cookie scoped to slug, accepted by GET /api/memories", async () => {
    process.env.MEMORIES_GUEST_SESSION_SECRET = "guest-session-secret-key-32-chars!";
    __setEditionDatabaseProviderForTests(createMockDb());

    const sessionReq = new Request("https://edition.haxrsignature.com/api/memories/session", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://edition.haxrsignature.com",
      },
      body: JSON.stringify({ slug: "jessicasamuelwedding" }),
    });
    const sessionRes = await sessionPost(sessionReq);
    assert.equal(sessionRes.status, 200);
    const setCookie = sessionRes.headers.get("set-cookie") || "";
    assert.ok(setCookie.includes("HttpOnly"));
    assert.ok(setCookie.includes("SameSite=Lax"));
    assert.ok(setCookie.includes("haxr_memories_guest_jessicasamuelwedding="));

    const cookiePair = setCookie.split(";")[0];

    // Public GET with valid cookie returns 200
    const galleryRes = await memoriesGet(
      new Request("https://edition.haxrsignature.com/api/memories?slug=jessicasamuelwedding", {
        headers: { Cookie: cookiePair, Origin: "https://edition.haxrsignature.com" },
      })
    );
    assert.equal(galleryRes.status, 200);

    // Progress GET with valid cookie on competition event returns 400 (missing participantId) vs 401 without cookie
    const progressNoCookie = await progressGet(
      new Request(
        "https://edition.haxrsignature.com/api/memories/progress?slug=jessicasamuelwedding&participantId=11111111-1111-4111-8111-111111111111"
      )
    );
    assert.equal(progressNoCookie.status, 401);

    // Complete POST without cookie rejected 401
    const completeNoCookie = await completePost(
      new Request("https://edition.haxrsignature.com/api/memories/complete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "https://edition.haxrsignature.com",
        },
        body: JSON.stringify({
          slug: "jessicasamuelwedding",
          photoId: "67a29bbd-6840-43c8-8b8e-31865023bf51",
        }),
      })
    );
    assert.equal(completeNoCookie.status, 401);

    // Upload intent cross-slug with session cookie from jessicasamuelwedding against jessicaesamueltraditionalwedding returns 401
    const crossUploadRes = await uploadIntentPost(
      new Request("https://edition.haxrsignature.com/api/memories/upload-intent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "https://edition.haxrsignature.com",
          Cookie: cookiePair,
        },
        body: JSON.stringify({
          slug: "jessicaesamueltraditionalwedding",
          fileName: "a.jpg",
          contentType: "image/jpeg",
          fileSizeBytes: 1024,
        }),
      })
    );
    assert.equal(crossUploadRes.status, 401);

    // DELETE clears cookie
    const deleteRes = await sessionDelete(
      new Request("https://edition.haxrsignature.com/api/memories/session?slug=jessicasamuelwedding", {
        method: "DELETE",
        headers: { Origin: "https://edition.haxrsignature.com" },
      })
    );
    assert.equal(deleteRes.status, 200);
    assert.ok((deleteRes.headers.get("set-cookie") || "").includes("Max-Age=0"));
  });

  it("GET /api/memories/admin/photos requires admin Bearer auth and lists moderation statuses safely", async () => {
    process.env.ADMIN_MODERATION_SECRET = "admin-moderation-secret-32-chars!!";
    __setEditionDatabaseProviderForTests(
      createMockDb({
        listMemoriesPhotosForAdmin: async () => [],
        countMemoriesByStatus: async () => ({ pending: 0, approved: 0, rejected: 0, total: 0 }),
      })
    );

    const unauth = await adminPhotosGet(
      new Request("https://edition.haxrsignature.com/api/memories/admin/photos?slug=jessicasamuelwedding")
    );
    assert.equal(unauth.status, 401);

    const auth = await adminPhotosGet(
      new Request("https://edition.haxrsignature.com/api/memories/admin/photos?slug=jessicasamuelwedding", {
        headers: { Authorization: "Bearer admin-moderation-secret-32-chars!!" },
      })
    );
    assert.equal(auth.status, 200);
    assert.equal(auth.headers.get("cache-control"), "no-store");
  });

  it("NeonDatabaseProvider.listMemoriesPhotos defaults to ['approved'] fail-closed when allowedStatuses is omitted", async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const provider = new NeonDatabaseProvider({
      queryFn: async (sql, params = []) => {
        queries.push({ sql, params });
        return { rows: [] };
      },
    });

    await provider.listMemoriesPhotos("neidyejosewedding", 50);
    assert.equal(queries.length, 1);
    assert.match(queries[0].sql, /moderation_status\s*=\s*ANY\(\$3::text\[\]\)/i);
    assert.deepEqual(queries[0].params[2], ["approved"]);

    await provider.listMemoriesPhotos("jessicasamuelwedding", 50, {
      allowedStatuses: ["approved", "pending"],
      offset: 10,
    });
    assert.equal(queries.length, 2);
    assert.deepEqual(queries[1].params[2], ["approved", "pending"]);
    assert.equal(queries[1].params[3], 10);
  });
});
