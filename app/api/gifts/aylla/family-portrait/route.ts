import { NextResponse } from "next/server";
import { R2MemoriesStorageProvider } from "@lib/memories/storage/r2-provider";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
const portraitKey = "baby-aylla-family-portrait/a0f6b5a9-4d8c-4501-81b6-52929fa9da38/original.webp";

export async function GET() {
  if (
    process.env.VERCEL_ENV !== "production" ||
    process.env.NEXT_PUBLIC_AYLLA_FAMILY_PORTRAIT_ENABLED !== "true"
  ) {
    return new Response(null, { status: 404, headers });
  }

  try {
    const accessKeyId = process.env.AYLLA_PORTRAIT_R2_ACCESS_KEY_ID?.trim();
    const secretAccessKey = process.env.AYLLA_PORTRAIT_R2_SECRET_ACCESS_KEY?.trim();
    const endpoint = process.env.AYLLA_PORTRAIT_R2_ENDPOINT?.trim();
    if (!accessKeyId || !secretAccessKey || !endpoint) {
      return new Response(null, { status: 503, headers });
    }
    const storage = new R2MemoriesStorageProvider({
      accessKeyId,
      secretAccessKey,
      endpoint,
      bucketName: "haxr-private-uploads",
    });
    const { downloadUrl } = await storage.createSignedDownloadUrl({
      storagePath: portraitKey,
      expiresInSeconds: 300,
    });
    return NextResponse.redirect(downloadUrl, { status: 307, headers });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
