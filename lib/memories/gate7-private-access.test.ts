import { test } from "node:test";
import assert from "node:assert/strict";
import { POST as session } from "../../app/api/memories/session/route";
import { GET as gallery } from "../../app/api/memories/route";
import { POST as intent } from "../../app/api/memories/upload-intent/route";
import { POST as complete } from "../../app/api/memories/complete/route";
import { issueMemoriesGuestSessionToken, getMemoriesGuestCookieName } from "./guest-session";

const origin = "http://127.0.0.1:3205";
const slug = "neidyejosewedding";

test("general QR and invitation alias cannot issue an individual Neidy session", async () => {
  for (const identifier of [slug, "neidy-jose"]) {
    const r = await session(new Request(origin + "/api/memories/session", {
      method: "POST", headers: { Origin: origin }, body: JSON.stringify({ slug: identifier }),
    }));
    assert.equal(r.status, 403);
    assert.equal(r.headers.get("set-cookie"), null);
    assert.match(r.headers.get("cache-control") ?? "", /no-store/);
  }
});

test("a previously valid event cookie cannot open Neidy gallery or upload routes", async (t) => {
  const previous = process.env.MEMORIES_GUEST_SESSION_SECRET;
  t.after(() => {
    if (previous === undefined) delete process.env.MEMORIES_GUEST_SESSION_SECRET;
    else process.env.MEMORIES_GUEST_SESSION_SECRET = previous;
  });
  process.env.MEMORIES_GUEST_SESSION_SECRET = "gate7-synthetic-session-secret-only";
  const prior = issueMemoriesGuestSessionToken(slug);
  assert.ok(prior.ok);
  const headers = { Origin: origin, Cookie: getMemoriesGuestCookieName(slug) + "=" + prior.token };
  const responses = await Promise.all([
    gallery(new Request(origin + "/api/memories?slug=" + slug, { headers })),
    intent(new Request(origin + "/api/memories/upload-intent", {
      method: "POST", headers, body: JSON.stringify({ slug, fileName: "fixture.jpg", fileSizeBytes: 10, contentType: "image/jpeg" }),
    })),
    complete(new Request(origin + "/api/memories/complete", {
      method: "POST", headers, body: JSON.stringify({ slug, photoId: "00000000-0000-4000-8000-000000000701" }),
    })),
  ]);
  for (const r of responses) {
    assert.equal(r.status, 403);
    assert.equal((await r.json()).code, "PRIVATE_ACCESS_PENDING");
  }
});
