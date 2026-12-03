import { getEditionDatabaseProvider } from "@lib/db";
import { resolveMemoriesConfig } from "@lib/memories/config";
import { requireMemoriesAdmin, noStoreJsonResponse } from "@lib/memories/admin-auth";
import { IMMUTABLE_MEMORY_SLUG } from "@lib/memories/storage/path-security";

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  const auth = requireMemoriesAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      slug?: unknown;
      photoId?: unknown;
      action?: unknown;
    };

    const slug = typeof body?.slug === "string" ? body.slug.trim() : "";
    const photoId = typeof body?.photoId === "string" ? body.photoId.trim() : "";
    const action = body?.action;

    if (!slug || !photoId || (action !== "approve" && action !== "reject")) {
      return noStoreJsonResponse(
        { success: false, error: "Parâmetros inválidos ou em falta." },
        400
      );
    }

    if (!UUID_V4_REGEX.test(photoId)) {
      return noStoreJsonResponse(
        { success: false, error: "ID de memória inválido." },
        400
      );
    }

    const config = resolveMemoriesConfig(slug);
    if (!config) {
      return noStoreJsonResponse(
        { success: false, error: "Convite não encontrado." },
        404
      );
    }

    if (config.invitationSlug === IMMUTABLE_MEMORY_SLUG) {
      return noStoreJsonResponse(
        { success: false, error: "Use o painel de moderação para rever as memórias deste evento." },
        409
      );
    }

    const db = getEditionDatabaseProvider();
    if (!db.isConfigured()) {
      return noStoreJsonResponse(
        { success: false, error: "Serviço indisponível." },
        503
      );
    }

    const newStatus = action === "approve" ? "approved" : "rejected";
    const ok = await db.updateModerationStatus(
      photoId,
      config.invitationSlug,
      newStatus
    );

    if (!ok) {
      return noStoreJsonResponse(
        { success: false, error: "Memória não encontrada para este evento." },
        404
      );
    }

    return noStoreJsonResponse(
      {
        success: true,
        photoId,
        slug: config.invitationSlug,
        status: newStatus,
        message: `Memória ${action === "approve" ? "aprovada" : "ocultada"} com sucesso.`,
      },
      200
    );
  } catch (err) {
    console.error("POST /api/memories/moderate error:", err);
    return noStoreJsonResponse({ success: false, error: "Pedido inválido." }, 400);
  }
}
