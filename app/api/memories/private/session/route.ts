import { NextResponse } from "next/server";
import { noStoreJsonResponse } from "@lib/memories/admin-auth";
import {
  privateLabAccess,
  PRIVATE_LAB_COOKIE,
  PRIVATE_LAB_EVENT,
  readPrivateLabCookie,
  resolvePrivateLabOpening,
  resolvePrivateLabScheduleIso,
} from "@lib/memories/private-lab";
import { assertSameOriginRequest, isHttpsRequest } from "@lib/memories/request-security";
import { publicMutationRateLimit } from "@lib/security/mutation-rate-limit";

export async function GET(request: Request) {
  const access = privateLabAccess(request);
  if (!access) return noStoreJsonResponse({ success: false }, 404);
  const schedule = resolvePrivateLabScheduleIso();
  const opensAt = resolvePrivateLabOpening();
  const token = readPrivateLabCookie(request);
  if (!token) {
    return NextResponse.json(
      { authenticated: false, state: "needs_credential", window: schedule },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }
  try {
    const auth = await access.authorizeDetailed(PRIVATE_LAB_EVENT, token, "submit", opensAt);
    if (auth.ok) {
      return NextResponse.json(
        {
          authenticated: true,
          state: "authenticated",
          expiresAt: auth.sessionExpiresAt.toISOString(),
          window: schedule,
        },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }
    const stateMap: Record<typeof auth.reason, string> = {
      missing: "needs_credential",
      invalid: "needs_credential",
      revoked: "session_revoked",
      expired: "session_expired",
      denied: "access_denied",
      window_before: "event_before",
      window_after: "event_closed",
    };
    return NextResponse.json(
      { authenticated: false, state: stateMap[auth.reason], window: schedule },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return noStoreJsonResponse({ success: false }, 503);
  }
}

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
    if (!limit.allowed) {
      return noStoreJsonResponse(
        { success: false, code: "RATE_LIMITED", error: "Demasiadas tentativas. Aguarde antes de voltar a tentar." },
        429,
      );
    }
    const body = await request.json().catch(() => null);
    const token = typeof body?.token === "string" ? body.token.trim() : "";
    const issued = await access.redeemDetailed(PRIVATE_LAB_EVENT, token);
    if (!issued.ok) {
      const errorMap: Record<typeof issued.reason, { code: string; error: string }> = {
        invalid: { code: "INVALID_CREDENTIAL", error: "A credencial individual é inválida. Confirme o código recebido." },
        consumed: { code: "CREDENTIAL_CONSUMED", error: "Esta credencial individual já foi utilizada noutro acesso." },
        expired: { code: "CREDENTIAL_EXPIRED", error: "Esta credencial expirou. Solicite uma nova emissão à equipa HAXR." },
        revoked: { code: "CREDENTIAL_REVOKED", error: "Esta credencial foi revogada e não pode ser utilizada." },
      };
      return noStoreJsonResponse({ success: false, ...errorMap[issued.reason] }, 403);
    }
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
