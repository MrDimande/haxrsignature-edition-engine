import type { NextRequest } from "next/server";
import { noStoreJsonResponse } from "@lib/memories/admin-auth";
import { listMemoriesPage } from "@lib/memories/gallery";
import { privateLabAccess, PRIVATE_LAB_COOKIE, PRIVATE_LAB_EVENT } from "@lib/memories/private-lab";
import { assertSameOriginRequest } from "@lib/memories/request-security";

export async function GET(request: NextRequest) {
  const origin = assertSameOriginRequest(request);
  if (!origin.ok) return origin.response;
  const access = privateLabAccess(request);
  if (!access) return noStoreJsonResponse({ success: false }, 404);
  try {
    const cookie = request.cookies.get(PRIVATE_LAB_COOKIE)?.value ?? "";
    if (!await access.authorize(PRIVATE_LAB_EVENT, cookie, "view-album", null)) {
      return noStoreJsonResponse({ success: false }, 403);
    }
    const limit = Number(request.nextUrl.searchParams.get("limit") ?? 48);
    const offset = Number(request.nextUrl.searchParams.get("offset") ?? 0);
    const page = await listMemoriesPage(PRIVATE_LAB_EVENT, {
      limit: Number.isSafeInteger(limit) && limit > 0 ? Math.min(limit, 48) : 48,
      offset: Number.isSafeInteger(offset) && offset >= 0 ? offset : 0,
    });
    return noStoreJsonResponse({ success: true, ...page }, 200);
  } catch {
    return noStoreJsonResponse({ success: false }, 503);
  }
}
