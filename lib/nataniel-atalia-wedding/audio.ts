/**
 * Motor de Áudio Cerimonial — Atália Mabessa & Nataniel Cossa
 *
 * Música oficial fornecida pelo cliente:
 * - Artista: Nickelback
 * - Faixa: "Technicolor Steamboat"
 * - Tamanho oficial verificado: 7841409 bytes
 * - SHA-256 verificado: b9b6c0e5adbd6261c7b3c0346689ed39d08bdd553f1ae797a5931536c6b0de08
 *
 * Reutiliza integralmente o contrato de máquina de estados e temporizações
 * da matriz cerimonial oficial (targetVolume: 0.35, fadeIn: 3000ms, fadeOut: 600ms).
 * Nunca reutiliza faixas de outros eventos como fallback nem inventa URLs.
 */

export const NATANIEL_ATALIA_AUDIO_SHA256 =
  "b9b6c0e5adbd6261c7b3c0346689ed39d08bdd553f1ae797a5931536c6b0de08" as const;
export const NATANIEL_ATALIA_AUDIO_BYTES = 7_841_409 as const;

export type AudioPlaybackState =
  | "disabled"
  | "loading"
  | "ready"
  | "playing"
  | "paused"
  | "error";

export type AudioAction =
  | { type: "INIT"; hasOrigin: boolean }
  | { type: "LOAD_START" }
  | { type: "CAN_PLAY" }
  | { type: "PLAYING" }
  | { type: "PAUSE" }
  | { type: "ERROR"; error?: unknown }
  | { type: "RETRY" };

export interface NatanielAtaliaAudioConfig {
  /** URL exclusivo configurado via NEXT_PUBLIC_NATANIEL_ATALIA_AUDIO_SRC; null se ausente */
  authorizedSrc: string | null;
  hasConfiguredOrigin: boolean;
  licensingStatus: "licensed" | "pending-client-master";
  title: string;
  artist: string;
  targetVolume: number;
  fadeInDurationMs: number;
  fadeOutDurationMs: number;
  initialState: AudioPlaybackState;
}

export function getNatanielAtaliaAudioConfig(
  overrideSrc?: string | null
): NatanielAtaliaAudioConfig {
  const rawConfigured =
    overrideSrc !== undefined
      ? overrideSrc
      : typeof process !== "undefined"
        ? process.env.NEXT_PUBLIC_NATANIEL_ATALIA_AUDIO_SRC || null
        : null;

  const trimmed = rawConfigured ? rawConfigured.trim() : null;
  const hasOrigin = Boolean(trimmed && trimmed.length > 0);

  return {
    authorizedSrc: hasOrigin ? trimmed : null,
    hasConfiguredOrigin: hasOrigin,
    licensingStatus: hasOrigin ? "licensed" : "pending-client-master",
    title: "Technicolor Steamboat",
    artist: "Nickelback",
    targetVolume: 0.35,
    fadeInDurationMs: 3000,
    fadeOutDurationMs: 600,
    initialState: hasOrigin ? "loading" : "disabled",
  };
}

export function audioPlaybackReducer(
  state: AudioPlaybackState,
  action: AudioAction
): AudioPlaybackState {
  switch (action.type) {
    case "INIT":
      return action.hasOrigin ? "loading" : "disabled";

    case "LOAD_START":
      if (state === "disabled") return "disabled";
      return "loading";

    case "CAN_PLAY":
      if (state === "disabled" || state === "error") return state;
      if (state === "loading") return "ready";
      return state;

    case "PLAYING":
      if (state === "disabled") return "disabled";
      return "playing";

    case "PAUSE":
      if (state === "disabled") return "disabled";
      return "paused";

    case "ERROR":
      return state === "disabled" ? "disabled" : "error";

    case "RETRY":
      return state === "error" ? "loading" : state;

    default:
      return state;
  }
}
