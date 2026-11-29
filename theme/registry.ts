import { primaveraLoboloTheme } from "./definitions/primavera-lobolo";
import { jessicaSamuelWeddingTheme } from "./definitions/jessica-samuel-wedding";
import { brideToBeIllustrationTheme } from "./definitions/bride-to-be-illustration";
import { corporateMinimalTrueTheme } from "./definitions/corporate-minimal";
import { kulayaTrueTheme } from "./definitions/kulaya-traditional";
import { pinkLingerieTrueTheme } from "./definitions/pink-lingerie";
import { roseEleganceFarewellTheme } from "./definitions/rose-elegance-farewell";
import { stanRealMadridTheme } from "./definitions/stan-real-madrid";
import { nianNightOfTheWebTheme } from "./definitions/nian-night-of-the-web";
import { queenKailaneLuzDaGracaTheme } from "./definitions/queen-kailane-luz-da-graca";
import { neidyJoseVinculoTrueTheme } from "./definitions/neidy-jose-vinculo";
import { alexandrinaKennethGoldTheme } from "./definitions/alexandrina-kenneth-gold";
import { babyAyllaCoutureTheme } from "./definitions/baby-aylla-couture";
import { natanielAtaliaMidnightRoseTheme } from "./definitions/nataniel-atalia-midnight-rose";
import type { TrueTheme } from "./true-types";
import type { RegistryThemeKey } from "./registry-types";

/**
 * ThemeRegistry — VISUAL SYSTEM ONLY
 */
export const ThemeRegistry: Record<RegistryThemeKey, TrueTheme> = {
  "pink-lingerie": pinkLingerieTrueTheme,
  "kulaya-traditional": kulayaTrueTheme,
  "corporate-minimal": corporateMinimalTrueTheme,
  "bride-to-be-illustration": brideToBeIllustrationTheme,
  "rose-elegance-farewell": roseEleganceFarewellTheme,
  "primavera-lobolo": primaveraLoboloTheme,
  "jessica-samuel-wedding": jessicaSamuelWeddingTheme,
  "stan-real-madrid": stanRealMadridTheme,
  "nian-night-of-the-web": nianNightOfTheWebTheme,
  "queen-kailane-luz-da-graca": queenKailaneLuzDaGracaTheme,
  "neidy-jose-vinculo": neidyJoseVinculoTrueTheme,
  "alexandrina-kenneth-gold": alexandrinaKennethGoldTheme,
  "baby-aylla-couture": babyAyllaCoutureTheme,
  "nataniel-atalia-midnight-rose": natanielAtaliaMidnightRoseTheme,
};

export type { RegistryThemeKey };

export function getRegistryTheme(name: string): TrueTheme | undefined {
  return ThemeRegistry[name as RegistryThemeKey];
}

export function getThemeKeys(): RegistryThemeKey[] {
  return Object.keys(ThemeRegistry) as RegistryThemeKey[];
}
