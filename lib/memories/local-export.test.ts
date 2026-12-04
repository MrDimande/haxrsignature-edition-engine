import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, readdir, rm, stat, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { test, type TestContext } from "node:test";
import { resolveMemoriesConfig } from "./config";
import { exportApprovedMemories, type LocalExportRow, type LocalExportSource } from "./local-export";

const NEIDY = "neidyejosewedding";
const LEGACY = "jessicasamuelwedding";
const PHOTO = "31978800-82ae-4a5e-9806-013428cd01e0";
const VIDEO = "8adf02a3-a999-4880-a6da-5b16b705ef0d";
const PAYLOAD = Buffer.from("test-only media bytes");

async function privateRoot(t: TestContext) {
  const directory = await mkdtemp(join(tmpdir(), "haxr-export-test-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}

function digest(buffer = PAYLOAD) {
  return createHash("sha256").update(buffer).digest("hex");
}

function meta(overrides: Partial<LocalExportRow> = {}): LocalExportRow {
  return {
    id: PHOTO,
    invitation_slug: NEIDY,
    moderation_status: "approved",
    challenge_id: null,
    table_id: null,
    storage_path: NEIDY + "/immutable/" + PHOTO + "/" + digest() + "/original.jpg",
    content_type: "image/jpeg",
    ...overrides,
  };
}

function validSource(row: LocalExportRow, body = PAYLOAD): LocalExportSource {
  return {
    listApproved: async () => [row],
    open: async () => ({ body: Readable.from([body]), sizeBytes: body.length, contentType: row.content_type ?? undefined }),
  };
}

test("streams a photo over 4 MB and a video at the configured 60 MiB bound", async (t) => {
  const directory = await privateRoot(t);
  const config = resolveMemoriesConfig(NEIDY)!;
  const chunk = Buffer.alloc(256 * 1024, 0x72);
  const samples = [
    { id: PHOTO, bytes: 5 * 1024 * 1024, ext: "heic", type: "image/heic", challengeId: "02", tableId: "B4" },
    { id: VIDEO, bytes: config.exportMaxVideoFileSizeBytes, ext: "mov", type: "video/quicktime", challengeId: null, tableId: null },
  ].map((sample) => {
    const hash = createHash("sha256");
    for (let remaining = sample.bytes; remaining > 0; remaining -= chunk.length) {
      hash.update(chunk.subarray(0, remaining));
    }
    return { ...sample, hash: hash.digest("hex") };
  });
  assert.equal(samples[1].bytes, 60 * 1024 * 1024);
  const rows = samples.map((sample) => meta({
    id: sample.id,
    challenge_id: sample.challengeId,
    table_id: sample.tableId,
    content_type: sample.type,
    storage_path: [NEIDY, "immutable", sample.id, sample.hash, "original." + sample.ext].join("/"),
  }));
  let downloads = 0;
  const source: LocalExportSource = {
    async listApproved(slug) {
      assert.equal(slug, NEIDY);
      return rows;
    },
    async open(key, legacy) {
      assert.equal(legacy, false);
      downloads++;
      const sample = samples.find((candidate) => key.includes(candidate.id));
      assert.ok(sample);
      async function* chunks() {
        for (let remaining = sample!.bytes; remaining > 0; remaining -= chunk.length) {
          yield chunk.subarray(0, remaining);
        }
      }
      return { body: Readable.from(chunks()), sizeBytes: sample.bytes, contentType: sample.type };
    },
  };
  const result = await exportApprovedMemories(config, directory, source);
  assert.equal(result.manifest.status, "complete");
  assert.equal(result.manifest.verified, 2);
  assert.equal(downloads, 2);
  const written = JSON.parse(await readFile(join(result.directory, "MANIFEST.json"), "utf8"));
  assert.deepEqual(written, result.manifest);
  for (const entry of result.manifest.entries) {
    assert.equal(entry.outcome, "verified");
    if (entry.outcome !== "verified") continue;
    const sample = samples.find((candidate) => entry.id === candidate.id)!;
    assert.equal(entry.sha256, sample.hash);
    assert.equal(entry.sizeBytes, sample.bytes);
    assert.equal((await stat(join(result.directory, entry.path))).size, sample.bytes);
    assert.equal(entry.integrity, "approval-bound");
    assert.ok(entry.path.endsWith("." + sample.ext));
    assert.match(entry.path, sample.challengeId ? /^Por_Desafio\/Desafio_02_.+\/Mesa_B4\// : /^Momento_Livre\//);
  }
  const resumed = await exportApprovedMemories(config, directory, source);
  assert.equal(resumed.directory, result.directory);
  assert.equal(resumed.manifest.status, "complete");
  assert.equal(downloads, 2);
});

test("repairs a modified local file only after receiving bytes bound to approval", async (t) => {
  const directory = await privateRoot(t);
  const config = resolveMemoriesConfig(NEIDY)!;
  const row = meta();
  const first = await exportApprovedMemories(config, directory, validSource(row));
  const entry = first.manifest.entries[0];
  if (entry.outcome !== "verified") return assert.fail(entry.outcome);
  const path = join(first.directory, entry.path);
  await writeFile(path, Buffer.alloc(PAYLOAD.length));
  const corrupt = await exportApprovedMemories(config, directory, validSource(row, Buffer.alloc(PAYLOAD.length)));
  assert.equal(corrupt.manifest.status, "incomplete");
  assert.equal(corrupt.manifest.entries[0].outcome, "corrupt");
  assert.notDeepEqual(await readFile(path), PAYLOAD);
  const repaired = await exportApprovedMemories(config, directory, validSource(row));
  assert.equal(repaired.manifest.status, "complete");
  assert.deepEqual(await readFile(path), PAYLOAD);
});

test("records missing, truncated, oversized and unavailable objects without publishing partial files", async (t) => {
  for (const scenario of ["missing", "truncated", "oversized", "unavailable"] as const) {
    await t.test(scenario, async (inner) => {
      const directory = await privateRoot(inner);
      const config = resolveMemoriesConfig(NEIDY)!;
      const result = await exportApprovedMemories(config, directory, {
        listApproved: async () => [meta()],
        async open() {
          if (scenario === "missing") return null;
          if (scenario === "unavailable") throw new Error("untrusted remote error");
          const body = scenario === "truncated" ? PAYLOAD.subarray(1) : Buffer.concat([PAYLOAD, PAYLOAD]);
          return { body: Readable.from([body]), sizeBytes: PAYLOAD.length, contentType: "image/jpeg" };
        },
      });
      assert.equal(result.manifest.status, "incomplete");
      assert.equal(result.manifest.entries[0].outcome,
        scenario === "truncated" || scenario === "oversized" ? "corrupt" : scenario);
      assert.deepEqual(await readdir(join(result.directory, "Momento_Livre")), []);
    });
  }
});

test("does not read out-of-scope, unbound Neidy or mismatched object keys", async (t) => {
  const directory = await privateRoot(t);
  const config = resolveMemoriesConfig(NEIDY)!;
  let opened = false;
  const source = (row: LocalExportRow): LocalExportSource => ({
    listApproved: async () => [row],
    async open() { opened = true; return null; },
  });
  await assert.rejects(() => exportApprovedMemories(config, directory, source(meta({ moderation_status: "pending" }))), /unsafe-snapshot/);
  await assert.rejects(() => exportApprovedMemories(config, directory, source(meta({ invitation_slug: LEGACY }))), /unsafe-snapshot/);
  const external = await exportApprovedMemories(config, directory, source(meta({
    storage_path: LEGACY + "/" + PHOTO + "/original.jpg",
  })));
  assert.equal(external.manifest.entries[0].outcome, "invalid-metadata");
  const unbound = await exportApprovedMemories(config, directory, source(meta({
    storage_path: NEIDY + "/" + PHOTO + "/original.jpg",
  })));
  assert.equal(unbound.manifest.entries[0].outcome, "unbound");
  assert.equal(opened, false);
});

test("downloads historical files for existing legacy events with explicit unbound provenance", async (t) => {
  const directory = await privateRoot(t);
  const config = resolveMemoriesConfig(LEGACY)!;
  const row = meta({ invitation_slug: LEGACY, storage_path: LEGACY + "/" + PHOTO + "/original.jpg" });
  let downloaded = 0;
  const source: LocalExportSource = {
    ...validSource(row),
    async open(path, legacy, signal) {
      assert.equal(path, row.storage_path);
      assert.equal(legacy, true);
      downloaded++;
      return validSource(row).open(path, legacy, signal);
    },
  };
  const first = await exportApprovedMemories(config, directory, source);
  const second = await exportApprovedMemories(config, directory, source);
  assert.equal(downloaded, 2);
  const entry = second.manifest.entries[0];
  if (entry.outcome !== "verified") return assert.fail(entry.outcome);
  assert.equal(entry.integrity, "legacy-unbound");
  assert.equal(entry.sha256, digest());
  assert.equal(first.manifest.status, "complete");
  assert.equal(second.manifest.status, "complete");
});

test("marks an export incomplete when approvals change during the read", async (t) => {
  const directory = await privateRoot(t);
  const row = meta();
  let reads = 0;
  const result = await exportApprovedMemories(resolveMemoriesConfig(NEIDY)!, directory, {
    ...validSource(row),
    listApproved: async () => reads++ === 0 ? [row] : [],
  });
  assert.equal(result.manifest.status, "incomplete");
  assert.equal(result.manifest.snapshotChangedOrUnavailable, true);
  assert.equal(result.manifest.verified, 1);
});

test("keeps an empty approved album separate from a complete export", async (t) => {
  const directory = await privateRoot(t);
  const { manifest } = await exportApprovedMemories(resolveMemoriesConfig(NEIDY)!, directory, {
    listApproved: async () => [],
    open: async () => assert.fail("empty album requested a file"),
  });
  assert.equal(manifest.status, "empty");
  assert.equal(manifest.expected, 0);
});

test("rejects a redirected destination before consulting the source", async (t) => {
  const directory = await privateRoot(t);
  const target = await privateRoot(t);
  const linked = join(directory, "redirected");
  await symlink(target, linked, process.platform === "win32" ? "junction" : "dir");
  await assert.rejects(() => exportApprovedMemories(resolveMemoriesConfig(NEIDY)!, linked, {
    listApproved: async () => assert.fail("unsafe destination queried the source"),
    open: async () => assert.fail("unsafe destination requested a file"),
  }), /unsafe-directory/);
});

test("retries a single transient transport error without hiding persistent unavailability", async (t) => {
  const row = meta();
  let calls = 0;
  const recovering = await exportApprovedMemories(resolveMemoriesConfig(NEIDY)!, await privateRoot(t), {
    listApproved: async () => [row],
    open: async () => {
      calls++;
      if (calls === 1) throw new Error("Transient R2 reset");
      return { body: Readable.from([PAYLOAD]), sizeBytes: PAYLOAD.length, contentType: "image/jpeg" };
    },
  });
  assert.equal(calls, 2);
  assert.equal(recovering.manifest.status, "complete");
  assert.equal(recovering.manifest.verified, 1);

  let persistentCalls = 0;
  const unavailable = await exportApprovedMemories(resolveMemoriesConfig(NEIDY)!, await privateRoot(t), {
    listApproved: async () => [row],
    open: async () => {
      persistentCalls++;
      throw new Error("Persistent transport outage");
    },
  });
  assert.equal(persistentCalls, 2);
  assert.equal(unavailable.manifest.status, "incomplete");
  assert.equal(unavailable.manifest.verified, 0);
  assert.equal(unavailable.manifest.entries[0]?.outcome, "unavailable");
});
