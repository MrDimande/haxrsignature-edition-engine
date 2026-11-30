import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { describe, it, afterEach } from "node:test";
import {
  ALEXANDRINA_KENNETH_AUDIO_CONFIG,
  getAlexandrinaKennethAudioConfig,
  audioPlaybackReducer,
  type AudioPlaybackState,
  type AudioPlaybackAction,
} from "./audio";
import { alexandrinaKennethGoldTheme } from "../../theme/definitions/alexandrina-kenneth-gold";

const OFFICIAL_AUDIO_SRC = "/audio/alexandrina-kenneth/ben-fuller-if-i-got-jesus.mp3";

describe("Alexandrina & Kenneth — Audio Availability & State Machine Contract", () => {
  const originalUrlEnv = process.env.NEXT_PUBLIC_ALEXANDRINA_KENNETH_AUDIO_URL;
  const originalLocalEnv = process.env.NEXT_PUBLIC_ALEXANDRINA_KENNETH_AUDIO_ALLOW_LOCAL;

  afterEach(() => {
    if (originalUrlEnv !== undefined) {
      process.env.NEXT_PUBLIC_ALEXANDRINA_KENNETH_AUDIO_URL = originalUrlEnv;
    } else {
      delete process.env.NEXT_PUBLIC_ALEXANDRINA_KENNETH_AUDIO_URL;
    }

    if (originalLocalEnv !== undefined) {
      process.env.NEXT_PUBLIC_ALEXANDRINA_KENNETH_AUDIO_ALLOW_LOCAL = originalLocalEnv;
    } else {
      delete process.env.NEXT_PUBLIC_ALEXANDRINA_KENNETH_AUDIO_ALLOW_LOCAL;
    }
  });

  // 1. Canonical static source, even when environment overrides are absent
  it("1. Origem estática: defaults to the bundled master without an environment variable", () => {
    delete process.env.NEXT_PUBLIC_ALEXANDRINA_KENNETH_AUDIO_URL;
    delete process.env.NEXT_PUBLIC_ALEXANDRINA_KENNETH_AUDIO_ALLOW_LOCAL;

    const config = getAlexandrinaKennethAudioConfig();
    assert.equal(config.hasConfiguredOrigin, true);
    assert.equal(config.authorizedSrc, OFFICIAL_AUDIO_SRC);
    assert.equal(config.placeholderSrc, OFFICIAL_AUDIO_SRC);
    assert.equal(config.customTrackUrl, null);
    assert.equal(config.initialState, "loading");
    assert.equal(config.isAuthorized, true);
    assert.equal(config.licensingStatus, "authorized_commercial");
    assert.equal(ALEXANDRINA_KENNETH_AUDIO_CONFIG.authorizedSrc, OFFICIAL_AUDIO_SRC);
    assert.equal(audioPlaybackReducer("disabled", { type: "INIT", hasOrigin: true }), "loading");
  });

  // 2. Protecção contra variável antiga NEXT_PUBLIC_ALEXANDRINA_KENNETH_AUDIO_URL
  it("2. Origem exclusiva: ignores legacy NEXT_PUBLIC_ALEXANDRINA_KENNETH_AUDIO_URL overrides", () => {
    process.env.NEXT_PUBLIC_ALEXANDRINA_KENNETH_AUDIO_URL =
      "https://assets.haxrsignature.com/audio/alexandrina-kenneth/legacy-override.mp3";

    const config = getAlexandrinaKennethAudioConfig();
    assert.equal(config.hasConfiguredOrigin, true);
    assert.equal(config.authorizedSrc, OFFICIAL_AUDIO_SRC);
    assert.equal(config.customTrackUrl, null);
    assert.equal(config.initialState, "loading");
    assert.equal(config.isAuthorized, true);
    assert.equal(config.licensingStatus, "authorized_commercial");

    // Reducer test: INIT with hasOrigin=true yields 'loading'
    const state = audioPlaybackReducer("disabled", { type: "INIT", hasOrigin: true });
    assert.equal(state, "loading");
  });

  // 3. Recurso carregado → ready
  it("3. Recurso carregado → ready: transitions from loading to ready on CAN_PLAY event", () => {
    const s1 = audioPlaybackReducer("loading", { type: "CAN_PLAY" });
    assert.equal(s1, "ready", "CAN_PLAY event on loading state must transition to 'ready'");
  });

  // 4. Reprodução confirmada → playing
  it("4. Reprodução confirmada → playing: transitions to playing on PLAYING event", () => {
    const s1 = audioPlaybackReducer("ready", { type: "PLAYING" });
    assert.equal(s1, "playing");

    const s2 = audioPlaybackReducer("loading", { type: "PLAYING" });
    assert.equal(s2, "playing");
  });

  // 5. Pausa → paused
  it("5. Pausa → paused: transitions from playing to paused on PAUSE event", () => {
    const s1 = audioPlaybackReducer("playing", { type: "PAUSE" });
    assert.equal(s1, "paused");
  });

  // 6. Falha HTTP/MediaError → error
  it("6. Falha HTTP/MediaError → error: transitions to error state on network or decoding failures", () => {
    const s1 = audioPlaybackReducer("loading", { type: "ERROR", error: new Error("HTTP 404") });
    assert.equal(s1, "error");

    const s2 = audioPlaybackReducer("playing", { type: "ERROR", error: new Error("Decode error") });
    assert.equal(s2, "error");
  });

  // 7. Erro de reprodução → sem falsa indicação de sucesso
  it("7. Erro de reprodução → sem falsa indicação de sucesso: rejects playing transitions when disabled or erroring", () => {
    // When disabled, rogue playback events must remain disabled
    const s1 = audioPlaybackReducer("disabled", { type: "PLAYING" });
    assert.equal(s1, "disabled", "Disabled state must never enter 'playing'");

    const s2 = audioPlaybackReducer("disabled", { type: "LOAD_START" });
    assert.equal(s2, "disabled");

    // In error state, CAN_PLAY does not mask the error
    const s3 = audioPlaybackReducer("error", { type: "CAN_PLAY" });
    assert.equal(s3, "error", "Error state must not be masked by stray CAN_PLAY");
  });

  // 8. Retoma → sem duplicação
  it("8. Retoma → sem duplicação: allows controlled resume and retry from paused or error", () => {
    // From paused -> playing
    const s1 = audioPlaybackReducer("paused", { type: "PLAYING" });
    assert.equal(s1, "playing");

    // From error -> RETRY transitions to loading
    const s2 = audioPlaybackReducer("error", { type: "RETRY" });
    assert.equal(s2, "loading");
  });

  // 9. Falha do áudio → convite permanece operacional
  it("9. Falha do áudio → convite permanece operacional: reducer is pure, deterministic, and handles unknown actions gracefully", () => {
    const s1 = audioPlaybackReducer("error", { type: "ERROR", error: "repeated error" });
    assert.equal(s1, "error");

    // Unknown action preserves state without throwing
    const s2 = audioPlaybackReducer("ready", { type: "UNKNOWN" as any });
    assert.equal(s2, "ready");
  });

  // 10. Empty environment override falls back to bundled production asset
  it("10. Empty Production override: uses the canonical local static route", () => {
    process.env.NEXT_PUBLIC_ALEXANDRINA_KENNETH_AUDIO_URL = "   ";
    delete process.env.NEXT_PUBLIC_ALEXANDRINA_KENNETH_AUDIO_ALLOW_LOCAL;

    const config = getAlexandrinaKennethAudioConfig();
    assert.equal(config.authorizedSrc, OFFICIAL_AUDIO_SRC);
    assert.equal(config.hasConfiguredOrigin, true);
    assert.equal(config.initialState, "loading");
  });

  // 11. Local source remains canonical even with the legacy opt-in switch
  it("11. Local engineering workstation uses the static master route", () => {
    delete process.env.NEXT_PUBLIC_ALEXANDRINA_KENNETH_AUDIO_URL;
    process.env.NEXT_PUBLIC_ALEXANDRINA_KENNETH_AUDIO_ALLOW_LOCAL = "1";

    const config = getAlexandrinaKennethAudioConfig();
    assert.equal(config.authorizedSrc, OFFICIAL_AUDIO_SRC);
    assert.equal(config.hasConfiguredOrigin, true);
    assert.equal(config.initialState, "loading");
    assert.equal(config.isAuthorized, true);
  });

  // 12. Invariant Musical Identity & Theme Metadata
  it("12. Invariant Musical Identity: retains canonical title, artist, and theme metadata", () => {
    const config = getAlexandrinaKennethAudioConfig();
    assert.equal(config.title, "If I Got Jesus");
    assert.equal(config.artist, "Ben Fuller");
    assert.equal(config.targetVolume, 0.35);
    assert.equal(config.fadeInDurationMs, 3000);
    assert.equal(config.fadeOutDurationMs, 600);

    assert.equal(alexandrinaKennethGoldTheme.audio.src, OFFICIAL_AUDIO_SRC);
    assert.equal(alexandrinaKennethGoldTheme.audio.volume, 0.35);
    assert.equal(alexandrinaKennethGoldTheme.audio.audioStartMode, "explicit-user-choice");
    assert.equal(alexandrinaKennethGoldTheme.audio.credit?.title, "If I Got Jesus");
    assert.equal(alexandrinaKennethGoldTheme.audio.credit?.artist, "Ben Fuller");
    assert.equal(
      alexandrinaKennethGoldTheme.audio.credit?.rightsHolder,
      "Respectivos titulares dos direitos (a confirmar documentalmente)"
    );
    assert.equal(
      /ben fuller/i.test(alexandrinaKennethGoldTheme.audio.credit?.rightsHolder ?? ""),
      false,
      "rightsHolder must not attribute ownership to Ben Fuller / Ben Fuller Music without documentary confirmation"
    );
  });

  // 13. Physical local master file cryptographic integrity verification
  it("13. Release master file SHA-256 and byte-size integrity verification", () => {
    const audioDir = path.resolve(process.cwd(), "public/audio/alexandrina-kenneth");
    const mp3Path = path.join(audioDir, "ben-fuller-if-i-got-jesus.mp3");

    assert.ok(fs.existsSync(mp3Path), "Official Ben Fuller master must be present in public/audio/alexandrina-kenneth");
    assert.equal(
      fs.existsSync(path.join(audioDir, "say-you-wont-let-go.mp3")),
      false,
      "Replaced James Arthur MP3 must not remain in public/audio/alexandrina-kenneth"
    );
    assert.equal(
      fs.existsSync(path.join(audioDir, "say-you-wont-let-go-placeholder.mp3")),
      false,
      "Legacy placeholder MP3 must not remain in public/audio/alexandrina-kenneth"
    );

    const fileBuffer = fs.readFileSync(mp3Path);
    const actualHash = crypto
      .createHash("sha256")
      .update(fileBuffer)
      .digest("hex");

    const EXPECTED_HASH = "2a533b6c62338e3ce262fbb3e0365c7fd9e639e4e843d72ceb685dea1357cbba";
    const EXPECTED_SIZE = 9_103_804;

    assert.equal(
      fileBuffer.length,
      EXPECTED_SIZE,
      `Local master must match authenticated bit-exact size (${EXPECTED_SIZE} bytes). Actual: ${fileBuffer.length}`
    );

    assert.equal(
      actualHash,
      EXPECTED_HASH,
      `Local master recording SHA-256 hash must match authenticated master bit-for-bit. Expected: ${EXPECTED_HASH}, Actual: ${actualHash}`
    );
  });
});
