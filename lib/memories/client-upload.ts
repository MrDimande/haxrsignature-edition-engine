"use client";

import { memoriesFetch } from "@lib/memories/client-session";

export type ClientMemoryUploadOptions = {
  slug: string;
  file: File;
  challengeId?: string;
  tableId?: string;
  guestName?: string;
  caption?: string;
  participantId?: string;
};

export type ClientMemoryUploadOutcome =
  | {
      status: "confirmed";
      message: string;
      moderationRequired: boolean;
    }
  | {
      status: "queued-offline";
      message: string;
    }
  | {
      status: "error";
      error: string;
      code?: string;
      retryable: boolean;
    };

function isNetworkFailure(err: unknown): boolean {
  if (typeof navigator !== "undefined" && !navigator.onLine) return true;
  return err instanceof TypeError;
}

/**
 * Pipeline unificado de upload do cliente:
 * 1. Obtém sessão + intent assinado
 * 2. Faz PUT directo para R2 com Content-Type resolvido
 * 3. Confirma metadados no servidor (sem falsas confirmações se offline)
 */
export async function uploadMemoryClient({
  slug,
  file,
  challengeId,
  tableId,
  guestName,
  caption,
  participantId,
}: ClientMemoryUploadOptions): Promise<ClientMemoryUploadOutcome> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return {
      status: "queued-offline",
      message: "Sem ligação à internet neste momento.",
    };
  }

  try {
    const intentRes = await memoriesFetch(slug, "/api/memories/upload-intent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug,
        fileName: file.name,
        contentType: file.type,
        fileSizeBytes: file.size,
        guestName,
        caption,
        challengeId,
        tableId,
        participantId,
      }),
    });

    const intentData = await intentRes.json().catch(() => ({}));
    if (!intentRes.ok || !intentData.success) {
      const retryable = intentRes.status === 429 || intentRes.status >= 500;
      return {
        status: "error",
        error: intentData.error || "Não foi possível iniciar o envio.",
        code: intentData.code,
        retryable,
      };
    }

    const { photoId, uploadUrl, resolvedContentType } = intentData;
    const putContentType =
      (typeof resolvedContentType === "string" && resolvedContentType) ||
      file.type ||
      "image/jpeg";

    const storageRes = await fetch(uploadUrl, {
      method: "PUT",
      headers: {
        "Content-Type": putContentType,
      },
      body: file,
    });

    if (!storageRes.ok) {
      return {
        status: "error",
        error: "Falha na transferência do ficheiro. Verifique a sua ligação e tente novamente.",
        code: "STORAGE_PUT_FAILED",
        retryable: storageRes.status >= 500 || storageRes.status === 429,
      };
    }

    const completeRes = await memoriesFetch(slug, "/api/memories/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug,
        photoId,
        guestName,
        caption,
        challengeId,
        tableId,
        participantId,
      }),
    });

    const completeData = await completeRes.json().catch(() => ({}));
    if (!completeRes.ok || !completeData.success) {
      return {
        status: "error",
        error: completeData.error || "Não foi possível confirmar o registo.",
        code: completeData.code,
        retryable: completeRes.status === 429 || completeRes.status >= 500,
      };
    }

    return {
      status: "confirmed",
      message: completeData.message || "MOMENTO GUARDADO",
      moderationRequired: Boolean(completeData.moderationRequired),
    };
  } catch (err) {
    if (isNetworkFailure(err)) {
      return {
        status: "queued-offline",
        message: "Ligação instável durante o envio.",
      };
    }
    return {
      status: "error",
      error: "Não conseguimos guardar este momento. Verifique a sua ligação e tente novamente.",
      retryable: true,
    };
  }
}
