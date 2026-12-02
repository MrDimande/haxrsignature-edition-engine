import type { MemoriesEventProfile } from "./types";
import { JESSICA_SAMUEL_MEMORIES_PROFILE } from "./jessica-samuel";
import { NEIDY_JOSE_MEMORIES_PROFILE } from "./neidy-jose";

const EVENT_PROFILES: Readonly<Record<string, MemoriesEventProfile>> = {
  jessicasamuelwedding: JESSICA_SAMUEL_MEMORIES_PROFILE,
  neidyejosewedding: NEIDY_JOSE_MEMORIES_PROFILE,
};

export function getMemoriesEventProfile(slug: string): MemoriesEventProfile | null {
  const key = slug.trim().toLowerCase();
  return EVENT_PROFILES[key] ?? null;
}

export function getChallengeLabelsMap(
  profile: MemoriesEventProfile | null
): Readonly<Record<string, { number: string; title: string }>> {
  return profile?.challengeLabels ?? {};
}
