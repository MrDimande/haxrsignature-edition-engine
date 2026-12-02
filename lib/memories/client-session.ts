"use client";

const pendingSessions = new Map<string, Promise<boolean>>();
const confirmedSessions = new Set<string>();

/**
 * Garante uma sessão HTTP-only scoped ao evento antes de chamar `/api/memories/*`.
 * Agrupa pedidos simultâneos no arranque para evitar rajadas duplicadas.
 */
export async function ensureMemoriesGuestSession(
  slug: string,
  forceRefresh = false
): Promise<boolean> {
  const key = slug.trim().toLowerCase();
  if (!key) return false;

  if (forceRefresh) {
    confirmedSessions.delete(key);
    pendingSessions.delete(key);
  }

  if (confirmedSessions.has(key)) {
    return true;
  }

  const inFlight = pendingSessions.get(key);
  if (inFlight) {
    return inFlight;
  }

  const promise = (async () => {
    try {
      const res = await fetch("/api/memories/session", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: key }),
      });

      if (res.ok) {
        confirmedSessions.add(key);
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      pendingSessions.delete(key);
    }
  })();

  pendingSessions.set(key, promise);
  return promise;
}

/**
 * Executa pedidos a `/api/memories/*` garantindo sessão do evento e renovando
 * automaticamente uma vez se o cookie tiver expirado (HTTP 401).
 */
export async function memoriesFetch(
  slug: string,
  input: string,
  init?: RequestInit
): Promise<Response> {
  await ensureMemoriesGuestSession(slug);

  const firstAttempt = await fetch(input, {
    ...init,
    credentials: "same-origin",
  });

  if (firstAttempt.status !== 401) {
    return firstAttempt;
  }

  const refreshed = await ensureMemoriesGuestSession(slug, true);
  if (!refreshed) {
    return firstAttempt;
  }

  return fetch(input, {
    ...init,
    credentials: "same-origin",
  });
}
