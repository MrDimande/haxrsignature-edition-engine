import { randomUUID } from "node:crypto";
import { getEditionDatabaseProvider } from "@lib/db";
import type { EditionDatabaseProvider, ModerationStatus } from "@lib/db/types";
import { requireMemoriesAdmin, noStoreJsonResponse } from "./admin-auth";
import { resolveMemoriesConfig } from "./config";
import { getMemoriesStorageProvider } from "./storage";
import { getImmutableMemorySha256 } from "./storage/path-security";
import { renderStudio, studioHeaders, studioUrl } from "./studio-view";

export const STUDIO_EVENT = "neidyejosewedding";
const PAGE_SIZE = 8;
const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const SHA256 = /^[0-9a-f]{64}$/;
const LEGACY_VALUE = "legacy";

const transitions = {
  approve: { expectedStatus: "pending", status: "approved" },
  reject: { expectedStatus: "pending", status: "rejected" },
  hide: { expectedStatus: "approved", status: "rejected" },
} as const;

type StudioAction = keyof typeof transitions;
type StudioDependencies = {
  getDatabase: () => EditionDatabaseProvider;
  getStorage: () => Pick<ReturnType<typeof getMemoriesStorageProvider>, "createSignedDownloadUrl">;
  fetch: typeof fetch;
  audit: (event: Record<string, string>) => void;
};

const defaults: StudioDependencies = {
  getDatabase: getEditionDatabaseProvider,
  getStorage: getMemoriesStorageProvider,
  fetch,
  audit: (event) => console.info(JSON.stringify(event)),
};

function failure(error: string, status: number) {
  return noStoreJsonResponse({ success: false, error }, status);
}

function readFilter(parameters: URLSearchParams): ModerationStatus {
  const status = parameters.get("status");
  return status === "approved" || status === "rejected" ? status : "pending";
}

function readPage(parameters: URLSearchParams) {
  const page = Number(parameters.get("page"));
  return Number.isSafeInteger(page) && page > 0 && page <= 100_000 ? page : 1;
}

function scopedEvent(parameters: URLSearchParams) {
  const slugs = parameters.getAll("slug");
  return slugs.length <= 1 && (slugs.length === 0 || slugs[0] === STUDIO_EVENT);
}

function reviewIdentity(storagePath: string, id: string) {
  return getImmutableMemorySha256(storagePath, id, STUDIO_EVENT) ?? LEGACY_VALUE;
}

type StudioRecipient = {
  participantId: string;
  role: "guest" | "host";
};

function parseCredentialRecipientsHeader(raw: string | null): StudioRecipient[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const out: StudioRecipient[] = [];
  for (const part of raw.split(",")) {
    const [rawId, rawRole] = part.trim().split(":");
    const id = rawId?.trim().toLowerCase() ?? "";
    if (!UUID.test(id) || (rawRole !== "guest" && rawRole !== "host") || seen.has(id)) continue;
    seen.add(id);
    out.push({ participantId: id, role: rawRole });
  }
  return out;
}

export async function getModerationStudio(
  request: Request,
  dependencies: StudioDependencies = defaults
) {
  const auth = requireMemoriesAdmin(request);
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const { searchParams } = url;
  if (!scopedEvent(searchParams)) return failure("Evento indisponível.", 404);
  if (searchParams.has("preview")) return getStudioPreview(request, searchParams, dependencies);
  const status = readFilter(searchParams);
  const page = readPage(searchParams);
  const selected = searchParams.get("review");
  const notice = searchParams.get("notice");
  const credentialRecipients = parseCredentialRecipientsHeader(
    request.headers.get("x-haxr-credential-recipients")
  );

  try {
    const db = dependencies.getDatabase();
    if (!db.isConfigured() || !db.countMemoriesByStatus || !db.listMemoriesPhotosForAdmin || !db.getMemoryForStudio) {
      throw new Error("Database unavailable");
    }

    const [counts, rows, review] = await Promise.all([
      db.countMemoriesByStatus(STUDIO_EVENT),
      db.listMemoriesPhotosForAdmin(STUDIO_EVENT, { status, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }),
      selected && UUID.test(selected) ? db.getMemoryForStudio(STUDIO_EVENT, selected) : null,
    ]);

    const reviewWithIdentity = review ? {
      ...review,
      identity: reviewIdentity(review.storage_path, review.id),
    } : undefined;

    return html(renderStudio({
      counts, rows, review: reviewWithIdentity, status, page, pageSize: PAGE_SIZE, notice,
      reviewUnavailable: selected !== null && review === null,
      credentialRecipients,
    }));
  } catch {
    return html(renderStudio({ status, page, pageSize: PAGE_SIZE, error: true }), 503);
  }
}

async function getStudioPreview(request: Request, parameters: URLSearchParams, dependencies: StudioDependencies) {
  const id = parameters.get("preview") ?? "";
  const identity = parameters.get("identity") ?? "";
  if (!UUID.test(id) || !SHA256.test(identity)) return failure("Pré-visualização indisponível.", 404);

  const range = request.headers.get("range");
  if (range && !/^bytes=(\d{1,10}-\d{0,10}|-\d{1,10})$/.test(range)) {
    return failure("Intervalo de leitura inválido.", 416);
  }

  try {
    const db = dependencies.getDatabase();
    const config = resolveMemoriesConfig(STUDIO_EVENT);
    if (!config || !db.isConfigured() || !db.getMemoryForStudio) return failure("Serviço indisponível.", 503);
    const row = await db.getMemoryForStudio(STUDIO_EVENT, id);
    if (!row || reviewIdentity(row.storage_path, id) !== identity) {
      return failure("Pré-visualização indisponível.", 404);
    }

    const mime = row.content_type;
    if (!config.acceptedImageMimeTypes.includes(mime) && !config.acceptedVideoMimeTypes.includes(mime)) {
      return failure("Formato de média indisponível.", 415);
    }

    const storage = dependencies.getStorage();
    const { downloadUrl } = await storage.createSignedDownloadUrl({
      storagePath: row.storage_path,
      expiresInSeconds: 60,
    });
    const upstream = await dependencies.fetch(downloadUrl, {
      cache: "no-store",
      redirect: "error",
      headers: range ? { Range: range } : {},
      signal: request.signal,
    });
    if ((upstream.status !== 200 && upstream.status !== 206) || !upstream.body) {
      await upstream.body?.cancel();
      return failure("Não foi possível carregar a memória.", upstream.status === 416 ? 416 : 502);
    }

    const length = upstream.headers.get("content-length");
    const contentRange = upstream.headers.get("content-range");
    const expectedLength = Number(length);
    if (!length || !Number.isSafeInteger(expectedLength) || expectedLength <= 0 ||
      expectedLength > row.file_size_bytes ||
      (upstream.status === 200 && expectedLength !== row.file_size_bytes) ||
      (upstream.status === 206 && !validPartialRange(contentRange, expectedLength, row.file_size_bytes))) {
      await upstream.body.cancel();
      return failure("O armazenamento devolveu uma resposta inesperada.", 502);
    }

    const headers = studioHeaders(mime);
    headers.set("Accept-Ranges", "bytes");
    headers.set("Content-Length", length);
    headers.set("Content-Disposition", "inline");
    if (upstream.status === 206 && contentRange) headers.set("Content-Range", contentRange);
    // Stream the response body to avoid buffering media in the server process.
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch {
    return failure("Não foi possível carregar a memória.", 502);
  }
}

function validPartialRange(header: string | null, length: number, total: number) {
  const match = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(header ?? "");
  if (!match) return false;
  const [start, end, advertisedTotal] = match.slice(1).map(Number);
  return advertisedTotal === total && start < total && end < total && end - start + 1 === length;
}

export async function postModerationStudio(
  request: Request,
  dependencies: StudioDependencies = defaults
) {
  const auth = requireMemoriesAdmin(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  if (!scopedEvent(searchParams)) return failure("Evento indisponível.", 404);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/x-www-form-urlencoded") {
    return failure("Formato de pedido inválido.", 415);
  }

  const status = readFilter(searchParams);
  const page = readPage(searchParams);
  let form: URLSearchParams;
  try {
    form = new URLSearchParams(await readDecisionBody(request));
  } catch {
    return failure("Pedido inválido.", 400);
  }

  const id = form.get("id") ?? "";
  const action = form.get("action") ?? "";
  const identity = form.get("identity") ?? "";
  if (!UUID.test(id) || !Object.hasOwn(transitions, action) || form.has("slug") ||
    (!SHA256.test(identity) && identity !== LEGACY_VALUE) ||
    (action === "approve" && form.get("reviewed") !== "yes")) {
    return failure("Parâmetros inválidos.", 400);
  }

  const decision = transitions[action as StudioAction];
  if (action === "approve" && identity === LEGACY_VALUE) {
    return redirectStudio(status, page, "unbound");
  }

  let decisionId: string | undefined;
  try {
    const db = dependencies.getDatabase();
    if (!db.isConfigured() || !db.getMemoryForStudio || !db.compareAndSetMemoryModeration) {
      return redirectStudio(status, page, "unavailable");
    }
    const row = await db.getMemoryForStudio(STUDIO_EVENT, id);
    if (!row || row.moderation_status !== decision.expectedStatus || reviewIdentity(row.storage_path, id) !== identity) {
      return redirectStudio(status, page, "changed");
    }

    decisionId = randomUUID();
    dependencies.audit({
      type: "memories.moderation.attempt", at: new Date().toISOString(), decisionId,
      actor: "memories-admin-service", event: STUDIO_EVENT, id, action,
    });
    const changed = await db.compareAndSetMemoryModeration({
      slug: STUDIO_EVENT, id, storagePath: row.storage_path, ...decision,
    });
    dependencies.audit({
      type: "memories.moderation.result", at: new Date().toISOString(), decisionId,
      actor: "memories-admin-service", event: STUDIO_EVENT, id, action,
      previousStatus: decision.expectedStatus, status: changed ? decision.status : "conflict",
    });
    return redirectStudio(status, page, changed ? action : "changed", decisionId);
  } catch {
    return redirectStudio(status, page, "unavailable", decisionId);
  }
}

async function readDecisionBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  let length = 0;
  let form = "";
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) return form + decoder.decode();
      length += chunk.value.byteLength;
      if (length > 4096) {
        await reader.cancel();
        throw new Error("Decision form too large");
      }
      form += decoder.decode(chunk.value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

function html(body: string, status = 200) {
  return new Response(body, { status, headers: studioHeaders("text/html; charset=utf-8") });
}

function redirectStudio(status: ModerationStatus, page: number, notice: string, decisionId?: string) {
  // Query-only redirect works under the protected Core route without using a caller-supplied origin.
  const headers = studioHeaders("text/plain; charset=utf-8");
  headers.set("Location", studioUrl(status, page, { notice }));
  if (decisionId) headers.set("X-HAXR-Moderation-Decision-Id", decisionId);
  return new Response(null, { status: 303, headers });
}
