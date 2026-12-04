import { createHash, randomUUID } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { lstat, mkdir, rename, unlink, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { MemoriesEventConfig } from "./config";
import { assertCanonicalStoragePath, getImmutableMemorySha256 } from "./storage/path-security";

export interface LocalExportRow {
  id: string;
  invitation_slug: string;
  moderation_status: string;
  challenge_id: string | null;
  table_id: string | null;
  storage_path: string;
  content_type: string | null;
}

export interface LocalExportSource {
  listApproved(slug: string): Promise<LocalExportRow[]>;
  open(storagePath: string, legacy: boolean, signal: AbortSignal): Promise<{
    body: Readable;
    sizeBytes: number | undefined;
    contentType: string | undefined;
  } | null>;
}

type Omission = "invalid-metadata" | "unbound" | "missing" | "corrupt" | "unavailable";

export class LocalExportObjectError extends Error {
  constructor(readonly outcome: Omission) {
    super(outcome);
  }
}

type Entry = {
  id: string;
  challengeId: string | null;
  tableId: string | null;
} & (
  | { outcome: Omission }
  | {
      outcome: "verified";
      path: string;
      contentType: string;
      sizeBytes: number;
      sha256: string;
      integrity: "approval-bound" | "legacy-unbound";
    }
);

interface Manifest {
  version: 1;
  slug: string;
  snapshot: string;
  moderation: "approved-only";
  status: "running" | "complete" | "incomplete" | "empty";
  checkedAt: string;
  expected: number;
  verified: number;
  snapshotChangedOrUnavailable: boolean;
  entries: Entry[];
}

const MIME_BY_EXTENSION = new Map([
  ["jpg", "image/jpeg"], ["jpeg", "image/jpeg"], ["png", "image/png"],
  ["webp", "image/webp"], ["heic", "image/heic"], ["heif", "image/heif"],
  ["mov", "video/quicktime"], ["mp4", "video/mp4"], ["webm", "video/webm"],
]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SEGMENT = /^[a-z0-9_-]{1,40}$/i;
const TABLE_SEGMENT = /^[a-z0-9_-]{1,12}$/i;
const FILE_TIMEOUT_MS = 180_000;

function folderLabel(value: string): string {
  return value.normalize("NFKD").replace(/\p{M}/gu, "").replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40);
}

async function fileInfo(path: string) {
  try {
    return await lstat(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

async function requireDirectory(path: string) {
  const info = await fileInfo(path);
  if (!info?.isDirectory() || info.isSymbolicLink()) throw new Error("unsafe-directory");
}

async function requirePrivateRoot(outputRoot: string) {
  if (!isAbsolute(outputRoot)) throw new Error("absolute-output-required");
  const output = resolve(outputRoot);
  if (output === dirname(output)) throw new Error("private-output-required");
  for (let parent = output; ; parent = dirname(parent)) {
    await requireDirectory(parent);
    if (await fileInfo(join(parent, ".git"))) throw new Error("private-output-required");
    if (parent === dirname(parent)) break;
  }
  return output;
}

async function ensureChildDirectory(path: string) {
  try {
    await mkdir(path, { mode: 0o700 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
  }
  await requireDirectory(path);
}

async function existingFile(path: string) {
  const info = await fileInfo(path);
  if (info && (!info.isFile() || info.isSymbolicLink() || info.nlink !== 1)) throw new Error("unsafe-file");
  return info;
}

function prepareRow(row: LocalExportRow, config: MemoriesEventConfig, allowLegacy: boolean) {
  const slug = config.invitationSlug;
  if (!UUID.test(row.id) || row.storage_path !== row.storage_path.trim()
      || (row.challenge_id && !SEGMENT.test(row.challenge_id))
      || (row.table_id && !TABLE_SEGMENT.test(row.table_id))) {
    throw new LocalExportObjectError("invalid-metadata");
  }
  try {
    assertCanonicalStoragePath(row.storage_path);
  } catch {
    throw new LocalExportObjectError("invalid-metadata");
  }
  const sha256 = getImmutableMemorySha256(row.storage_path, row.id, slug);
  const legacyParts = row.storage_path.split("/");
  if (!sha256 && (legacyParts.length !== 3 || legacyParts[0] !== slug || legacyParts[1] !== row.id)) {
    throw new LocalExportObjectError("invalid-metadata");
  }
  if (!sha256 && !allowLegacy) throw new LocalExportObjectError("unbound");

  const ext = row.storage_path.split(".").at(-1)?.toLowerCase() ?? "";
  const contentType = MIME_BY_EXTENSION.get(ext);
  if (!contentType || (row.content_type && row.content_type.trim().toLowerCase() !== contentType)) {
    throw new LocalExportObjectError("invalid-metadata");
  }
  const maxBytes = contentType.startsWith("video/")
    ? (config.exportMaxVideoFileSizeBytes ?? config.maxVideoFileSizeBytes)
    : config.maxImageFileSizeBytes;
  const challenge = row.challenge_id && Object.hasOwn(config.challengeLabels, row.challenge_id)
    ? config.challengeLabels[row.challenge_id]
    : null;
  const folders = row.challenge_id
    ? ["Por_Desafio", ["Desafio", row.challenge_id, challenge && folderLabel(challenge.title)].filter(Boolean).join("_")]
    : ["Momento_Livre"];
  if (row.table_id) {
    const label = Object.hasOwn(config.tableLabels, row.table_id) ? folderLabel(config.tableLabels[row.table_id]) : "";
    folders.push(["Mesa", row.table_id, label].filter(Boolean).join("_"));
  }
  return { sha256, contentType, maxBytes, folders, filename: row.id.toLowerCase() + "." + ext };
}

async function digestFile(filename: string) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(filename)) hash.update(chunk);
  return hash.digest("hex");
}

async function downloadFile(
  source: LocalExportSource,
  row: LocalExportRow,
  planned: ReturnType<typeof prepareRow>,
  destination: string,
) {
  const temp = join(dirname(destination), "." + randomUUID() + ".part");
  const signal = AbortSignal.timeout(FILE_TIMEOUT_MS);
  const object = await source.open(row.storage_path, !planned.sha256, signal);
  if (!object) throw new LocalExportObjectError("missing");
  const size = object.sizeBytes;
  if (size === undefined || !Number.isSafeInteger(size) || size < 1 || size > planned.maxBytes
      || object.contentType?.trim().toLowerCase() !== planned.contentType) {
    object.body.destroy();
    throw new LocalExportObjectError("corrupt");
  }

  const hash = createHash("sha256");
  let received = 0;
  const measure = new Transform({
    transform(chunk: Buffer, _encoding, callback) {
      received += chunk.length;
      if (received > size) {
        callback(new LocalExportObjectError("corrupt"));
        return;
      }
      hash.update(chunk);
      callback(null, chunk);
    },
  });
  try {
    await pipeline(object.body, measure, createWriteStream(temp, { flags: "wx", mode: 0o600 }), { signal });
    const sha256 = hash.digest("hex");
    if (received !== size || (planned.sha256 && planned.sha256 !== sha256)) {
      throw new LocalExportObjectError("corrupt");
    }
    await existingFile(destination);
    await rename(temp, destination);
    return { sizeBytes: received, sha256 };
  } finally {
    await unlink(temp).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "ENOENT") throw error;
    });
  }
}

async function downloadWithTransientRetry(
  source: LocalExportSource,
  row: LocalExportRow,
  planned: ReturnType<typeof prepareRow>,
  destination: string,
) {
  try {
    return await downloadFile(source, row, planned, destination);
  } catch (error) {
    // Only retry transient stream/transport interruptions; surface corruption or missing rows immediately.
    if (error instanceof LocalExportObjectError) throw error;
    return downloadFile(source, row, planned, destination);
  }
}

async function writeManifest(directory: string, manifest: Manifest) {
  const destination = join(directory, "MANIFEST.json");
  const temp = join(directory, "." + randomUUID() + ".manifest.part");
  try {
    await writeFile(temp, JSON.stringify(manifest, null, 2) + "\n", { mode: 0o600, flag: "wx" });
    await existingFile(destination);
    await rename(temp, destination);
  } finally {
    await unlink(temp).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "ENOENT") throw error;
    });
  }
}

function snapshotRows(rows: LocalExportRow[], slug: string) {
  const ids = new Set<string>();
  for (const row of rows) {
    const id = row.id.toLowerCase();
    if (ids.has(id) || row.invitation_slug !== slug || row.moderation_status !== "approved") {
      throw new Error("unsafe-snapshot");
    }
    ids.add(id);
  }
  return [...rows].sort((first, second) => first.id.localeCompare(second.id));
}

function snapshotDigest(rows: LocalExportRow[], slug: string) {
  return createHash("sha256").update(JSON.stringify([slug, rows.map((row) => [
    row.id, row.storage_path, row.content_type, row.challenge_id, row.table_id,
  ])])).digest("hex");
}

export async function exportApprovedMemories(
  config: MemoriesEventConfig,
  outputRoot: string,
  source: LocalExportSource,
): Promise<{ directory: string; manifest: Manifest }> {
  const slug = config.invitationSlug;
  if (!SEGMENT.test(slug)) throw new Error("invalid-event");
  const output = await requirePrivateRoot(outputRoot);
  const initialRows = snapshotRows(await source.listApproved(slug), slug);
  const snapshot = snapshotDigest(initialRows, slug);
  const directory = join(output, slug + "-" + snapshot);
  await ensureChildDirectory(directory);

  const manifest: Manifest = {
    version: 1,
    slug,
    snapshot,
    moderation: "approved-only",
    status: "running",
    checkedAt: new Date().toISOString(),
    expected: initialRows.length,
    verified: 0,
    snapshotChangedOrUnavailable: false,
    entries: [],
  };
  await writeManifest(directory, manifest);

  for (const row of initialRows) {
    const metadata = {
      id: UUID.test(row.id) ? row.id : "(invalid-id)",
      challengeId: row.challenge_id && SEGMENT.test(row.challenge_id) ? row.challenge_id : null,
      tableId: row.table_id && TABLE_SEGMENT.test(row.table_id) ? row.table_id : null,
    };
    try {
      const planned = prepareRow(row, config, slug !== "neidyejosewedding");
      let subdir = directory;
      for (const folder of planned.folders) {
        subdir = join(subdir, folder);
        await ensureChildDirectory(subdir);
      }
      const destination = join(subdir, planned.filename);
      const existing = await existingFile(destination);
      const matches = planned.sha256 && existing && existing.size > 0 && existing.size <= planned.maxBytes
        && (await digestFile(destination)) === planned.sha256;
      const received = matches && planned.sha256 && existing
        ? { sizeBytes: existing.size, sha256: planned.sha256 }
        : await downloadWithTransientRetry(source, row, planned, destination);

      manifest.entries.push({
        ...metadata,
        outcome: "verified",
        path: [...planned.folders, planned.filename].join("/"),
        contentType: planned.contentType,
        ...received,
        integrity: planned.sha256 ? "approval-bound" : "legacy-unbound",
      });
      manifest.verified++;
    } catch (error) {
      manifest.entries.push({
        ...metadata,
        outcome: error instanceof LocalExportObjectError ? error.outcome : "unavailable",
      });
    }
  }

  try {
    const finalRows = snapshotRows(await source.listApproved(slug), slug);
    manifest.snapshotChangedOrUnavailable = snapshotDigest(finalRows, slug) !== snapshot;
  } catch {
    manifest.snapshotChangedOrUnavailable = true;
  }
  manifest.checkedAt = new Date().toISOString();
  manifest.status = manifest.verified !== manifest.expected || manifest.snapshotChangedOrUnavailable
    ? "incomplete"
    : manifest.expected === 0 ? "empty" : "complete";
  await writeManifest(directory, manifest);
  return { directory, manifest };
}
