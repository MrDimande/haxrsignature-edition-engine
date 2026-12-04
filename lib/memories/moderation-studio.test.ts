import { test } from "node:test";
import assert from "node:assert/strict";
import { NeonDatabaseProvider } from "@lib/db/neon-provider";
import type { AdminMemoryPhotoRow, MemoryModerationTransition } from "@lib/db/types";
import { getModerationStudio, postModerationStudio, STUDIO_EVENT } from "./moderation-studio";
import type { MemoriesStorageProvider } from "./storage/types";

const id = "00000000-0000-4000-8000-000000000001";
const sha256 = "a".repeat(64);
const immutablePath = `${STUDIO_EVENT}/immutable/${id}/${sha256}/original.mp4`;
const fakeSecret = "synthetic-studio-auth";
const upstreamUrl = "https://storage.invalid/video?signature=synthetic";
const url = "http://localhost/api/memories/admin/studio";

function get(query = "", authorized = true, headers?: HeadersInit) {
  const allHeaders = new Headers(headers);
  if (authorized) allHeaders.set("authorization", `Bearer ${fakeSecret}`);
  return new Request(url + query, { headers: allHeaders });
}

function post(action: string, identity = sha256, options?: { slug?: string; reviewed?: boolean }) {
  const body = new URLSearchParams({ id, action, identity });
  if (options?.reviewed !== false) body.set("reviewed", "yes");
  const query = options?.slug ? `?slug=${options.slug}` : "";
  return new Request(url + query, {
    method: "POST",
    headers: { authorization: `Bearer ${fakeSecret}` },
    body,
  });
}

function harness(options?: { race?: boolean; legacy?: boolean; missing?: boolean }) {
  const row: AdminMemoryPhotoRow = {
    id,
    storage_path: options?.legacy ? `${STUDIO_EVENT}/${id}/original.mp4` : immutablePath,
    created_at: "2026-12-05T08:00:00.000Z",
    original_filename: "<script>synthetic.mp4</script>",
    content_type: "video/mp4",
    file_size_bytes: 8,
    moderation_status: "pending",
    table_id: null,
    challenge_id: null,
    guest_name: null,
    participant_id: null,
    caption: "synthetic",
  };

  const statements: { sql: string; params?: unknown[] }[] = [];
  const audit: Record<string, string>[] = [];
  const db = new NeonDatabaseProvider({
    queryFn: async (sql, params) => {
      statements.push({ sql, params });
      assert.equal(params?.[0], STUDIO_EVENT);
      if (sql.includes("SET moderation_status")) {
        if (options?.race || !params || params[2] !== row.storage_path || params[3] !== row.moderation_status) return { rows: [] };
        row.moderation_status = params[4] as MemoryModerationTransition["status"];
        return { rows: [{ id }] };
      }
      if (sql.includes("GROUP BY")) return { rows: [{ moderation_status: row.moderation_status, count: 10 }] };
      if (sql.includes("AND id =")) return { rows: options?.missing ? [] : [{ ...row }] };
      return { rows: [{ ...row }] };
    },
  });

  let storageReads = 0;
  const storage = {
    createSignedDownloadUrl: async (args: { storagePath: string; expiresInSeconds: number }) => {
      assert.equal(args.storagePath, immutablePath);
      storageReads++;
      return { downloadUrl: upstreamUrl };
    },
  } as MemoriesStorageProvider;

  const dependencies = {
    getDatabase: () => db,
    getStorage: () => storage,
    audit: (entry: Record<string, string>) => audit.push(entry),
    fetch: (async (input, init) => {
      assert.equal(input, upstreamUrl);
      assert.equal(init?.redirect, "error");
      assert.equal(new Headers(init?.headers).get("range"), "bytes=0-3");
      return new Response(new Uint8Array([1, 2, 3, 4]), {
        status: 206,
        headers: { "content-range": "bytes 0-3/8", "content-length": "4" },
      });
    }) as typeof fetch,
  };
  return { dependencies, row, statements, audit, storageReads: () => storageReads };
}

test("Moderation Studio access, isolation and identity", async (context) => {
  const previousSecret = process.env.ADMIN_MODERATION_SECRET;
  process.env.ADMIN_MODERATION_SECRET = fakeSecret;
  context.after(() => {
    if (previousSecret === undefined) delete process.env.ADMIN_MODERATION_SECRET;
    else process.env.ADMIN_MODERATION_SECRET = previousSecret;
  });

  await context.test("fails closed before any IO without service authentication or outside the event", async () => {
    const { dependencies, statements, storageReads } = harness();
    const preview = `?preview=${id}&identity=${sha256}`;
    const unauthenticated = await getModerationStudio(get(preview, false), dependencies);
    assert.equal(unauthenticated.status, 401);
    assert.match(unauthenticated.headers.get("cache-control") ?? "", /no-store/);
    assert.equal((await getModerationStudio(get(`${preview}&slug=foreign`), dependencies)).status, 404);
    assert.equal((await getModerationStudio(get("?slug=foreign"), dependencies)).status, 404);
    assert.equal((await postModerationStudio(post("approve", sha256, { slug: "foreign" }), dependencies)).status, 404);
    assert.equal((await postModerationStudio(new Request(url, { method: "POST" }), dependencies)).status, 401);
    assert.equal(storageReads(), 0);
    assert.equal(statements.length, 0);
  });

  await context.test("escapes submitted metadata, paginates with event scope and keeps credentials server-side", async () => {
    const { dependencies, statements, storageReads } = harness();
    const response = await getModerationStudio(get(`?review=${id}&page=2`), dependencies);
    const html = await response.text();
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control") ?? "", /private, no-store/);
    assert.match(response.headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/);
    assert.match(html, /Página 2 de 2/);
    assert.match(html, /&lt;script&gt;synthetic.mp4/);
    assert.match(html, /<video controls/);
    assert.match(html, /name="identity" value="a{64}"/);
    assert.ok(!html.includes(fakeSecret) && !html.includes(upstreamUrl));
    assert.deepEqual(statements.find(({ sql }) => sql.includes("OFFSET"))?.params, [STUDIO_EVENT, ["pending"], 8, 8]);
    assert.equal(storageReads(), 0);
  });

  await context.test("streams protected video ranges and rejects stale preview identity", async () => {
    const { dependencies, storageReads } = harness();
    const range = { Range: "bytes=0-3" };
    const replacement = "b".repeat(64);
    assert.equal((await getModerationStudio(get(`?preview=${id}&identity=${replacement}`, true, range), dependencies)).status, 404);
    assert.equal(storageReads(), 0);
    const response = await getModerationStudio(get(`?preview=${id}&identity=${sha256}`, true, range), dependencies);
    assert.equal(response.status, 206);
    assert.equal(response.headers.get("content-range"), "bytes 0-3/8");
    assert.equal(response.headers.get("content-type"), "video/mp4");
    assert.equal(response.headers.get("location"), null);
    assert.deepEqual(new Uint8Array(await response.arrayBuffer()), new Uint8Array([1, 2, 3, 4]));

    const invalid = await getModerationStudio(get(`?preview=${id}&identity=${sha256}`, true, { Range: "bytes=0-1,2-3" }), dependencies);
    assert.equal(invalid.status, 416);
    assert.equal(storageReads(), 1);
  });

  await context.test("serves a protected photo with only safe response headers and no redirect", async () => {
    const { dependencies, row } = harness();
    row.content_type = "image/jpeg";
    row.storage_path = immutablePath.replace("original.mp4", "original.jpg");
    const photoBytes = new Uint8Array([255, 216, 255, 224, 0, 2, 255, 217]);
    const response = await getModerationStudio(get(`?preview=${id}&identity=${sha256}`), {
      ...dependencies,
      getStorage: () => ({
        createSignedDownloadUrl: async (args: { storagePath: string }) => {
          assert.equal(args.storagePath, row.storage_path);
          return { downloadUrl: upstreamUrl };
        },
      }),
      fetch: async () => new Response(photoBytes, {
        headers: {
          "content-length": String(photoBytes.length),
          "content-type": "application/octet-stream",
          "cache-control": "public, max-age=86400",
          "x-storage-signature": "synthetic",
        },
      }),
    });

    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "image/jpeg");
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.match(response.headers.get("cache-control") ?? "", /private, no-store/);
    assert.equal(response.headers.get("x-storage-signature"), null);
    assert.equal(response.headers.get("location"), null);
    assert.deepEqual(new Uint8Array(await response.arrayBuffer()), photoBytes);
  });

  await context.test("approves the exact reviewed object and hides only an approved row", async () => {
    const { dependencies, row, statements, audit } = harness();
    assert.equal((await postModerationStudio(post("approve", sha256, { reviewed: false }), dependencies)).status, 400);
    assert.equal((await postModerationStudio(post("hide"), dependencies)).headers.get("location"), "?status=pending&page=1&notice=changed");
    const approved = await postModerationStudio(post("approve"), dependencies);
    assert.equal(approved.status, 303);
    assert.match(approved.headers.get("location") ?? "", /notice=approve/);
    assert.equal(row.moderation_status, "approved");
    assert.deepEqual(statements.find(({ sql }) => sql.includes("SET moderation_status"))?.params, [STUDIO_EVENT, id, immutablePath, "pending", "approved"]);
    assert.match((await postModerationStudio(post("hide"), dependencies)).headers.get("location") ?? "", /notice=hide/);
    assert.equal(row.moderation_status, "rejected");
    assert.equal(audit.length, 4);
    assert.equal(audit[0].decisionId, audit[1].decisionId);
    assert.equal(approved.headers.get("x-haxr-moderation-decision-id"), audit[1].decisionId);
    assert.equal(audit[1].status, "approved");
    assert.equal(audit[3].status, "rejected");
    assert.ok(!JSON.stringify(audit).includes(immutablePath));
  });

  await context.test("rejects unknown, superseded and legacy identities and lost races", async () => {
    for (const options of [{ missing: true }, { legacy: true }, { race: true }]) {
      const { dependencies, row, audit } = harness(options);
      const response = await postModerationStudio(post("approve", options.legacy ? "legacy" : sha256), dependencies);
      assert.match(response.headers.get("location") ?? "", options.legacy ? /notice=unbound/ : /notice=changed/);
      assert.equal(row.moderation_status, "pending");
      assert.equal(audit.length, options.race ? 2 : 0);
    }
    const { dependencies, row } = harness();
    const stale = await postModerationStudio(post("approve", "b".repeat(64)), dependencies);
    assert.match(stale.headers.get("location") ?? "", /notice=changed/);
    const rejected = await postModerationStudio(post("reject"), dependencies);
    assert.match(rejected.headers.get("location") ?? "", /notice=reject/);
    assert.equal(row.moderation_status, "rejected");
  });

  await context.test("renders credential management controls with sanitized recipient list and connect-src 'self'", async () => {
    const { dependencies } = harness();
    const gId = "00000000-0000-4000-8000-000000000101";
    const hId = "00000000-0000-4000-8000-000000000202";
    const req = get("", true, {
      "x-haxr-credential-recipients": `${gId}:guest, bad-id:guest, ${hId}:host, ${gId}:operator`,
    });
    const res = await getModerationStudio(req, dependencies);
    const html = await res.text();
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-security-policy") ?? "", /connect-src 'self'/);
    assert.equal(res.headers.get("referrer-policy"), "same-origin");
    assert.match(html, /id="credentials-form"/);
    assert.match(html, /Emitir credencial/);
    assert.match(html, /Reemitir/);
    assert.match(html, /Revogar acesso/);
    assert.ok(html.includes(gId) && html.includes(hId));
    assert.ok(!html.includes("bad-id"));
  });
});
