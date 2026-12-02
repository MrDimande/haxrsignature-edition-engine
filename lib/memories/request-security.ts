import { NextResponse } from "next/server";

export type SameOriginResult =
  | { ok: true }
  | { ok: false; response: NextResponse };

const MUTATION_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function getRequestOrigin(request: Request): string {
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || request.headers.get("host")?.trim();
  const url = new URL(request.url);
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const proto = forwardedProto || url.protocol.replace(/:$/, "");

  if (host) {
    return `${proto}://${host}`.toLowerCase();
  }
  return url.origin.toLowerCase();
}

export function isHttpsRequest(request: Request): boolean {
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
  if (forwardedProto) return forwardedProto === "https";
  return new URL(request.url).protocol === "https:";
}

function parseOrigin(raw: string): string | null {
  try {
    return new URL(raw).origin.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Guardião CSRF / Same-Origin para rotas de convidados.
 * - Rejeita sempre `Sec-Fetch-Site: cross-site`.
 * - Valida correspondência estrita entre `Origin`/`Referer` e a origem do pedido.
 * - Em mutações HTTP (`POST`/`PUT`/`PATCH`/`DELETE`), exige evidência de mesma origem.
 */
export function assertSameOriginRequest(request: Request): SameOriginResult {
  const secFetchSite = request.headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (secFetchSite === "cross-site") {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, code: "CROSS_ORIGIN_BLOCKED", error: "Origem do pedido não autorizada." },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      ),
    };
  }

  const expectedOrigin = getRequestOrigin(request);
  const originHeader = request.headers.get("origin")?.trim();
  if (originHeader) {
    const parsedOrigin = parseOrigin(originHeader);
    if (!parsedOrigin || parsedOrigin !== expectedOrigin) {
      return {
        ok: false,
        response: NextResponse.json(
          { success: false, code: "CROSS_ORIGIN_BLOCKED", error: "Origem do pedido não autorizada." },
          { status: 403, headers: { "Cache-Control": "no-store" } }
        ),
      };
    }
    return { ok: true };
  }

  const refererHeader = request.headers.get("referer")?.trim();
  if (refererHeader) {
    const parsedReferer = parseOrigin(refererHeader);
    if (!parsedReferer || parsedReferer !== expectedOrigin) {
      return {
        ok: false,
        response: NextResponse.json(
          { success: false, code: "CROSS_ORIGIN_BLOCKED", error: "Referência de origem não autorizada." },
          { status: 403, headers: { "Cache-Control": "no-store" } }
        ),
      };
    }
    return { ok: true };
  }

  if (MUTATION_METHODS.has(request.method.toUpperCase())) {
    if (secFetchSite === "same-origin" || secFetchSite === "none") {
      return { ok: true };
    }
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, code: "ORIGIN_REQUIRED", error: "Cabeçalho de origem obrigatório." },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      ),
    };
  }

  return { ok: true };
}
