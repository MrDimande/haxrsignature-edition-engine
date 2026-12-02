import { requireMemoriesAdmin, noStoreJsonResponse } from "@lib/memories/admin-auth";
import { getMemoriesLeaderboard } from "@lib/memories/leaderboard";

export async function GET(request: Request) {
  const auth = requireMemoriesAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get("slug")?.trim() || "";
    const rawMode = searchParams.get("mode")?.trim();
    const mode = rawMode === "final" ? "final" : "provisional";

    if (!slug) {
      return noStoreJsonResponse({ success: false, error: "Convite inválido." }, 400);
    }

    const result = await getMemoriesLeaderboard(slug, mode);
    if (!result.success) {
      return noStoreJsonResponse(result as unknown as Record<string, unknown>, 400);
    }

    return noStoreJsonResponse(result as unknown as Record<string, unknown>, 200);
  } catch (error) {
    console.error("GET /api/memories/leaderboard error:", error);
    return noStoreJsonResponse({ success: false, error: "Pedido inválido." }, 400);
  }
}
