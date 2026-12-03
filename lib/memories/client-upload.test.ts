import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { test } from "node:test";
import { uploadMemoryClient } from "./client-upload";
import { IMMUTABLE_MEMORY_SLUG } from "./storage/path-security";

test("reconciles interrupted PUT and confirmation with the same intent", async (t) => {
  const bytes = new Uint8Array([0xff, 0xd8, 0xff]);
  const file = new File([bytes], "synthetic.jpg", { type: "image/jpeg" });
  const photoId = "67a29bbd-6840-43c8-8b8e-31865023bf51";
  const uploadUrl = "https://example.invalid/upload";
  let intents = 0;
  let puts = 0;
  let completions = 0;

  t.mock.method(globalThis, "fetch", async (url: string, request?: RequestInit) => {
    switch (url) {
      case "/api/memories/session":
        return new Response(null, { status: 200 });
      case "/api/memories/upload-intent": {
        intents += 1;
        const body = JSON.parse(String(request?.body));
        assert.equal(body.sha256, createHash("sha256").update(bytes).digest("hex"));
        return Response.json({
          success: true,
          photoId,
          uploadUrl,
          ifNoneMatch: "*",
          resolvedContentType: "image/jpeg",
        });
      }
      case uploadUrl:
        puts += 1;
        assert.equal(request?.method, "PUT");
        assert.equal(new Headers(request?.headers).get("If-None-Match"), "*");
        assert.equal(request?.body, file);
        if (puts === 1) throw new TypeError("Synthetic interrupted PUT response");
        return new Response(null, { status: 412 });
      case "/api/memories/complete": {
        completions += 1;
        assert.equal(JSON.parse(String(request?.body)).photoId, photoId);
        if (completions === 1) throw new TypeError("Synthetic interrupted confirmation response");
        return Response.json({ success: true, moderationRequired: true });
      }
      default:
        return assert.fail("Unexpected request in the synthetic upload");
    }
  });

  const outcome = await uploadMemoryClient({ slug: IMMUTABLE_MEMORY_SLUG, file });
  assert.equal(outcome.status, "confirmed");
  assert.equal(intents, 1);
  assert.equal(puts, 2);
  assert.equal(completions, 2);
});
