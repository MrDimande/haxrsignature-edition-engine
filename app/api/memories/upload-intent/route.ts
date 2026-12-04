import { privateLabAccess, privateLabSubmitterDetailed, PRIVATE_LAB_EVENT } from "@lib/memories/private-lab";
import { NextResponse } from "next/server";
import { resolveMemoriesConfig } from "@lib/memories/config";
import { requireMemoriesGuestSession } from "@lib/memories/guest-session";
import { assertSameOriginRequest } from "@lib/memories/request-security";
import { createMemoryUploadIntent } from "@lib/memories/upload";
import { STORAGE_WRITE_FROZEN_CODE } from "@lib/memories/storage";

export async function POST(request: Request) {
  const originCheck = assertSameOriginRequest(request);
  if (!originCheck.ok) return originCheck.response;

  try {
    const body = await request.json();

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: "Pedido inválido." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const record = body as Record<string, unknown>;
    const slug = typeof record.slug === "string" ? record.slug.trim() : "";
    const fileName = typeof record.fileName === "string" ? record.fileName.trim() : "";
    // Alguns browsers móveis entregam File.type vazio. O serviço infere o MIME pela extensão.
    const contentType = typeof record.contentType === "string" ? record.contentType.trim() : "";
    const sha256 = typeof record.sha256 === "string" ? record.sha256 : undefined;
    const fileSizeRaw = record.fileSizeBytes;
    const fileSizeBytes = typeof fileSizeRaw === "number" ? fileSizeRaw : Number(fileSizeRaw);
    const guestName = typeof record.guestName === "string" ? record.guestName.trim() : undefined;
    const caption = typeof record.caption === "string" ? record.caption.trim() : undefined;
    const challengeId = typeof record.challengeId === "string" ? record.challengeId.trim() : undefined;
    const tableId = typeof record.tableId === "string" ? record.tableId.trim() : undefined;
    const participantId = typeof record.participantId === "string" ? record.participantId.trim() : undefined;

    if (!slug) {
      return NextResponse.json(
        { success: false, error: "Convite inválido." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const config = resolveMemoriesConfig(slug);
    if (!config) {
      return NextResponse.json(
        { success: false, code: "NOT_FOUND", error: "Convite não encontrado." },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    const guestAuth = requireMemoriesGuestSession(request, config.invitationSlug);
    const labActive = config.invitationSlug === PRIVATE_LAB_EVENT && Boolean(privateLabAccess(request));
    const privateResult = labActive ? await privateLabSubmitterDetailed(request) : null;
    if (!guestAuth.ok && !privateResult?.ok) {
      if (privateResult && !privateResult.ok) {
        return NextResponse.json(
          { success: false, code: privateResult.code, error: privateResult.error },
          { status: privateResult.status, headers: { "Cache-Control": "private, no-store" } },
        );
      }
      return guestAuth.response;
    }
    const privateActor = privateResult?.ok ? privateResult.actor : null;

    if (privateActor && record.privateConsent !== true) {
      return NextResponse.json({ success: false, error: "Confirme o consentimento para enviar." },
        { status: 400, headers: { "Cache-Control": "no-store" } });
    }

    if (!fileName) {
      return NextResponse.json(
        { success: false, error: "Seleccione um ficheiro." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }
    if (!Number.isInteger(fileSizeBytes) || fileSizeBytes <= 0) {
      return NextResponse.json(
        { success: false, error: "Tamanho de ficheiro inválido." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const result = await createMemoryUploadIntent(
      {
        slug: config.invitationSlug,
        fileName,
        contentType,
        fileSizeBytes,
        sha256,
        guestName: guestName || undefined,
        caption: caption || undefined,
        challengeId: challengeId || undefined,
        tableId: tableId || undefined,
        participantId: privateActor?.participantId ?? (participantId || undefined),
      },
      request
    );

    if (!result.success) {
      const status =
        result.code === STORAGE_WRITE_FROZEN_CODE ||
        result.code === "SERVICE_UNAVAILABLE" || result.code === "STORAGE_ERROR"
          ? 503
          : result.code === "RATE_LIMITED"
            ? 429
            : result.code === "EVENT_WINDOW_CLOSED" || result.code === "UPLOADS_DISABLED"
              ? 403
              : result.code === "NOT_FOUND"
                ? 404
                : 400;

      const headers: Record<string, string> = { "Cache-Control": "no-store" };
      if (result.code === "RATE_LIMITED" && result.retryAfterSeconds) {
        headers["Retry-After"] = String(result.retryAfterSeconds);
      }

      return NextResponse.json(result, { status, headers });
    }

    return NextResponse.json(privateActor ? { ...result, intentProof: privateActor.seal(result.photoId) } : result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("POST /api/memories/upload-intent error:", error);
    return NextResponse.json(
      { success: false, error: "Pedido inválido." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }
}
