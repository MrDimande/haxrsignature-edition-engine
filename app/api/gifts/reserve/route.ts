import { NextResponse } from "next/server";
import { reserveGift } from "@lib/gifts";
import { sendGiftReserveNotificationEmail } from "@lib/gifts/send-notification";
import { reserveJessicaSamuelGift } from "@lib/jessica-samuel-wedding/gifts/inventory";
import { reserveAlexandrinaKennethGift } from "@lib/alexandrina-kenneth-wedding/gifts/inventory";
import {
  NATANIEL_ATALIA_REGISTRY_KEY,
  isNatanielAtaliaDraftLocked,
  isNatanielAtaliaGiftReservationsOpen,
  reserveNatanielAtaliaGift,
} from "@lib/nataniel-atalia-wedding/gifts/inventory";
import { sendNatanielAtaliaGiftNotificationEmail } from "@lib/nataniel-atalia-wedding/gifts/send-notification";
import { resolveInvitationContext } from "@lib/context-resolver";
import { validateGiftReservationPayload } from "@core/contracts/gifts.contract";
import { publicMutationRateLimit } from "@lib/security/mutation-rate-limit";
import { RATE_LIMITS, rateLimitResponse } from "@lib/security/rate-limit";
import { AYLLA_GIFTS_CONFIG } from "@lib/aylla/gifts/config";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawSlug = typeof body.slug === "string" ? body.slug : typeof body.registry === "string" ? body.registry : "jessicachadelingerie";

    const context = resolveInvitationContext(rawSlug);
    if (!context || !context.giftsRegistryKey) {
      return NextResponse.json(
        { success: false, error: "Lista de presentes não encontrada para este convite." },
        { status: 404 }
      );
    }

    const registryKey = context.giftsRegistryKey;
    // Phase A has no authenticated reservation service. Reject before reading
    // browser-supplied identity fields or executing any mutation path.
    if (registryKey === AYLLA_GIFTS_CONFIG.registryKey) {
      return NextResponse.json(
        {
          success: false,
          code: "GIFT_REGISTRY_CLOSED",
          error: "A lista de presentes da Aylla ainda não está disponível.",
        },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }
    if (
      registryKey === NATANIEL_ATALIA_REGISTRY_KEY &&
      (isNatanielAtaliaDraftLocked() || !isNatanielAtaliaGiftReservationsOpen())
    ) {
      return NextResponse.json(
        {
          success: false,
          code: "GIFT_REGISTRY_CLOSED",
          error: isNatanielAtaliaDraftLocked()
            ? "A lista de presentes de Atália & Nataniel encontra-se em modo de preparação (draft) e ainda não aceita reservas."
            : "As reservas online de presentes encontram-se bloqueadas até autorização expressa da organização.",
        },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }
    const requiresPhone = registryKey === "jessica-samuel";

    const validation = validateGiftReservationPayload(body, { requiresPhone });
    if (!validation.ok) {
      return NextResponse.json(
        { success: false, error: validation.error },
        { status: validation.status }
      );
    }

    const { itemId, guestName, guestPhone, quantity, message } = validation.sanitized;

    const limit = await publicMutationRateLimit(
      {
        scope: "gifts",
        slug: context.slug,
        action: "reserve",
        request,
      },
      RATE_LIMITS.giftReserve
    );
    if (!limit.allowed) {
      return rateLimitResponse(limit, { code: "RATE_LIMITED" });
    }

    if (registryKey === "alexandrina-kenneth") {
      try {
        const result = await reserveAlexandrinaKennethGift({
          itemId,
          guestName,
          guestPhone,
          quantity,
          message,
          slug: context.slug,
        });

        if (!result.success) {
          return NextResponse.json(
            {
              success: false,
              code: result.code,
              error: result.error,
              items: result.items,
              available: result.available,
            },
            { status: 409 }
          );
        }

        return NextResponse.json(
          {
            success: true,
            message: result.message,
            alreadyReserved: result.alreadyReserved,
            items: result.items,
          },
          { status: 200 }
        );
      } catch (akReserveError) {
        console.error(
          "[Alexandrina & Kenneth Gifts] Fail-closed: Reserve unavailable:",
          akReserveError
        );
        return NextResponse.json(
          {
            success: false,
            code: "GIFT_REGISTRY_UNAVAILABLE",
            error:
              "A lista de presentes está temporariamente indisponível. Por favor, tente novamente dentro de instantes.",
          },
          {
            status: 503,
            headers: {
              "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
            },
          }
        );
      }
    }

    if (registryKey === NATANIEL_ATALIA_REGISTRY_KEY) {
      const requestedEventId =
        typeof (body as Record<string, unknown>)?.eventId === "string"
          ? ((body as Record<string, unknown>).eventId as string)
          : undefined;
      try {
        const result = await reserveNatanielAtaliaGift({
          itemId,
          guestName,
          guestPhone,
          quantity,
          message,
          slug: context.slug,
          eventId: requestedEventId,
        });

        if (!result.success) {
          const status =
            result.code === "GIFT_REGISTRY_CLOSED" ||
            result.code === "CROSS_EVENT_OPERATION" ||
            result.code === "INVALID_SLUG"
              ? 403
              : result.code === "GIFT_NOT_FOUND"
                ? 404
                : result.code === "GIFT_INVALID_QUANTITY" ||
                    result.code === "GIFT_INVALID_PAYLOAD" ||
                    result.code === "INVALID_EVENT_UUID"
                  ? 400
                  : 409;
          return NextResponse.json(
            {
              success: false,
              code: result.code,
              error: result.error,
              items: result.items,
              available: result.available,
            },
            { status }
          );
        }

        if (!result.alreadyReserved) {
          sendNatanielAtaliaGiftNotificationEmail({
            reservedBy: guestName,
            giftName: result.reservation.itemName,
            quantity: result.reservation.quantity,
            message,
            slug: context.slug,
          }).catch((err) => {
            console.error("[Atália & Nataniel Gifts] Notification email error:", err);
          });
        }

        return NextResponse.json(
          {
            success: true,
            message: result.message,
            alreadyReserved: result.alreadyReserved,
            items: result.items,
          },
          { status: 200 }
        );
      } catch (naReserveError) {
        console.error(
          "[Atália & Nataniel Gifts] Fail-closed: Reserve unavailable:",
          naReserveError
        );
        return NextResponse.json(
          {
            success: false,
            code: "GIFT_REGISTRY_UNAVAILABLE",
            error:
              "A lista de presentes está temporariamente indisponível. Por favor, tente novamente dentro de instantes.",
          },
          {
            status: 503,
            headers: {
              "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
            },
          }
        );
      }
    }

    if (registryKey === "jessica-samuel") {
      const result = await reserveJessicaSamuelGift({
        itemId,
        guestName,
        guestPhone: guestPhone || "",
        quantity,
        message,
        slug: context.slug,
      });

      if (!result.success) {
        const status = result.code === "GIFT_REGISTRY_CLOSED" ? 410 : 409;
        return NextResponse.json(
          {
            success: false,
            code: result.code,
            error: result.error,
            items: result.items,
            available: result.available,
          },
          { status }
        );
      }

      return NextResponse.json(
        {
          success: true,
          message: "Presente reservado com sucesso!",
          items: result.items,
        },
        { status: 200 }
      );
    }

    // Default to the standard registry resolver (e.g. rose-elegance)
    const result = await reserveGift(itemId, guestName, registryKey);
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error, gifts: result.gifts },
        { status: 409 }
      );
    }

    if (result.giftName) {
      sendGiftReserveNotificationEmail({
        reservedBy: guestName,
        giftName: result.giftName,
        slug: context.slug,
      }).catch((err) => {
        console.error("[Gifts] Notification email error:", err);
      });
    }

    return NextResponse.json(
      { success: true, message: "Presente reservado com sucesso!", gifts: result.gifts },
      { status: 200 }
    );
  } catch (error) {
    console.error("POST /api/gifts/reserve error:", error);
    return NextResponse.json(
      { success: false, error: "Ocorreu um erro ao processar a reserva do seu presente." },
      { status: 500 }
    );
  }
}
