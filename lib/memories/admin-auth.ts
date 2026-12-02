import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

export type MemoriesAdminAuthResult =
  | { ok: true }
  | { ok: false; response: NextResponse };

export function noStoreJsonResponse(
  body: Record<string, unknown>,
  status: number
): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function secretsMatch(provided: string, expected: string): boolean {
  const providedBuffer = Buffer.from(provided, "utf8");
  const expectedBuffer = Buffer.from(expected, "utf8");
  if (providedBuffer.length !== expectedBuffer.length) return false;
  return timingSafeEqual(providedBuffer, expectedBuffer);
}

/**
 * Autenticação administrativa canónica para endpoints do Plus Memories.
 * Falha de forma segura (503) se `ADMIN_MODERATION_SECRET` não estiver definido.
 * Aceita exclusivamente `Authorization: Bearer <token>`.
 */
export function requireMemoriesAdmin(request: Request): MemoriesAdminAuthResult {
  const expectedSecret = process.env.ADMIN_MODERATION_SECRET?.trim();
  if (!expectedSecret) {
    return {
      ok: false,
      response: noStoreJsonResponse(
        { success: false, error: "Serviço administrativo indisponível." },
        503
      ),
    };
  }

  const authorization = request.headers.get("authorization")?.trim() ?? "";
  const match = /^Bearer\s+([^\s]+)$/i.exec(authorization);
  const providedSecret = match?.[1] ?? "";

  if (!providedSecret || !secretsMatch(providedSecret, expectedSecret)) {
    return {
      ok: false,
      response: noStoreJsonResponse(
        { success: false, error: "Acesso não autorizado." },
        401
      ),
    };
  }

  return { ok: true };
}
