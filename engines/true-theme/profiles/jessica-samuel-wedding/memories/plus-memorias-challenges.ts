import {
  JESSICA_SAMUEL_CHALLENGES,
  JESSICA_SAMUEL_TABLE_LABELS,
  JESSICA_SAMUEL_TABLES,
} from "@lib/memories/events/jessica-samuel";
import type { MemoriesChallengeDefinition, MemoriesTableDefinition } from "@lib/memories/events/types";
import {
  getCompletedChallenges,
  markChallengeCompleted,
  replaceCompletedChallenges as replaceCompletedForList,
} from "@lib/memories/progress-storage";

export type MemoryChallenge = MemoriesChallengeDefinition;
export type TableInfo = MemoriesTableDefinition & { frenchName: string };

export const PLUS_MEMORY_CHALLENGES: MemoryChallenge[] = [...JESSICA_SAMUEL_CHALLENGES];

export const WEDDING_TABLES: TableInfo[] = JESSICA_SAMUEL_TABLES.map((t) => ({
  ...t,
  frenchName: t.shortLabel ?? t.id,
}));

export function getTableLabel(tableId: string | undefined | null): string | null {
  if (!tableId) return null;
  return JESSICA_SAMUEL_TABLE_LABELS[tableId] ?? `Mesa ${tableId}`;
}

const DEFAULT_CHALLENGE_IDS = PLUS_MEMORY_CHALLENGES.map((c) => c.id);

export { getCompletedChallenges, markChallengeCompleted };

export function replaceCompletedChallenges(
  slug: string,
  challengeIds: readonly unknown[]
): string[] {
  return replaceCompletedForList(slug, challengeIds, DEFAULT_CHALLENGE_IDS);
}
