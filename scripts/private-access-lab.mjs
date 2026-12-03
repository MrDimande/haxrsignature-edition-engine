import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import pg from "pg";
import { createPrivateEditionAccess, privateEditionSchedule } from "../lib/memories/private-access.ts";
import { normalizeNeonConnectionString } from "../lib/db/neon-client.ts";

const url = new URL(process.env.PRIVATE_ACCESS_LAB_URL ?? "postgresql://invalid");
if (process.env.PRIVATE_ACCESS_LOOPBACK === "1") { assert.equal(url.hostname, "127.0.0.1"); } else assert.match(url.hostname, /^ep-cool-butterfly-bel7hcb8(?:-pooler)?\.c-[0-9]+\.[a-z0-9-]+\.aws\.neon\.tech$/);
assert.equal(url.pathname, "/plus_memories_lab");
assert.equal(url.username, "haxr_memories_lab_runtime");
const db = new pg.Client({ connectionString: normalizeNeonConnectionString(url.href), ssl: process.env.PRIVATE_ACCESS_LOOPBACK === "1" ? false : { rejectUnauthorized: true } });
let stage = "connect";
try {
  await db.connect();
  await db.query("BEGIN");
  stage = "verify lab identity";
  const identity = await db.query("SELECT current_database() AS db, current_user AS role");
  assert.deepEqual(identity.rows, [{ db: "plus_memories_lab", role: "haxr_memories_lab_runtime" }]);
  stage = "temporary schema";
  const schema = await readFile(new URL("../docs/plus-memories/30-private-access-lab.sql", import.meta.url), "utf8");
  if (process.env.PRIVATE_ACCESS_LOOPBACK === "1") { await db.query(schema.split("ALTER TABLE")[0].replaceAll("public.memories_private_access", "memories_private_access").replace("CREATE TABLE", "CREATE TEMP TABLE")); }
  const access = createPrivateEditionAccess(db);
  const event = "neidyejosewedding";
  const guestId = randomUUID();
  const open = new Date(Date.now() - 86_400_000);
  const future = new Date(Date.now() + 86_400_000);
  const closed = new Date(Date.now() - 15 * 86_400_000);
  const issue = (role, id = randomUUID()) => access.issue(event, id, role, future);

  if (process.env.PRIVATE_ACCESS_LOOPBACK !== "1") {
    stage = "cross-event RLS insert rejection";
    await db.query("SAVEPOINT cross_event");
    await assert.rejects(
      access.issue("another-event", randomUUID(), "guest", future),
      { code: "42501" },
    );
    await db.query("ROLLBACK TO SAVEPOINT cross_event");
  }

  stage = "redemption and event scope";
  const invitation = await issue("guest", guestId);
  assert.equal(await access.redeem("another-event", invitation), null);
  assert.equal(await access.redeem(event, "A".repeat(43)), null);
  const guest = await access.redeem(event, invitation);
  assert.ok(guest);
  assert.equal(await access.redeem(event, invitation), null);
  const expired = await access.issue(event, randomUUID(), "guest", closed);
  assert.equal(await access.redeem(event, expired), null);

  stage = "role matrix and lifecycle";
  assert.deepEqual(await access.authorize(event, guest.session, "submit", open), { participantId: guestId });
  for (const time of [null, future, closed]) {
    assert.equal(await access.authorize(event, guest.session, "submit", time), null);
  }
  assert.equal(await access.authorize(event, guest.session, "view-album", open), null);
  assert.equal(await access.authorize("another-event", guest.session, "submit", open), null);
  const host = await access.redeem(event, await issue("host"));
  const operator = await access.redeem(event, await issue("operator"));
  assert.ok(await access.authorize(event, host.session, "view-album", open));
  assert.equal(await access.authorize(event, host.session, "moderate", open), null);
  assert.ok(await access.authorize(event, operator.session, "moderate", open));
  const schedule = privateEditionSchedule(open);
  assert.equal(schedule.closesAt - open, 14 * 86_400_000);
  assert.equal(schedule.retainUntil - schedule.closesAt, 90 * 86_400_000);

  stage = "expiry and revocation";
  await db.query("UPDATE memories_private_access SET consumed_at = now() - interval '2 days', session_expires_at = now() - interval '1 day' WHERE role = 'host'");
  assert.equal(await access.authorize(event, host.session, "view-album", open), null);
  await access.revoke(event, guestId);
  assert.equal(await access.authorize(event, guest.session, "submit", open), null);
  stage = "rollback";
  await db.query("ROLLBACK");
  console.log("Private Edition PostgreSQL lab PASS");
} catch (error) {
  console.error("Private Edition PostgreSQL lab FAIL", stage, error?.code ?? "");
  process.exitCode = 1;
} finally {
  await db.end();
}
