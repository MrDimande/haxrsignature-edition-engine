import { createHash } from "node:crypto";
import { addAbortSignal, Readable } from "node:stream";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type {
  MemoriesStorageProvider,
  ObjectInfo,
  ObjectVerification,
  SignedDownloadUrlOptions,
  SignedDownloadUrlResult,
  SignedUploadUrlOptions,
  SignedUploadUrlResult,
} from "./types";
import { assertCanonicalStoragePath, isImmutableMemoryPath } from "./path-security";

const VERIFICATION_TIMEOUT_MS = 45_000;
const MAGIC_BYTES_LIMIT = 512;

export type R2Config = {
  accessKeyId: string;
  secretAccessKey: string;
  endpoint: string;
  bucketName: string;
};

export class R2ConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "R2ConfigurationError";
  }
}

export function resolveR2ConfigFromEnv(): R2Config {
  const accessKeyId = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY?.trim();
  const endpoint = process.env.CLOUDFLARE_R2_ENDPOINT?.trim();
  const bucketName = process.env.CLOUDFLARE_R2_BUCKET_NAME?.trim();

  const missing: string[] = [];
  if (!accessKeyId) missing.push("CLOUDFLARE_R2_ACCESS_KEY_ID");
  if (!secretAccessKey) missing.push("CLOUDFLARE_R2_SECRET_ACCESS_KEY");
  if (!endpoint) missing.push("CLOUDFLARE_R2_ENDPOINT");
  if (!bucketName) missing.push("CLOUDFLARE_R2_BUCKET_NAME");

  if (missing.length > 0) {
    throw new R2ConfigurationError(
      `Configuração incompleta do provedor R2. Variáveis em falta: ${missing.join(", ")}`
    );
  }

  return {
    accessKeyId: accessKeyId!,
    secretAccessKey: secretAccessKey!,
    endpoint: endpoint!,
    bucketName: bucketName!,
  };
}

export class R2MemoriesStorageProvider implements MemoriesStorageProvider {
  readonly providerName = "r2-s3" as const;
  private readonly client: S3Client;
  private readonly bucketName: string;

  constructor(config?: R2Config, clientOverride?: S3Client) {
    if (clientOverride) {
      this.client = clientOverride;
      this.bucketName = config?.bucketName || process.env.CLOUDFLARE_R2_BUCKET_NAME?.trim() || "haxr-wedding-photos";
      return;
    }

    const resolved = config || resolveR2ConfigFromEnv();
    this.bucketName = resolved.bucketName;
    this.client = new S3Client({
      region: "auto",
      endpoint: resolved.endpoint,
      credentials: {
        accessKeyId: resolved.accessKeyId,
        secretAccessKey: resolved.secretAccessKey,
      },
      maxAttempts: 1,
      forcePathStyle: true,
    });
  }

  async createSignedUploadUrl(options: SignedUploadUrlOptions): Promise<SignedUploadUrlResult> {
    assertCanonicalStoragePath(options.storagePath);

    const immutable = isImmutableMemoryPath(options.storagePath);
    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: options.storagePath,
      ContentType: options.contentType,
      IfNoneMatch: immutable ? "*" : undefined,
    });

    const uploadUrl = await getSignedUrl(this.client, command, {
      expiresIn: options.expiresInSeconds,
      unhoistableHeaders: new Set(["content-type", "if-none-match"]),
      signableHeaders: immutable ? new Set(["content-type", "if-none-match"]) : undefined,
    });

    if (!immutable) return { uploadUrl };
    const signedHeaders = new URL(uploadUrl).searchParams.get("X-Amz-SignedHeaders")?.split(";");
    if (!signedHeaders?.includes("if-none-match") || !signedHeaders.includes("content-type")) {
      throw new Error("R2 did not sign the required upload headers.");
    }
    return { uploadUrl, ifNoneMatch: "*" };
  }

  async createSignedDownloadUrl(options: SignedDownloadUrlOptions): Promise<SignedDownloadUrlResult> {
    assertCanonicalStoragePath(options.storagePath);

    const command = new GetObjectCommand({
      Bucket: this.bucketName,
      Key: options.storagePath,
    });

    const downloadUrl = await getSignedUrl(this.client, command, {
      expiresIn: options.expiresInSeconds,
    });

    return { downloadUrl };
  }

  async getObjectInfo(storagePath: string): Promise<ObjectInfo> {
    assertCanonicalStoragePath(storagePath);

    try {
      const command = new HeadObjectCommand({
        Bucket: this.bucketName,
        Key: storagePath,
      });
      const res = await this.client.send(command);

      return {
        exists: true,
        contentLength: res.ContentLength,
        contentType: res.ContentType,
        etag: res.ETag,
      };
    } catch (err: any) {
      const name = err?.name || "";
      const httpCode = err?.$metadata?.httpStatusCode;

      if (name === "NotFound" || name === "NoSuchKey" || httpCode === 404) {
        return { exists: false };
      }

      // 403 / AccessDenied NÃO pode ser mascarado como not-found
      throw err;
    }
  }

  async readObjectPrefix(storagePath: string, maxBytes: number): Promise<Uint8Array | null> {
    assertCanonicalStoragePath(storagePath);

    try {
      const command = new GetObjectCommand({
        Bucket: this.bucketName,
        Key: storagePath,
        Range: `bytes=0-${maxBytes - 1}`,
      });

      const res = await this.client.send(command);
      if (!res.Body) return null;

      const bytes = await res.Body.transformToByteArray();
      return bytes;
    } catch (err: any) {
      const name = err?.name || "";
      const httpCode = err?.$metadata?.httpStatusCode;
      if (name === "NotFound" || name === "NoSuchKey" || httpCode === 404) {
        return null;
      }
      throw err;
    }
  }

  async verifyObject(storagePath: string, expectedBytes: number): Promise<ObjectVerification | null> {
    assertCanonicalStoragePath(storagePath);

    const abortSignal = AbortSignal.timeout(VERIFICATION_TIMEOUT_MS);
    const response = await this.client.send(new GetObjectCommand({
      Bucket: this.bucketName,
      Key: storagePath,
    }), { abortSignal });
    const body = response.Body;
    if (!(body instanceof Readable)) return null;
    try {
      if (response.ContentLength !== expectedBytes || response.ContentEncoding) return null;

      const hash = createHash("sha256");
      const prefix = Buffer.alloc(Math.min(MAGIC_BYTES_LIMIT, expectedBytes));
      let byteLength = 0;
      for await (const chunk of addAbortSignal(abortSignal, body) as AsyncIterable<Buffer | Uint8Array>) {
        const nextLength = byteLength + chunk.byteLength;
        if (abortSignal.aborted || nextLength > expectedBytes) return null;
        if (byteLength < prefix.length) {
          prefix.set(chunk.subarray(0, prefix.length - byteLength), byteLength);
        }
        hash.update(chunk);
        byteLength = nextLength;
      }
      if (byteLength !== expectedBytes) return null;
      return { contentType: response.ContentType, byteLength, prefix, sha256: hash.digest("hex") };
    } finally {
      body.destroy();
    }
  }

  async remove(storagePath: string): Promise<void> {
    assertCanonicalStoragePath(storagePath);
    if (isImmutableMemoryPath(storagePath)) {
      throw new Error("Removal requires the immutable memories retention workflow.");
    }

    try {
      const command = new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: storagePath,
      });
      await this.client.send(command);
    } catch (err: any) {
      console.error(`[R2StorageProvider] Falha ao remover '${storagePath}': ${err?.message || err}`);
    }
  }
}
