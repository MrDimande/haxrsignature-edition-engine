import { privateLabAccess, privateLabSubmitterDetailed, PRIVATE_LAB_EVENT } from "@lib/memories/private-lab";
import { NextResponse } from "next/server";
import { resolveMemoriesConfig } from "@lib/memories/config";
import { requireMemoriesGuestSession } from "@lib/memories/guest-session";
import { assertSameOriginRequest } from "@lib/memories/request-security";
import { completeMemoryUpload } from "@lib/memories/upload";

export async function POST(request: Request) {
  const originCheck = assertSameOriginRequest(request);
  if (!originCheck.ok) return originCheck.response;

  try {
    const body = (await request.json()) as {
      slug?: string;
      photoId?: string;
      intentProof?: unknown;
      guestName?: string;
      caption?: string;
      challengeId?: string;
      tableId?: string;
      participantId?: string;
    };

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: "Pedido inválido." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const rawSlug = typeof body.slug === "string" ? body.slug.trim() : "";
    const config = rawSlug ? resolveMemoriesConfig(rawSlug) : null;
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

    const photoId = typeof body.photoId === "string" ? body.photoId : "";
    if (privateActor && !privateActor.verifies(photoId, body.intentProof)) {
      return NextResponse.json({ success: false }, { status: 403, headers: { "Cache-Control": "no-store" } });
    }

    const result = await completeMemoryUpload(
      config.invitationSlug,
      photoId,
      request,
      {
        guestName: typeof body.guestName === "string" ? body.guestName : undefined,
        caption: typeof body.caption === "string" ? body.caption : undefined,
        challengeId: typeof body.challengeId === "string" ? body.challengeId : undefined,
        tableId: typeof body.tableId === "string" ? body.tableId : undefined,
        participantId: privateActor?.participantId ?? (typeof body.participantId === "string" ? body.participantId : undefined),
      }
    );

    if (!result.success) {
      const status =
        result.code === "RATE_LIMITED"
          ? 429
          : result.code === "NOT_FOUND"
            ? 404
            : result.code === "DB_ERROR" || result.code === "SERVICE_UNAVAILABLE"
              ? 503
              : 400;

      const headers: Record<string, string> = { "Cache-Control": "no-store" };
      if (result.code === "RATE_LIMITED" && result.retryAfterSeconds) {
        headers["Retry-After"] = String(result.retryAfterSeconds);
      }

      return NextResponse.json(result, { status, headers });
    }

    const successMessage =
      config.invitationSlug === PRIVATE_LAB_EVENT
        ? "Momento recebido com sucesso. Após revisão editorial, ficará guardado no álbum privado dos anfitriões."
        : config.galleryModerationPolicy === "approved-only"
          ? "Momento recebido com sucesso. Após revisão editorial, aparecerá no álbum colectivo."
          : "Momento guardado com sucesso. Obrigado por nos ajudar a guardar este dia.";

    return NextResponse.json(
      {
        success: true,
        moderationRequired: config.galleryModerationPolicy === "approved-only",
        message: successMessage,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("POST /api/memories/complete error:", error);
    return NextResponse.json(
      { success: false, error: "Pedido inválido." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }
}
