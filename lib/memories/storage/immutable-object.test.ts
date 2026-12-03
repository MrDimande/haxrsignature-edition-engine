import { createHash } from "node:crypto";
import { Readable } from "node:stream";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { R2MemoriesStorageProvider } from "./r2-provider";
import {
  assertCanonicalStoragePath,
  getImmutableMemorySha256,
  IMMUTABLE_MEMORY_SLUG,
} from "./path-security";

const photoId = "67a29bbd-6840-43c8-8b8e-31865023bf51";
const bytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x01, 0x02]);
const sha256 = createHash("sha256").update(bytes).digest("hex");
const storagePath = `${IMMUTABLE_MEMORY_SLUG}/immutable/${photoId}/${sha256}/original.jpg`;
const legacyPath = `${IMMUTABLE_MEMORY_SLUG}/${photoId}/original.jpg`;
const config = {
  accessKeyId: "fixture-only-id",
  secretAccessKey: "fixture-only-key",
  endpoint: "https://example.invalid",
  bucketName: "synthetic-memories",
};

describe("Immutable memory storage", () => {
  it("uses the exact event, object ID and digest, while accepting historical paths for reads", () => {
    assert.doesNotThrow(() => assertCanonicalStoragePath(storagePath));
    assert.doesNotThrow(() => assertCanonicalStoragePath(legacyPath));
    assert.equal(getImmutableMemorySha256(storagePath, photoId, IMMUTABLE_MEMORY_SLUG), sha256);
    assert.equal(getImmutableMemorySha256(legacyPath, photoId, IMMUTABLE_MEMORY_SLUG), null);
    assert.equal(getImmutableMemorySha256(storagePath, photoId, "jessicasamuelwedding"), null);
    assert.equal(getImmutableMemorySha256(storagePath, "other", IMMUTABLE_MEMORY_SLUG), null);
  });

  it("binds the create-only and MIME headers to the signed key and gives reads the same object key", async () => {
    const provider = new R2MemoriesStorageProvider(config);
    const result = await provider.createSignedUploadUrl({
      storagePath,
      contentType: "image/jpeg",
      expiresInSeconds: 900,
    });
    assert.equal(result.ifNoneMatch, "*");

    const uploadUrl = new URL(result.uploadUrl);
    assert.equal(uploadUrl.pathname, `/${config.bucketName}/${storagePath}`);
    assert.equal(uploadUrl.searchParams.get("X-Amz-Expires"), "900");
    assert.deepEqual(uploadUrl.searchParams.get("X-Amz-SignedHeaders")?.split(";"), [
      "content-type", "host", "if-none-match",
    ]);

    const read = await provider.createSignedDownloadUrl({ storagePath, expiresInSeconds: 300 });
    const readUrl = new URL(read.downloadUrl);
    assert.equal(readUrl.pathname, uploadUrl.pathname);
    assert.equal(readUrl.searchParams.get("X-Amz-Expires"), "300");

    const legacyUpload = await provider.createSignedUploadUrl({
      storagePath: legacyPath,
      contentType: "image/jpeg",
      expiresInSeconds: 900,
    });
    assert.equal(legacyUpload.ifNoneMatch, undefined);
    assert.doesNotMatch(new URL(legacyUpload.uploadUrl).searchParams.get("X-Amz-SignedHeaders") ?? "", /if-none-match/);
    await assert.rejects(provider.remove(storagePath), /retention workflow/);
  });

  it("hashes the exact streamed bytes and rejects incorrect length, encoding and truncated content", async (t) => {
    const client = new S3Client({ region: "auto" });
    let body = Readable.from([bytes.subarray(0, 2), bytes.subarray(2)]);
    let contentLength = bytes.length;
    let encoding: string | undefined;
    const send = t.mock.method(client, "send", (command: GetObjectCommand) => {
      assert.equal(command.input.Key, storagePath);
      assert.equal(command.input.Bucket, config.bucketName);
      return Promise.resolve({
        Body: body,
        ContentLength: contentLength,
        ContentType: "image/jpeg",
        ContentEncoding: encoding,
      });
    });
    const provider = new R2MemoriesStorageProvider(config, client);
    assert.deepEqual(await provider.verifyObject(storagePath, bytes.length), {
      byteLength: bytes.length,
      contentType: "image/jpeg",
      prefix: bytes,
      sha256,
    });
    assert.equal(send.mock.callCount(), 1);

    contentLength = bytes.length + 1;
    body = Readable.from([bytes]);
    assert.equal(await provider.verifyObject(storagePath, bytes.length), null);
    assert.equal(body.destroyed, true);

    contentLength = bytes.length;
    body = Readable.from([bytes.subarray(0, 2)]);
    assert.equal(await provider.verifyObject(storagePath, bytes.length), null);
    assert.equal(body.destroyed, true);

    body = Readable.from([bytes, Buffer.from([0])]);
    assert.equal(await provider.verifyObject(storagePath, bytes.length), null);
    assert.equal(body.destroyed, true);

    encoding = "gzip";
    body = Readable.from([bytes]);
    assert.equal(await provider.verifyObject(storagePath, bytes.length), null);
    assert.equal(body.destroyed, true);
  });
});
