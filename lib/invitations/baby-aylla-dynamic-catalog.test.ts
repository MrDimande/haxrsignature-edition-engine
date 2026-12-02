import assert from "node:assert/strict";
import test from "node:test";
import { GET } from "../../app/api/gifts/aylla/catalog/route";
import { isAyllaEditionRegistryOperational } from "../aylla/gifts/test-activation";

test("opens public reservations only in production with the dynamic catalogue enabled", (t) => {
  const activation = "HAXR_AYLLA_GIFT_PUBLIC_RESERVATIONS_ENABLED";
  const catalogue = "HAXR_GIFT_CATALOG_V3_ENABLED";
  const keys = [activation, catalogue, "VERCEL_ENV", "HAXR_AYLLA_GIFT_STAGING_TEST_ACTIVATION"];
  const original = keys.map((key) => [key, process.env[key]] as const);
  t.after(() => {
    for (const [key, value] of original) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  process.env.HAXR_AYLLA_GIFT_STAGING_TEST_ACTIVATION = "false";
  process.env[activation] = "true";
  process.env[catalogue] = "true";
  process.env.VERCEL_ENV = "preview";
  assert.equal(isAyllaEditionRegistryOperational(), false);

  process.env.VERCEL_ENV = "production";
  process.env[catalogue] = "false";
  assert.equal(isAyllaEditionRegistryOperational(), false);

  process.env[catalogue] = "true";
  delete process.env[activation];
  assert.equal(isAyllaEditionRegistryOperational(), false);

  process.env[activation] = "true";
  assert.equal(isAyllaEditionRegistryOperational(), true);
});

test("uses published Core metadata for a new item with the reservation functionality closed", async (t) => {
  const envNames = ["HAXR_GIFT_CATALOG_V3_ENABLED", "HAXR_CORE_API_BASE_URL", "HAXR_AYLLA_GIFT_PROXY_SECRET"];
  const original = new Map(envNames.map((name) => [name, process.env[name]]));
  t.after(() => {
    for (const [name, value] of original) if (value === undefined) delete process.env[name]; else process.env[name] = value;
  });
  process.env.HAXR_GIFT_CATALOG_V3_ENABLED = "true";
  process.env.HAXR_CORE_API_BASE_URL = "http://core.test";
  process.env.HAXR_AYLLA_GIFT_PROXY_SECRET = "synthetic-catalog-test";
  t.mock.method(globalThis, "fetch", async (_url: RequestInfo | URL, init: RequestInit) => {
    assert.deepEqual(JSON.parse(String(init.body)), { editorialOnly: true });
    return Response.json({
      registryEnabled: true, items: [{ itemId: "new-lab-book", reservable: true }],
      catalog: {
        categories: [{ id: "revision-books", title: "Livros", lead: "" }],
        items: [{ id: "new-lab-book", categoryId: "revision-books", name: "Livro sintético", description: "", imageUrl: null, imageAlt: "" }],
      },
    });
  });
  const response = await GET(new Request("http://localhost/api/gifts/aylla/catalog", {
    headers: { cookie: "haxr_aylla_guest_session=synthetic-session" },
  }));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.registryEnabled, false);
  assert.equal(body.editorialItems[0].id, "new-lab-book");
  assert.equal(body.editorialItems[0].category, "revision-books");
  assert.equal(body.categories[0].title, "Livros");
  assert.deepEqual(body.inventoryItems, []);
  assert.deepEqual(body.myReservations, []);
});

test("sends Vercel protection bypass header only in Preview for vercel.app Core hosts", async (t) => {
  const envNames = [
    "HAXR_GIFT_CATALOG_V3_ENABLED",
    "HAXR_CORE_API_BASE_URL",
    "HAXR_AYLLA_GIFT_PROXY_SECRET",
    "HAXR_CORE_VERCEL_BYPASS_SECRET",
    "VERCEL_ENV",
  ];
  const original = new Map(envNames.map((name) => [name, process.env[name]]));
  t.after(() => {
    for (const [name, value] of original) if (value === undefined) delete process.env[name]; else process.env[name] = value;
  });
  process.env.HAXR_GIFT_CATALOG_V3_ENABLED = "true";
  process.env.HAXR_CORE_API_BASE_URL = "https://core-preview-example.vercel.app";
  process.env.HAXR_AYLLA_GIFT_PROXY_SECRET = "synthetic-catalog-test";
  process.env.HAXR_CORE_VERCEL_BYPASS_SECRET = "synthetic-bypass-token";
  process.env.VERCEL_ENV = "preview";

  const seenBypass: (string | null)[] = [];
  t.mock.method(globalThis, "fetch", async (_url: RequestInfo | URL, init: RequestInit) => {
    seenBypass.push(new Headers(init.headers).get("x-vercel-protection-bypass"));
    return Response.json({ registryEnabled: false, items: [], catalog: { categories: [], items: [] } });
  });

  const previewResponse = await GET(new Request("http://localhost/api/gifts/aylla/catalog"));
  assert.equal(previewResponse.status, 200);

  process.env.VERCEL_ENV = "production";
  const prodResponse = await GET(new Request("http://localhost/api/gifts/aylla/catalog"));
  assert.equal(prodResponse.status, 200);

  assert.deepEqual(seenBypass, ["synthetic-bypass-token", null]);
});
