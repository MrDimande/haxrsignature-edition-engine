import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { GET } from "../../app/api/gifts/aylla/family-portrait/route";

describe("Aylla family portrait delivery", () => {
  const keys = [
    "VERCEL_ENV",
    "NEXT_PUBLIC_AYLLA_FAMILY_PORTRAIT_ENABLED",
    "CLOUDFLARE_R2_ACCESS_KEY_ID",
    "CLOUDFLARE_R2_SECRET_ACCESS_KEY",
    "CLOUDFLARE_R2_ENDPOINT",
    "CLOUDFLARE_R2_BUCKET_NAME",
  ] as const;
  const initial = Object.fromEntries(keys.map((key) => [key, process.env[key]]));

  afterEach(() => {
    for (const key of keys) {
      if (initial[key] === undefined) delete process.env[key];
      else process.env[key] = initial[key];
    }
  });

  it("does not issue a signed redirect on Preview even with the flag enabled", async () => {
    process.env.VERCEL_ENV = "preview";
    process.env.NEXT_PUBLIC_AYLLA_FAMILY_PORTRAIT_ENABLED = "true";

    const response = await GET();
    assert.equal(response.status, 404);
    assert.equal(response.headers.get("location"), null);
  });

  it("signs only the approved object in production and makes the redirect non-cacheable", async () => {
    process.env.VERCEL_ENV = "production";
    process.env.NEXT_PUBLIC_AYLLA_FAMILY_PORTRAIT_ENABLED = "true";
    process.env.CLOUDFLARE_R2_ACCESS_KEY_ID = "test-not-a-real-key";
    process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY = "test-not-a-real-secret";
    process.env.CLOUDFLARE_R2_ENDPOINT = "https://example.r2.cloudflarestorage.com";
    process.env.CLOUDFLARE_R2_BUCKET_NAME = "unused-default-bucket";

    const response = await GET();
    assert.equal(response.status, 307);
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    const location = new URL(response.headers.get("location")!);
    assert.equal(location.origin, "https://example.r2.cloudflarestorage.com");
    assert.equal(
      location.pathname,
      "/haxr-private-uploads/baby-aylla-family-portrait/a0f6b5a9-4d8c-4501-81b6-52929fa9da38/original.webp",
    );
    assert.equal(location.searchParams.get("X-Amz-Expires"), "300");
  });
});
