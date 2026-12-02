import { NextResponse } from "next/server";
import { resolveMemoriesConfig } from "@lib/memories/config";
import { listMemoriesPage } from "@lib/memories/gallery";
import { requireMemoriesGuestSession } from "@lib/memories/guest-session";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get("slug")?.trim() || "";

    if (!slug) {
      return NextResponse.json(
        { success: false, error: "Slug em falta." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const config = resolveMemoriesConfig(slug);
    if (!config) {
      return NextResponse.json(
        { success: false, error: "Convite não encontrado." },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    const guestAuth = requireMemoriesGuestSession(request, config.invitationSlug);
    if (!guestAuth.ok) {
      return guestAuth.response;
    }

    const rawLimit = Number(searchParams.get("limit") ?? "48");
    const rawOffset = Number(searchParams.get("offset") ?? "0");
    const page = await listMemoriesPage(config.invitationSlug, {
      limit: Number.isFinite(rawLimit) ? rawLimit : 48,
      offset: Number.isFinite(rawOffset) ? rawOffset : 0,
    });

    return NextResponse.json(
      {
        success: true,
        memories: page.items,
        hasMore: page.hasMore,
        totalCount: page.totalCount,
      },
      {
        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );
  } catch (error) {
    console.error("GET /api/memories error:", error);
    return NextResponse.json(
      { success: false, error: "Não foi possível carregar o álbum de memórias." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
