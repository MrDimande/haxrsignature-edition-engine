import { NextResponse } from "next/server";
import { resolveMemoriesConfig } from "@lib/memories/config";
import { resolveSlug } from "@lib/engine";
import { publicMutationRateLimit } from "@lib/security/mutation-rate-limit";
import { assertSameOriginRequest } from "@lib/memories/request-security";
import {
  buildGuestSessionClearCookieHeader,
  buildGuestSessionSetCookieHeader,
  issueMemoriesGuestSessionToken,
  PRIVATE_MEMORIES_EVENT,
  privateMemoriesAccessPending,
} from "@lib/memories/guest-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SESSION_ISSUE_LIMIT = { max: 30, windowMs: 15 * 60_000 };

export async function POST(request: Request) {
  const originCheck = assertSameOriginRequest(request);
  if (!originCheck.ok) return originCheck.response;

  try {
    const body = (await request.json()) as { slug?: unknown };
    const rawSlug = typeof body?.slug === "string" ? body.slug.trim() : "";

    if (!rawSlug) {
      return NextResponse.json(
        { success: false, error: "Convite inválido." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const config = resolveMemoriesConfig(rawSlug);
    if (!config) {
      return NextResponse.json(
        { success: false, error: "Convite não encontrado." },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (config.invitationSlug === PRIVATE_MEMORIES_EVENT) return privateMemoriesAccessPending();

    const limit = await publicMutationRateLimit(
      { scope: "memories", slug: config.invitationSlug, action: "session", request },
      SESSION_ISSUE_LIMIT
    );
    if (!limit.allowed) {
      return NextResponse.json(
        { success: false, code: "RATE_LIMITED", error: "Demasiados pedidos. Tente mais tarde." },
        {
          status: 429,
          headers: { "Cache-Control": "no-store", "Retry-After": String(limit.retryAfterSeconds) },
        }
      );
    }

    const issued = issueMemoriesGuestSessionToken(config.invitationSlug);
    if (!issued.ok) {
      return NextResponse.json(
        { success: false, code: issued.code, error: issued.error },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      {
        success: true,
        slug: config.invitationSlug,
        expiresAt: issued.expiresAt,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
          "Set-Cookie": buildGuestSessionSetCookieHeader(
            config.invitationSlug,
            issued.token,
            request
          ),
        },
      }
    );
  } catch {
    return NextResponse.json(
      { success: false, error: "Pedido inválido." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function DELETE(request: Request) {
  const originCheck = assertSameOriginRequest(request);
  if (!originCheck.ok) return originCheck.response;

  const { searchParams } = new URL(request.url);
  const rawSlug = searchParams.get("slug")?.trim() || "";
  if (!rawSlug) {
    return NextResponse.json(
      { success: false, error: "Slug em falta." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const canonical = resolveSlug(rawSlug) ?? rawSlug.toLowerCase();
  return NextResponse.json(
    { success: true },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
        "Set-Cookie": buildGuestSessionClearCookieHeader(canonical, request),
      },
    }
  );
}
