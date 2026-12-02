import { NextResponse } from "next/server";
import { requireMemoriesAdmin, noStoreJsonResponse } from "@lib/memories/admin-auth";
import { resolveMemoriesConfig } from "@lib/memories/config";
import { generateMemoriesZip, MemoriesExportError } from "@lib/memories/export";

export async function GET(request: Request) {
  const auth = requireMemoriesAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get("slug")?.trim() || "";
    const includePendingParam = searchParams.get("includePending")?.trim();

    if (!slug) {
      return noStoreJsonResponse({ success: false, error: "Slug em falta." }, 400);
    }

    const config = resolveMemoriesConfig(slug);
    if (!config) {
      return noStoreJsonResponse({ success: false, error: "Convite não encontrado." }, 404);
    }

    const includePending =
      includePendingParam === "true"
        ? true
        : includePendingParam === "false"
          ? false
          : undefined;

    const zipBuffer = await generateMemoriesZip(config.invitationSlug, { includePending });

    if (!zipBuffer) {
      return noStoreJsonResponse(
        { success: false, error: "Não existem memórias disponíveis para exportação." },
        404
      );
    }

    const safeSlug = config.invitationSlug.replace(/[^a-zA-Z0-9_-]/g, "");
    const filename = `${safeSlug}-memories.zip`;

    return new NextResponse(new Uint8Array(zipBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if (error instanceof MemoriesExportError) {
      const status = error.code === "EXPORT_LIMIT_EXCEEDED" ? 413 : 502;
      return noStoreJsonResponse(
        { success: false, code: error.code, error: error.message },
        status
      );
    }

    console.error("GET /api/memories/export-zip error:", error);
    return noStoreJsonResponse(
      { success: false, error: "Falha ao gerar o arquivo ZIP." },
      500
    );
  }
}
