import assert from "node:assert/strict";
import test from "node:test";
import { GET } from "../../app/api/gifts/aylla/catalog/route";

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
