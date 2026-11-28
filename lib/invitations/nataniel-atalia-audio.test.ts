import crypto from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";

import {
  NATANIEL_ATALIA_AUDIO_BYTES,
  NATANIEL_ATALIA_AUDIO_SHA256,
  getNatanielAtaliaAudioConfig,
  audioPlaybackReducer,
  type AudioPlaybackState,
} from "../nataniel-atalia-wedding/audio";
import {
  GET as getLocalAudioRoute,
  HEAD as headLocalAudioRoute,
} from "../../app/api/nataniel-atalia/audio/route";

describe("Atália & Nataniel — Ceremonial Audio Configuration & State Machine", () => {
  const origEnv = process.env.NEXT_PUBLIC_NATANIEL_ATALIA_AUDIO_SRC;
  const origLocalPath = process.env.NATANIEL_ATALIA_LOCAL_AUDIO_PATH;
  const origNodeEnv = process.env.NODE_ENV;
  const origVercelEnv = process.env.VERCEL_ENV;
  const origVercel = process.env.VERCEL;
  const tempDirs: string[] = [];

  afterEach(async () => {
    if (origEnv === undefined) {
      delete process.env.NEXT_PUBLIC_NATANIEL_ATALIA_AUDIO_SRC;
    } else {
      process.env.NEXT_PUBLIC_NATANIEL_ATALIA_AUDIO_SRC = origEnv;
    }
    if (origLocalPath === undefined) {
      delete process.env.NATANIEL_ATALIA_LOCAL_AUDIO_PATH;
    } else {
      process.env.NATANIEL_ATALIA_LOCAL_AUDIO_PATH = origLocalPath;
    }
    (process.env as Record<string, string | undefined>).NODE_ENV = origNodeEnv;
    if (origVercelEnv === undefined) {
      delete process.env.VERCEL_ENV;
    } else {
      process.env.VERCEL_ENV = origVercelEnv;
    }
    if (origVercel === undefined) {
      delete process.env.VERCEL;
    } else {
      process.env.VERCEL = origVercel;
    }
    for (const d of tempDirs) {
      await fsp.rm(d, { recursive: true, force: true }).catch(() => {});
    }
    tempDirs.length = 0;
  });

  it("stays safely disabled when NEXT_PUBLIC_NATANIEL_ATALIA_AUDIO_SRC is absent or blank (never borrows from other events)", () => {
    delete process.env.NEXT_PUBLIC_NATANIEL_ATALIA_AUDIO_SRC;
    const cfg = getNatanielAtaliaAudioConfig();
    assert.equal(cfg.title, "Technicolor Steamboat");
    assert.equal(cfg.artist, "Nickelback");
    assert.equal(cfg.title.includes("Official Audio"), false);
    assert.equal(cfg.hasConfiguredOrigin, false);
    assert.equal(cfg.authorizedSrc, null);
    assert.equal(cfg.licensingStatus, "pending-client-master");
    assert.equal(cfg.initialState, "disabled");

    const blank = getNatanielAtaliaAudioConfig("   ");
    assert.equal(blank.authorizedSrc, null);
    assert.equal(blank.initialState, "disabled");
  });

  it("activates loading state and preserves exact Alexandrina & Kenneth fade timings when configured", () => {
    process.env.NEXT_PUBLIC_NATANIEL_ATALIA_AUDIO_SRC =
      "/api/nataniel-atalia/audio";
    const cfg = getNatanielAtaliaAudioConfig();
    assert.equal(cfg.hasConfiguredOrigin, true);
    assert.equal(cfg.licensingStatus, "licensed");
    assert.equal(cfg.initialState, "loading");
    assert.equal(cfg.authorizedSrc, "/api/nataniel-atalia/audio");
    assert.equal(cfg.targetVolume, 0.35);
    assert.equal(cfg.fadeInDurationMs, 3000);
    assert.equal(cfg.fadeOutDurationMs, 600);
    assert.equal(cfg.title, "Technicolor Steamboat");
    assert.equal(cfg.artist, "Nickelback");
  });

  it("enforces fail-closed reducer lifecycle, error non-masking, and no duplicate playback state corruption", () => {
    assert.equal(
      audioPlaybackReducer("disabled", { type: "INIT", hasOrigin: false }),
      "disabled"
    );
    assert.equal(
      audioPlaybackReducer("disabled", { type: "INIT", hasOrigin: true }),
      "loading"
    );
    assert.equal(
      audioPlaybackReducer("disabled", { type: "PLAYING" }),
      "disabled"
    );
    assert.equal(
      audioPlaybackReducer("disabled", { type: "LOAD_START" }),
      "disabled"
    );

    let state: AudioPlaybackState = "loading";
    state = audioPlaybackReducer(state, { type: "CAN_PLAY" });
    assert.equal(state, "ready");
    state = audioPlaybackReducer(state, { type: "PLAYING" });
    assert.equal(state, "playing");
    state = audioPlaybackReducer(state, { type: "PAUSE" });
    assert.equal(state, "paused");
    state = audioPlaybackReducer(state, { type: "ERROR" });
    assert.equal(state, "error");
    // Error must not be masked by stray CAN_PLAY
    assert.equal(audioPlaybackReducer(state, { type: "CAN_PLAY" }), "error");
    // RETRY recovers back to loading
    state = audioPlaybackReducer(state, { type: "RETRY" });
    assert.equal(state, "loading");
    // RETRY from non-error preserves current state
    assert.equal(audioPlaybackReducer("ready", { type: "RETRY" }), "ready");
  });

  it("serves local verified client MP3 over HTTP 200/206 with audio/mpeg MIME, and blocks hash mismatches or production drafts", async () => {
    // 1. Verify official SHA-256 constant matches specification
    assert.equal(
      NATANIEL_ATALIA_AUDIO_SHA256,
      "b9b6c0e5adbd6261c7b3c0346689ed39d08bdd553f1ae797a5931536c6b0de08"
    );
    assert.equal(NATANIEL_ATALIA_AUDIO_BYTES, 7841409);

    // 1.5 Verify official static asset on disk (when checked out with audio assets)
    const staticAsset = path.join(
      process.cwd(),
      "public",
      "audio",
      "nataniel-atalia",
      "technicolor-steamboat.mp3"
    );
    if (fs.existsSync(staticAsset)) {
      const staticStat = fs.statSync(staticAsset);
      assert.equal(staticStat.size, NATANIEL_ATALIA_AUDIO_BYTES);
      const staticHash = crypto
        .createHash("sha256")
        .update(fs.readFileSync(staticAsset))
        .digest("hex");
      assert.equal(staticHash, NATANIEL_ATALIA_AUDIO_SHA256);

      process.env.NEXT_PUBLIC_NATANIEL_ATALIA_AUDIO_SRC =
        "/audio/nataniel-atalia/technicolor-steamboat.mp3";
      const staticCfg = getNatanielAtaliaAudioConfig();
      assert.equal(staticCfg.hasConfiguredOrigin, true);
      assert.equal(
        staticCfg.authorizedSrc,
        "/audio/nataniel-atalia/technicolor-steamboat.mp3"
      );
      assert.equal(staticCfg.initialState, "loading");
    }

    // 2. When workstation file is available, confirm exact SHA-256 and HTTP 200/206 streaming
    const clientFile =
      "C:/Users/Aldim/Downloads/Nickelback - Technicolor Steamboat (Official Audio) - Nickelback.mp3";
    if (fs.existsSync(clientFile)) {
      const stat = fs.statSync(clientFile);
      assert.equal(stat.size, NATANIEL_ATALIA_AUDIO_BYTES);
      const actualHash = crypto
        .createHash("sha256")
        .update(fs.readFileSync(clientFile))
        .digest("hex");
      assert.equal(actualHash, NATANIEL_ATALIA_AUDIO_SHA256);

      process.env.NATANIEL_ATALIA_LOCAL_AUDIO_PATH = clientFile;
      delete process.env.VERCEL_ENV;
      (process.env as Record<string, string | undefined>).NODE_ENV = "test";

      const headRes = await headLocalAudioRoute();
      assert.equal(headRes.status, 200);
      assert.equal(headRes.headers.get("content-type"), "audio/mpeg");
      assert.equal(headRes.headers.get("accept-ranges"), "bytes");
      assert.equal(
        headRes.headers.get("content-length"),
        String(NATANIEL_ATALIA_AUDIO_BYTES)
      );

      const partialRes = await getLocalAudioRoute(
        new Request("http://localhost:3099/api/nataniel-atalia/audio", {
          headers: { Range: "bytes=0-1023" },
        })
      );
      assert.equal(partialRes.status, 206);
      assert.equal(partialRes.headers.get("content-type"), "audio/mpeg");
      assert.equal(
        partialRes.headers.get("content-range"),
        `bytes 0-1023/${NATANIEL_ATALIA_AUDIO_BYTES}`
      );
      const chunk = Buffer.from(await partialRes.arrayBuffer());
      assert.equal(chunk.length, 1024);

      // Fail-closed in Vercel Production while draft
      process.env.VERCEL_ENV = "production";
      (process.env as Record<string, string | undefined>).NODE_ENV = "production";
      const prodDraftRes = await getLocalAudioRoute(
        new Request("https://edition.haxrsignature.com/api/nataniel-atalia/audio")
      );
      assert.equal(prodDraftRes.status, 404);
    }

    // Fail-closed in Vercel runtime (Preview/Production) and against invalid/traversal paths
    process.env.VERCEL_ENV = "preview";
    const previewRes = await getLocalAudioRoute(
      new Request("https://preview.edition.haxrsignature.com/api/nataniel-atalia/audio")
    );
    assert.equal(previewRes.status, 404);

    delete process.env.VERCEL_ENV;
    (process.env as Record<string, string | undefined>).NODE_ENV = "test";
    process.env.VERCEL = "1";
    const vercelFlagRes = await getLocalAudioRoute(
      new Request("https://edition.haxrsignature.com/api/nataniel-atalia/audio")
    );
    assert.equal(vercelFlagRes.status, 404);
    delete process.env.VERCEL;

    process.env.NATANIEL_ATALIA_LOCAL_AUDIO_PATH = "/etc/passwd";
    const nonMp3Res = await getLocalAudioRoute(
      new Request("http://localhost:3099/api/nataniel-atalia/audio")
    );
    assert.equal(nonMp3Res.status, 404);

    process.env.NATANIEL_ATALIA_LOCAL_AUDIO_PATH = "../secret.mp3";
    const traversalRes = await getLocalAudioRoute(
      new Request("http://localhost:3099/api/nataniel-atalia/audio")
    );
    assert.equal(traversalRes.status, 404);

    // 3. Corrupt/forged file size or hash must fail with 500
    delete process.env.VERCEL_ENV;
    delete process.env.VERCEL;
    (process.env as Record<string, string | undefined>).NODE_ENV = "test";
    const tmpDir = await fsp.mkdtemp(path.join(os.tmpdir(), "na-audio-"));
    tempDirs.push(tmpDir);
    const badFile = path.join(tmpDir, "tampered.mp3");
    await fsp.writeFile(badFile, Buffer.from("not-the-official-mp3"));
    process.env.NATANIEL_ATALIA_LOCAL_AUDIO_PATH = badFile;

    const badRes = await getLocalAudioRoute(
      new Request("http://localhost:3099/api/nataniel-atalia/audio")
    );
    assert.equal(badRes.status, 500);
  });
});
