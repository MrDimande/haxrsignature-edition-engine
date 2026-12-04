import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { createPrivateEditionAccess } from "./private-access";
import { privateLabAccess } from "./private-lab";

function mockPrivateDb() {
  const rows: Array<{
    event_slug: string;
    participant_id: string;
    role: "guest" | "host" | "operator";
    invitation_digest: string;
    invitation_expires_at: Date;
    consumed_at: Date | null;
    session_digest: string | null;
    session_expires_at: Date | null;
    revoked_at: Date | null;
  }> = [];

  const db = {
    async query(sql: string, params: unknown[] = []) {
      const now = new Date();
      if (sql.includes("INSERT INTO memories_private_access")) {
        rows.push({
          event_slug: String(params[0]),
          participant_id: String(params[1]),
          role: params[2] as "guest" | "host" | "operator",
          invitation_digest: String(params[3]),
          invitation_expires_at: new Date(params[4] as string | Date),
          consumed_at: null,
          session_digest: null,
          session_expires_at: null,
          revoked_at: null,
        });
        return { rows: [] };
      }

      if (sql.includes("UPDATE memories_private_access") && sql.includes("RETURNING session_expires_at")) {
        const [eventSlug, invDigest, sessDigest, hours] = params as [string, string, string, number];
        const hit = rows.find(
          (r) =>
            r.event_slug === eventSlug &&
            r.invitation_digest === invDigest &&
            r.consumed_at === null &&
            r.revoked_at === null &&
            r.invitation_expires_at > now,
        );
        if (!hit) return { rows: [] };
        hit.consumed_at = now;
        hit.session_digest = sessDigest;
        hit.session_expires_at = new Date(now.getTime() + hours * 3600_000);
        return { rows: [{ session_expires_at: hit.session_expires_at }] };
      }

      if (sql.includes("SELECT consumed_at, revoked_at")) {
        const [eventSlug, invDigest] = params as [string, string];
        const hit = rows.find((r) => r.event_slug === eventSlug && r.invitation_digest === invDigest);
        return {
          rows: hit
            ? [{
                consumed_at: hit.consumed_at,
                revoked_at: hit.revoked_at,
                is_expired: hit.invitation_expires_at <= now,
              }]
            : [],
        };
      }

      if (sql.includes("SELECT participant_id, role, revoked_at, session_expires_at")) {
        const [eventSlug, sessDigest, action, opensAt, closesAt] = params as [
          string,
          string,
          string,
          Date | null,
          Date | null,
        ];
        const hit = rows.find((r) => r.event_slug === eventSlug && r.session_digest === sessDigest);
        if (!hit) return { rows: [] };
        const opens = opensAt ? new Date(opensAt) : null;
        const closes = closesAt ? new Date(closesAt) : null;
        return {
          rows: [{
            participant_id: hit.participant_id,
            role: hit.role,
            revoked_at: hit.revoked_at,
            session_expires_at: hit.session_expires_at!,
            is_expired: (hit.session_expires_at ?? now) <= now,
            before_window: action === "submit" && (!opens || now < opens),
            after_window: action === "submit" && (!closes || now >= closes),
          }],
        };
      }

      if (sql.includes("SET revoked_at = statement_timestamp()")) {
        const [eventSlug, participantId] = params as [string, string];
        for (const r of rows) {
          if (r.event_slug === eventSlug && r.participant_id === participantId && r.revoked_at === null) {
            r.revoked_at = now;
          }
        }
        return { rows: [] };
      }

      throw new Error("Unexpected query in mockPrivateDb: " + sql);
    },
  };

  return { access: createPrivateEditionAccess(db as never), rows };
}

test("redeemDetailed distinguishes invalid, consumed, expired and revoked credentials", async () => {
  const { access, rows } = mockPrivateDb();
  const slug = "neidyejosewedding";
  const future = new Date(Date.now() + 86_400_000);
  const past = new Date(Date.now() - 60_000);

  assert.deepEqual(await access.redeemDetailed(slug, "short"), { ok: false, reason: "invalid" });
  assert.deepEqual(await access.redeemDetailed(slug, "A".repeat(43)), { ok: false, reason: "invalid" });

  const guestToken = await access.issue(slug, randomUUID(), "guest", future);
  const redeemed = await access.redeemDetailed(slug, guestToken);
  assert.equal(redeemed.ok, true);
  assert.deepEqual(await access.redeemDetailed(slug, guestToken), { ok: false, reason: "consumed" });

  const expiredToken = await access.issue(slug, randomUUID(), "guest", past);
  assert.deepEqual(await access.redeemDetailed(slug, expiredToken), { ok: false, reason: "expired" });

  const revokedUser = randomUUID();
  const revokedToken = await access.issue(slug, revokedUser, "guest", future);
  await access.revoke(slug, revokedUser);
  assert.deepEqual(await access.redeemDetailed(slug, revokedToken), { ok: false, reason: "revoked" });

  // Validate session expiry/revocation/denied/window states via authorizeDetailed
  if (!redeemed.ok) assert.fail("expected redeemed session");
  const open = new Date(Date.now() - 3600_000);
  const futureOpen = new Date(Date.now() + 3600_000);
  const closedOpen = new Date(Date.now() - 15 * 86_400_000);

  assert.equal((await access.authorizeDetailed(slug, "", "submit", open)).ok, false);
  assert.deepEqual(await access.authorizeDetailed(slug, "B".repeat(43), "submit", open), { ok: false, reason: "invalid" });
  assert.equal((await access.authorizeDetailed(slug, redeemed.session, "submit", open)).ok, true);
  assert.deepEqual(await access.authorizeDetailed(slug, redeemed.session, "submit", futureOpen), { ok: false, reason: "window_before" });
  assert.deepEqual(await access.authorizeDetailed(slug, redeemed.session, "submit", closedOpen), { ok: false, reason: "window_after" });
  assert.deepEqual(await access.authorizeDetailed(slug, redeemed.session, "view-album", open), { ok: false, reason: "denied" });

  // Simulate session revocation
  rows[0].revoked_at = new Date();
  assert.deepEqual(await access.authorizeDetailed(slug, redeemed.session, "submit", open), { ok: false, reason: "revoked" });

  // Simulate host session expiry
  const hostToken = await access.issue(slug, randomUUID(), "host", future);
  const hostSess = await access.redeemDetailed(slug, hostToken);
  if (!hostSess.ok) assert.fail("expected host session");
  assert.deepEqual(await access.authorizeDetailed(slug, hostSess.session, "submit", open), { ok: false, reason: "denied" });
  const hostRow = rows.find((r) => r.role === "host")!;
  hostRow.session_expires_at = new Date(Date.now() - 1000);
  assert.deepEqual(await access.authorizeDetailed(slug, hostSess.session, "view-album", open), { ok: false, reason: "expired" });
  assert.ok(createHash("sha256").update("ok").digest("hex"));
});

test("privateLabAccess permits only pinned loopback or allowlisted *.vercel.app preview and fails closed in production", (t) => {
  const keys = [
    "MEMORIES_PRIVATE_LAB",
    "MEMORIES_PRIVATE_LAB_ALLOW_PREVIEW",
    "VERCEL",
    "VERCEL_ENV",
    "VERCEL_URL",
    "VERCEL_BRANCH_URL",
    "MEMORIES_PRIVATE_PREVIEW_HOSTS",
    "DATABASE_PROVIDER",
    "STORAGE_PROVIDER",
    "CLOUDFLARE_R2_ENDPOINT",
    "CLOUDFLARE_R2_BUCKET_NAME",
    "DATABASE_URL",
  ] as const;
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  t.after(() => {
    for (const k of keys) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  });

  process.env.MEMORIES_PRIVATE_LAB = "1";
  process.env.MEMORIES_PRIVATE_LAB_ALLOW_PREVIEW = "1";
  process.env.DATABASE_PROVIDER = "neon";
  process.env.STORAGE_PROVIDER = "r2-s3";
  process.env.CLOUDFLARE_R2_ENDPOINT = "https://358ad837bbe4517978bda64028c54ef5.r2.cloudflarestorage.com";
  process.env.CLOUDFLARE_R2_BUCKET_NAME = "haxr-plus-memories-lab";
  process.env.DATABASE_URL = "postgres://haxr_memories_lab_runtime:pw@ep-cool-butterfly-bel7hcb8.c-9.us-east-2.aws.neon.tech/plus_memories_lab?sslmode=require";
  process.env.VERCEL = "1";
  process.env.VERCEL_URL = "projecto-haxrsignature-edition-preview123.vercel.app";

  process.env.VERCEL_ENV = "production";
  assert.equal(privateLabAccess(new Request("https://edition.haxrsignature.com")), null);
  assert.equal(privateLabAccess(new Request("https://projecto-haxrsignature-edition-preview123.vercel.app")), null);

  process.env.VERCEL_ENV = "preview";
  assert.equal(privateLabAccess(new Request("https://edition.haxrsignature.com")), null);
  assert.equal(privateLabAccess(new Request("https://other-unlisted-preview.vercel.app")), null);
  assert.ok(privateLabAccess(new Request("https://projecto-haxrsignature-edition-preview123.vercel.app")));

  process.env.MEMORIES_PRIVATE_LAB_ALLOW_PREVIEW = "0";
  assert.equal(privateLabAccess(new Request("https://projecto-haxrsignature-edition-preview123.vercel.app")), null);
});
