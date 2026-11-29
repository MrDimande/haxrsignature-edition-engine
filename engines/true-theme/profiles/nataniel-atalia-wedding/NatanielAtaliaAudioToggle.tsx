"use client";

import React, {
  useEffect,
  useRef,
  useReducer,
  useCallback,
  forwardRef,
  useImperativeHandle,
  useState,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Play, Pause, VolumeX, Loader2 } from "lucide-react";
import { LUXURY_EASE } from "@lib/nataniel-atalia-wedding/motion";
import {
  getNatanielAtaliaAudioConfig,
  audioPlaybackReducer,
  type AudioPlaybackState,
} from "@lib/nataniel-atalia-wedding/audio";

export interface NatanielAtaliaAudioHandle {
  playOnUserGesture: () => Promise<boolean>;
  pause: () => void;
  toggle: () => void;
  isPlaying: () => boolean;
  getState: () => AudioPlaybackState;
}

export interface NatanielAtaliaAudioToggleProps {
  autoStart?: boolean;
  showToggle?: boolean;
}

export const NatanielAtaliaAudioToggle = forwardRef<
  NatanielAtaliaAudioHandle,
  NatanielAtaliaAudioToggleProps
>(function NatanielAtaliaAudioToggle(
  { autoStart = false, showToggle = true },
  ref
) {
  const config = getNatanielAtaliaAudioConfig();
  const [state, dispatch] = useReducer(
    audioPlaybackReducer,
    config.initialState
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isStartingRef = useRef(false);
  const autoStartAttemptedRef = useRef(false);
  const retryCountRef = useRef(0);
  const MAX_MANUAL_RETRIES = 3;

  const showFeedbackToast = useCallback((msg: string) => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setToastMessage(msg);
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage(null);
      toastTimeoutRef.current = null;
    }, 3200);
  }, []);

  const clearFade = useCallback(() => {
    if (fadeIntervalRef.current) {
      clearInterval(fadeIntervalRef.current);
      fadeIntervalRef.current = null;
    }
  }, []);

  const fadeTo = useCallback(
    (targetVolume: number, durationMs: number, onComplete?: () => void) => {
      const audio = audioRef.current;
      if (!audio) return;
      clearFade();
      const startVolume = audio.volume;
      const startTime = Date.now();
      const intervalMs = 40;

      fadeIntervalRef.current = setInterval(() => {
        if (!audio) {
          clearFade();
          return;
        }
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / durationMs, 1);
        const easedProgress = 1 - Math.pow(1 - progress, 2);
        const currentVal =
          startVolume + (targetVolume - startVolume) * easedProgress;
        audio.volume = Math.max(0, Math.min(1, currentVal));

        if (progress >= 1) {
          clearFade();
          onComplete?.();
        }
      }, intervalMs);
    },
    [clearFade]
  );

  const startPlayback = useCallback(async (): Promise<boolean> => {
    if (state === "disabled" || !config.authorizedSrc) {
      return false;
    }

    const audio = audioRef.current;
    if (!audio) return false;

    if ((!audio.paused && audio.currentTime > 0) || isStartingRef.current) {
      return true;
    }

    isStartingRef.current = true;
    dispatch({ type: "LOAD_START" });

    try {
      if (audio.paused) {
        audio.volume = 0;
        const playPromise = audio.play();
        if (playPromise !== undefined) {
          await playPromise;
        }
      }
      dispatch({ type: "PLAYING" });
      fadeTo(config.targetVolume, config.fadeInDurationMs);
      return true;
    } catch (err) {
      console.warn("[Atália & Nataniel Audio] Playback prevented:", err);
      clearFade();
      dispatch({ type: "ERROR", error: err });
      return false;
    } finally {
      isStartingRef.current = false;
    }
  }, [
    clearFade,
    config.authorizedSrc,
    config.fadeInDurationMs,
    config.targetVolume,
    fadeTo,
    state,
  ]);

  const pausePlayback = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    fadeTo(0, config.fadeOutDurationMs, () => {
      audio.pause();
      dispatch({ type: "PAUSE" });
    });
    showFeedbackToast("Música pausada");
  }, [config.fadeOutDurationMs, fadeTo, showFeedbackToast]);

  const resumePlayback = useCallback(async (): Promise<boolean> => {
    if (state === "disabled" || !config.authorizedSrc) {
      return false;
    }

    const audio = audioRef.current;
    if (!audio) return false;

    if (!audio.paused || isStartingRef.current) {
      return true;
    }

    isStartingRef.current = true;
    try {
      audio.volume = 0;
      await audio.play();
      dispatch({ type: "PLAYING" });
      fadeTo(config.targetVolume, Math.min(config.fadeInDurationMs, 1200));
      return true;
    } catch (err) {
      console.warn("[Atália & Nataniel Audio] Resume failed:", err);
      clearFade();
      dispatch({ type: "ERROR", error: err });
      return false;
    } finally {
      isStartingRef.current = false;
    }
  }, [
    clearFade,
    config.authorizedSrc,
    config.fadeInDurationMs,
    config.targetVolume,
    fadeTo,
    state,
  ]);

  const togglePlayback = useCallback(async () => {
    if (state === "disabled" || !config.authorizedSrc) {
      return;
    }

    if (state === "error") {
      if (retryCountRef.current >= MAX_MANUAL_RETRIES) {
        showFeedbackToast("Áudio temporariamente indisponível");
        return;
      }
      retryCountRef.current += 1;
      showFeedbackToast("A restabelecer áudio cerimonial...");
      clearFade();
      dispatch({ type: "RETRY" });

      const audio = audioRef.current;
      if (audio) {
        try {
          audio.load();
        } catch (loadErr) {
          console.warn("[Atália & Nataniel Audio] audio.load() error:", loadErr);
        }
      }
      await startPlayback();
      return;
    }

    if (state === "playing") {
      pausePlayback();
    } else {
      void resumePlayback();
    }
  }, [
    config.authorizedSrc,
    clearFade,
    pausePlayback,
    resumePlayback,
    showFeedbackToast,
    startPlayback,
    state,
  ]);

  useImperativeHandle(
    ref,
    () => ({
      playOnUserGesture: async () => {
        if (state === "disabled" || !config.authorizedSrc) {
          return false;
        }
        return startPlayback();
      },
      pause: () => {
        pausePlayback();
      },
      toggle: () => {
        void togglePlayback();
      },
      isPlaying: () => state === "playing",
      getState: () => state,
    }),
    [
      config.authorizedSrc,
      pausePlayback,
      startPlayback,
      state,
      togglePlayback,
    ]
  );

  useEffect(() => {
    if (
      autoStart &&
      config.hasConfiguredOrigin &&
      state !== "disabled" &&
      !autoStartAttemptedRef.current
    ) {
      autoStartAttemptedRef.current = true;
      void startPlayback();
    }
  }, [autoStart, config.hasConfiguredOrigin, startPlayback, state]);

  useEffect(() => {
    return () => {
      clearFade();
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
    };
  }, [clearFade]);

  if (
    state === "disabled" ||
    !config.hasConfiguredOrigin ||
    !config.authorizedSrc
  ) {
    return null;
  }

  const isError = state === "error";
  const isLoading = state === "loading";
  const isPlaying = state === "playing";

  return (
    <>
      <audio
        ref={audioRef}
        id="bgMusic"
        loop
        playsInline
        preload="auto"
        onCanPlay={() => dispatch({ type: "CAN_PLAY" })}
        onPlay={() => dispatch({ type: "PLAYING" })}
        onPause={() => dispatch({ type: "PAUSE" })}
        onPlaying={() => {
          dispatch({ type: "PLAYING" });
          showFeedbackToast(`${config.title} — ${config.artist}`);
        }}
        onError={(e) => {
          console.warn("[Atália & Nataniel Audio] Native audio error:", e);
          clearFade();
          dispatch({ type: "ERROR", error: e });
        }}
      >
        <source src={config.authorizedSrc} type="audio/mpeg" />
      </audio>

      {showToggle && (
        <motion.button
          type="button"
          className={`audio-toggle cursor-pointer ${
            isPlaying ? "audio-toggle--playing" : ""
          } ${
            isError
              ? "audio-toggle--error border-[#B89B70]/45 text-[#F7F2EA] hover:border-[#D5A3AE]"
              : ""
          }`}
          id="audioToggle"
          onClick={togglePlayback}
          aria-label={
            isError
              ? "Áudio cerimonial temporariamente indisponível. Toque para tentar novamente."
              : isLoading
                ? "A carregar áudio cerimonial"
                : isPlaying
                  ? "Pausar música"
                  : "Tocar música"
          }
          aria-pressed={isPlaying}
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.55, delay: 0.65, ease: LUXURY_EASE }}
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.94 }}
        >
          {isPlaying && (
            <span className="na-audio-pulse-ring" aria-hidden="true" />
          )}
          {isError ? (
            <VolumeX
              className="audio-toggle__icon opacity-75"
              aria-hidden="true"
              size={20}
            />
          ) : isLoading ? (
            <Loader2
              className="audio-toggle__icon animate-spin"
              aria-hidden="true"
              size={20}
            />
          ) : isPlaying ? (
            <Pause
              className="audio-toggle__icon"
              aria-hidden="true"
              size={20}
            />
          ) : (
            <Play className="audio-toggle__icon" aria-hidden="true" size={20} />
          )}
          <span className="audio-toggle__sr sr-only">
            {isError
              ? "Áudio cerimonial indisponível (toque para tentar novamente)"
              : isLoading
                ? "A carregar áudio"
                : isPlaying
                  ? "Música a tocar"
                  : "Música pausada"}
          </span>
        </motion.button>
      )}

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            key="audio-toast"
            className="audio-toast fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[#0C1C2C]/95 text-[#DCC6A1] text-xs tracking-wider uppercase backdrop-blur-md shadow-lg border border-[#B89B70]/35 pointer-events-none select-none"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.35, ease: LUXURY_EASE }}
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
});
