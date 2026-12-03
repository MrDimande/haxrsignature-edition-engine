import { GetObjectCommand, HeadObjectCommand, S3Client, S3ServiceException } from "@aws-sdk/client-s3";
import { Pool } from "pg";
import { Readable } from "node:stream";
import { resolveMemoriesConfig } from "./config";
import { exportApprovedMemories, LocalExportObjectError, type LocalExportRow, type LocalExportSource } from "./local-export";
import { assertCanonicalStoragePath } from "./storage/path-security";
import { resolveR2ConfigFromEnv } from "./storage/r2-provider";

const APPROVED_QUERY = /* sql */ `
  SELECT id, invitation_slug, moderation_status, challenge_id, table_id, storage_path, content_type
  FROM public.wedding_photos
  WHERE invitation_slug = $1 AND moderation_status = 'approved'
`;

function resolveTargets() {
  if (process.env.DATABASE_PROVIDER?.trim() !== "neon" || process.env.STORAGE_PROVIDER?.trim() !== "r2-s3") {
    throw new Error("export-providers-required");
  }
  if (process.env.NODE_TLS_REJECT_UNAUTHORIZED === "0") throw new Error("tls-required");

  const database = new URL(process.env.DATABASE_URL?.trim() || "");
  if (!["postgres:", "postgresql:"].includes(database.protocol)
      || !/^[a-z0-9.-]+\.neon\.tech$/.test(database.hostname)
      || !database.username || !database.password || database.pathname.length < 2) {
    throw new Error("neon-destination-required");
  }
  // Construct the client from the authoritative URL fields so query parameters
  // cannot override its TLS, host or identity settings.
  const r2 = resolveR2ConfigFromEnv();
  const endpoint = new URL(r2.endpoint);
  if (endpoint.protocol !== "https:" || !/^[a-f0-9]{32}(?:\.(?:eu|us|fedramp))?\.r2\.cloudflarestorage\.com$/.test(endpoint.hostname)
      || endpoint.username || endpoint.password || endpoint.port || endpoint.pathname !== "/" || endpoint.search || endpoint.hash) {
    throw new Error("r2-destination-required");
  }
  if (!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(r2.bucketName)) throw new Error("invalid-bucket");
  return { database, r2 };
}

function startSource(slug: string) {
  const { database, r2 } = resolveTargets();
  const db = new Pool({
    host: database.hostname,
    port: Number(database.port || "5432"),
    database: decodeURIComponent(database.pathname.slice(1)),
    user: decodeURIComponent(database.username),
    password: decodeURIComponent(database.password),
    ssl: { rejectUnauthorized: true },
    max: 1,
    connectionTimeoutMillis: 5_000,
    query_timeout: 35_000,
  });
  // The export converts connection failures into fixed, sanitized statuses.
  db.on("error", () => {});
  const storage = new S3Client({
    region: "auto",
    endpoint: r2.endpoint,
    credentials: { accessKeyId: r2.accessKeyId, secretAccessKey: r2.secretAccessKey },
    forcePathStyle: true,
    maxAttempts: 1,
  });

  const source: LocalExportSource = {
    async listApproved(event) {
      if (event !== slug) throw new Error("cross-event-query");
      const client = await db.connect();
      try {
        await client.query("BEGIN READ ONLY");
        await client.query("SET LOCAL statement_timeout = '30s'");
        await client.query("SET LOCAL row_security = on");
        const { rows } = await client.query<LocalExportRow>(APPROVED_QUERY, [slug]);
        await client.query("COMMIT");
        client.release();
        return rows;
      } catch (error) {
        // Destroy a failed connection so a transaction cannot survive in the pool.
        client.release(true);
        throw error;
      }
    },
    async open(key, legacy, signal) {
      assertCanonicalStoragePath(key);
      if (!key.startsWith(slug + "/")) throw new Error("cross-event-object");
      const object = { Bucket: r2.bucketName, Key: key };
      try {
        const before = legacy ? await storage.send(new HeadObjectCommand(object), { abortSignal: signal }) : undefined;
        if (legacy && !before?.ETag) throw new LocalExportObjectError("unavailable");
        const response = await storage.send(new GetObjectCommand({
          ...object,
          IfMatch: before?.ETag,
        }), { abortSignal: signal });
        if (!(response.Body instanceof Readable)) throw new LocalExportObjectError("unavailable");
        if (before && (before.ETag !== response.ETag || before.ContentLength !== response.ContentLength)) {
          response.Body.destroy();
          throw new LocalExportObjectError("corrupt");
        }
        return { body: response.Body, sizeBytes: response.ContentLength, contentType: response.ContentType };
      } catch (error) {
        if (error instanceof S3ServiceException) {
          if (error.$metadata.httpStatusCode === 404) return null;
          if (error.$metadata.httpStatusCode === 412) throw new LocalExportObjectError("corrupt");
        }
        throw error;
      }
    },
  };
  return {
    source,
    async close() {
      storage.destroy();
      await db.end();
    },
  };
}

export async function runMemoriesExport(args: readonly string[]): Promise<number> {
  if (args.length !== 4 || args[0] !== "--event" || args[2] !== "--output") {
    console.error("Uso: node --import tsx scripts/export-memories-local.ts --event <slug-canónico> --output <directório-privado-absoluto>");
    return 1;
  }
  const slug = args[1];
  const config = resolveMemoriesConfig(slug);
  if (slug !== config?.invitationSlug || slug !== process.env.MEMORIES_EXPORT_EVENT?.trim()) {
    console.error("Evento inválido ou diferente do evento autorizado para esta sessão.");
    return 1;
  }

  try {
    const { source, close } = startSource(slug);
    try {
      const { directory, manifest } = await exportApprovedMemories(config, args[3], source);
      console.log("Exportação %s. Ficheiros verificados %d/%d.", manifest.status, manifest.verified, manifest.expected);
      console.log("Manifesto: %s", directory);
      return manifest.status === "complete" ? 0 : 2;
    } finally {
      await close();
    }
  } catch {
    console.error("Falha de configuração, acesso à origem ou escrita no destino. Verifique as permissões no runbook.");
    return 1;
  }
}
