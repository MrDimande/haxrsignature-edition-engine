function storageKey(slug: string): string {
  return `haxr_memories_${slug}`;
}

export function getCompletedChallenges(slug: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(storageKey(slug));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function replaceCompletedChallenges(
  slug: string,
  challengeIds: readonly unknown[],
  allowedIdsList: readonly string[]
): string[] {
  const allowedIds = new Set(allowedIdsList);
  const completedIds = Array.from(
    new Set(challengeIds.map(String).filter((challengeId) => allowedIds.has(challengeId)))
  );

  if (typeof window === "undefined") return completedIds;

  try {
    localStorage.setItem(storageKey(slug), JSON.stringify(completedIds));
  } catch {
    // Estado em memória mantém-se mesmo sem localStorage.
  }

  return completedIds;
}

export function markChallengeCompleted(slug: string, challengeId: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const current = getCompletedChallenges(slug);
    if (!current.includes(challengeId)) {
      const updated = [...current, challengeId];
      localStorage.setItem(storageKey(slug), JSON.stringify(updated));
      return updated;
    }
    return current;
  } catch {
    return [];
  }
}
