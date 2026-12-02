import { requireMemoriesAdmin, noStoreJsonResponse } from "@lib/memories/admin-auth";
import { listAdminMemories } from "@lib/memories/gallery";
import type { ModerationStatus } from "@lib/db/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = requireMemoriesAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get("slug")?.trim() || "";
    const statusParam = searchParams.get("status")?.trim() || "all";
    const limitParam = Number(searchParams.get("limit") ?? "100");
    const offsetParam = Number(searchParams.get("offset") ?? "0");

    if (!slug) {
      return noStoreJsonResponse({ success: false, error: "Slug em falta." }, 400);
    }

    const allowedStatuses = new Set(["pending", "approved", "rejected", "all"]);
    const status = allowedStatuses.has(statusParam)
      ? (statusParam as ModerationStatus | "all")
      : "all";

    const result = await listAdminMemories(slug, {
      status,
      limit: Number.isFinite(limitParam) ? limitParam : 100,
      offset: Number.isFinite(offsetParam) ? offsetParam : 0,
    });

    if (!result.success) {
      return noStoreJsonResponse(
        { success: false, error: result.error || "Não foi possível consultar memórias." },
        result.error === "Convite não encontrado." ? 404 : 503
      );
    }

    return noStoreJsonResponse(
      {
        success: true,
        slug,
        counts: result.counts,
        items: result.items ?? [],
      },
      200
    );
  } catch (error) {
    console.error("GET /api/memories/admin/photos error:", error);
    return noStoreJsonResponse({ success: false, error: "Pedido inválido." }, 400);
  }
}
