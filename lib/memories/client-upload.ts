"use client";

import { memoriesFetch } from "@lib/memories/client-session";
import { IMMUTABLE_MEMORY_SLUG } from "./storage/path-security";

export type ClientMemoryUploadProgress = {
  phase: "hashing" | "uploading" | "verifying";
  percent?: number;
};

export type ClientMemoryUploadOptions = {
  slug: string;
  file: File;
  challengeId?: string;
  tableId?: string;
  guestName?: string;
  caption?: string;
  participantId?: string;
  privateConsent?: true;
  maxImageFileSizeBytes?: number;
  maxVideoFileSizeBytes?: number;
  onProgress?: (progress: ClientMemoryUploadProgress) => void;
};

export function validateClientMediaLimits(
  file: Pick<File, "name" | "type" | "size">,
  limits: { maxImageFileSizeBytes: number; maxVideoFileSizeBytes: number },
): string | null {
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return "O ficheiro seleccionado está vazio ou inválido.";
  }
  const isVideo = file.type.startsWith("video/") || /\.(mp4|mov|webm)$/i.test(file.name);
  const limit = isVideo ? limits.maxVideoFileSizeBytes : limits.maxImageFileSizeBytes;
  if (file.size > limit) {
    const mb = Math.max(1, Math.round(limit / (1024 * 1024)));
    return isVideo
      ? `O vídeo excede o limite de ${mb} MB.`
      : `A fotografia excede o limite de ${mb} MB.`;
  }
  return null;
}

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
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  return err instanceof TypeError;
}

async function retryInterruptedRequest(send: () => Promise<Response>): Promise<Response> {
  try {
    return await send();
  } catch (error) {
    if (!(error instanceof TypeError) || (typeof navigator !== "undefined" && navigator.onLine === false)) {
      throw error;
    }
    return send();
  }
}

async function putWithProgress(
  uploadUrl: string,
  headers: Record<string, string>,
  file: File,
  onProgress?: ClientMemoryUploadOptions["onProgress"],
): Promise<Response> {
  if (typeof XMLHttpRequest === "undefined") {
    return fetch(uploadUrl, { method: "PUT", headers, body: file });
  }
  return new Promise<Response>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", uploadUrl, true);
    for (const [key, value] of Object.entries(headers)) {
      xhr.setRequestHeader(key, value);
    }
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress?.({ phase: "uploading", percent: Math.min(100, Math.round((event.loaded / event.total) * 100)) });
      }
    };
    xhr.onload = () => resolve(new Response(null, { status: xhr.status, statusText: xhr.statusText }));
    xhr.onerror = () => reject(new TypeError("Network error during upload"));
    xhr.onabort = () => reject(new TypeError("Upload aborted"));
    xhr.ontimeout = () => reject(new TypeError("Upload timeout"));
    xhr.send(file);
  });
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
  privateConsent,
  maxImageFileSizeBytes,
  maxVideoFileSizeBytes,
  onProgress,
}: ClientMemoryUploadOptions): Promise<ClientMemoryUploadOutcome> {
  if (typeof maxImageFileSizeBytes === "number" && typeof maxVideoFileSizeBytes === "number") {
    const limitError = validateClientMediaLimits(file, {
      maxImageFileSizeBytes,
      maxVideoFileSizeBytes,
    });
    if (limitError) {
      return {
        status: "error",
        error: limitError,
        code: "FILE_TOO_LARGE",
        retryable: false,
      };
    }
  }

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return {
      status: "queued-offline",
      message: "Sem ligação à internet neste momento.",
    };
  }

  try {
    const send = (path: string, init: RequestInit) => privateConsent
      ? fetch(path, { ...init, credentials: "same-origin" })
      : memoriesFetch(slug, path, init);
    const immutable = slug === IMMUTABLE_MEMORY_SLUG;
    let sha256: string | undefined;
    if (immutable) {
      if (!globalThis.crypto?.subtle) {
        return {
          status: "error",
          error: "Abra o convite numa ligação segura para enviar a sua memória.",
          retryable: false,
        };
      }
      onProgress?.({ phase: "hashing" });
      const digest = await globalThis.crypto.subtle.digest("SHA-256", await file.arrayBuffer());
      sha256 = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
    }

    const intentRes = await send("/api/memories/upload-intent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug,
        fileName: file.name,
        contentType: file.type,
        fileSizeBytes: file.size,
        privateConsent,
        sha256,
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

    const { photoId, uploadUrl, resolvedContentType, ifNoneMatch, intentProof } = intentData;
    if (immutable && ifNoneMatch !== "*") {
      return {
        status: "error",
        error: "Não foi possível preparar um envio seguro. Tente novamente.",
        code: "STORAGE_PUT_FAILED",
        retryable: true,
      };
    }
    const putContentType =
      (typeof resolvedContentType === "string" && resolvedContentType) ||
      file.type ||
      "image/jpeg";

    onProgress?.({ phase: "uploading", percent: 0 });
    const putHeaders: Record<string, string> = {
      "Content-Type": putContentType,
      ...(ifNoneMatch === "*" ? { "If-None-Match": "*" } : {}),
    };
    const put = () => putWithProgress(uploadUrl, putHeaders, file, onProgress);
    const storageRes = immutable ? await retryInterruptedRequest(put) : await put();

    // R2 may already have committed this key after losing the response to the first PUT.
    // A bucket lock can produce 409 instead of the ordinary create-only response 412.
    const shouldVerify = immutable && (storageRes.status === 412 || storageRes.status === 409);
    if (!storageRes.ok && !shouldVerify) {
      return {
        status: "error",
        error: "Falha na transferência do ficheiro. Verifique a sua ligação e tente novamente.",
        code: "STORAGE_PUT_FAILED",
        retryable: storageRes.status >= 500 || storageRes.status === 429,
      };
    }

    onProgress?.({ phase: "verifying" });
    const complete = () => send("/api/memories/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug,
        photoId,
        intentProof,
        guestName,
        caption,
        challengeId,
        tableId,
        participantId,
      }),
    });

    const completeRes = immutable ? await retryInterruptedRequest(complete) : await complete();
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
