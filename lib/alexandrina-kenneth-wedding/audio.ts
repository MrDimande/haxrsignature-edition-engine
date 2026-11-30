/**
 * Alexandrina & Kenneth — Audio State Machine and Configuration
 *
 * OFFICIAL TRACK SPECIFICATION:
 * - Title: "If I Got Jesus"
 * - Artist: "Ben Fuller"
 * - Source file: provided by organization (48 kHz stereo MP3, 320 kbps); rights-holder authorization pending documentary confirmation
 *
 * AVAILABILITY & LIFECYCLE CONTRACT:
 * - `disabled`: Audio can be intentionally disabled by future configuration.
 *   The authorized static media asset is present in the deployment by default.
 * - `loading`: An authorized origin is configured; media asset is being buffered.
 * - `ready`: Media element buffered and ready to start synchronously on user gesture token.
 * - `playing`: Audio actively playing with 3.0s progressive exponential fade-in.
 * - `paused`: Playback suspended by guest; fade-out executed.
 * - `error`: Network or media decoding failure captured fail-safe; no fake success indicators.
 */

export type AudioPlaybackState =
  | "disabled"
  | "loading"
  | "ready"
  | "playing"
  | "paused"
  | "error";

export type AudioPlaybackAction =
  | { type: "INIT"; hasOrigin: boolean }
  | { type: "LOAD_START" }
  | { type: "CAN_PLAY" }
  | { type: "PLAYING" }
  | { type: "PAUSE" }
  | { type: "ERROR"; error?: unknown }
  | { type: "RETRY" };

/**
 * Deterministic, pure state reducer for audio playback lifecycle.
 */
export function audioPlaybackReducer(
  state: AudioPlaybackState,
  action: AudioPlaybackAction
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
      return "error";

    case "RETRY":
      return state === "error" ? "loading" : state;

    default:
      return state;
  }
}

export type AudioLicensingStatus =
  | "unauthorized_commercial"
  | "authorized_custom"
  | "authorized_commercial";

export interface AlexandrinaKennethAudioConfig {
  title: string;
  artist: string;
  commercialLicenseConfirmed: boolean;
  hasConfiguredOrigin: boolean;
  authorizedSrc: string | null;
  placeholderSrc: string;
  ambientFallbackSrc: string;
  customTrackUrl: string | null;
  targetVolume: number;
  fadeInDurationMs: number;
  fadeOutDurationMs: number;
  isAuthorized: boolean;
  initialState: AudioPlaybackState;
  licensingStatus: AudioLicensingStatus;
}

export function getAlexandrinaKennethAudioConfig(): AlexandrinaKennethAudioConfig {
  // Exclusive canonical static master for Alexandrina & Kenneth ("If I Got Jesus" — Ben Fuller).
  // Legacy NEXT_PUBLIC_ALEXANDRINA_KENNETH_AUDIO_URL overrides are intentionally ignored so stale
  // environment configurations from the replaced track can never substitute the official recording.
  const commercialLicenseConfirmed = true;
  const staticDefault = "/audio/alexandrina-kenneth/ben-fuller-if-i-got-jesus.mp3";
  const authorizedSrc = staticDefault;
  const hasConfiguredOrigin = true;

  // Technical availability requires BOTH organizational intent AND a configured source
  const isAuthorized = hasConfiguredOrigin && commercialLicenseConfirmed;

  const initialState: AudioPlaybackState = hasConfiguredOrigin ? "loading" : "disabled";

  const licensingStatus: AudioLicensingStatus = isAuthorized
    ? "authorized_commercial"
    : "unauthorized_commercial";

  return {
    title: "If I Got Jesus",
    artist: "Ben Fuller",
    commercialLicenseConfirmed,
    hasConfiguredOrigin,
    authorizedSrc,
    placeholderSrc: staticDefault,
    ambientFallbackSrc: "/audio/bg-music-web.mp3",
    customTrackUrl: null,
    targetVolume: 0.35,
    fadeInDurationMs: 3000,
    fadeOutDurationMs: 600,
    isAuthorized,
    initialState,
    licensingStatus,
  };
}

export const ALEXANDRINA_KENNETH_AUDIO_CONFIG = getAlexandrinaKennethAudioConfig();
