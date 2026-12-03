import { NextResponse } from "next/server";
import { noStoreJsonResponse } from "@lib/memories/admin-auth";
import { privateLabAccess, PRIVATE_LAB_COOKIE, PRIVATE_LAB_EVENT } from "@lib/memories/private-lab";
import { assertSameOriginRequest, isHttpsRequest } from "@lib/memories/request-security";
import { publicMutationRateLimit } from "@lib/security/mutation-rate-limit";

export async function POST(request: Request) {
  const origin = assertSameOriginRequest(request);
  if (!origin.ok) return origin.response;
  const access = privateLabAccess(request);
  if (!access) return noStoreJsonResponse({ success: false }, 404);
  try {
    const limit = await publicMutationRateLimit(
      { scope: "memories", slug: PRIVATE_LAB_EVENT, action: "private-session", request },
      { max: 12, windowMs: 15 * 60_000 },
    );
    if (!limit.allowed) return noStoreJsonResponse({ success: false }, 429);
    const body = await request.json().catch(() => null);
    const token = typeof body?.token === "string" ? body.token : "";
    const issued = await access.redeem(PRIVATE_LAB_EVENT, token);
    if (!issued) return noStoreJsonResponse({ success: false, error: "Acesso inválido." }, 403);
    const response = NextResponse.json({ success: true }, { headers: { "Cache-Control": "private, no-store" } });
    response.cookies.set(PRIVATE_LAB_COOKIE, issued.session, {
      httpOnly: true, sameSite: "strict", secure: isHttpsRequest(request),
      path: "/api/memories", expires: issued.expiresAt,
    });
    return response;
  } catch {
    return noStoreJsonResponse({ success: false }, 503);
  }
}
