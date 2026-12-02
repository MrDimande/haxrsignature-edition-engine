"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Camera, X, Compass } from "lucide-react";
import type { PublicMemoryItem } from "@lib/memories/gallery";
import type { MemoriesEventProfile } from "@lib/memories/events/types";
import { memoriesFetch } from "@lib/memories/client-session";

interface PlusMemoriesToastProps {
  profile: MemoriesEventProfile;
  refreshTrigger?: number;
}

export function PlusMemoriesToast({ profile, refreshTrigger = 0 }: PlusMemoriesToastProps) {
  const { slug, copy, theme, challenges, tableLabels } = profile;

  const [activeToast, setActiveToast] = useState<{
    id: string;
    author: string;
    tableText: string;
    challengeTitle: string;
    challengeNumber: string;
    nextChallengeNumber: string;
    caption?: string;
  } | null>(null);

  useEffect(() => {
    if (!copy.liveGallery.showToast) return;

    let dismissTimer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;

    async function checkForRecentMemory() {
      try {
        const res = await memoriesFetch(
          slug,
          `/api/memories?slug=${encodeURIComponent(slug)}&limit=1`
        );
        const data = await res.json();
        if (cancelled) return;

        if (data.success && Array.isArray(data.memories) && data.memories.length > 0) {
          const latest: PublicMemoryItem = data.memories[0];
          const challenge = challenges.find((c) => c.id === latest.challengeId);
          const currentNumber = challenge ? challenge.number : challenges[0]?.number ?? "01";
          const total = challenges.length || 12;

          const currentNumInt = parseInt(currentNumber, 10) || 1;
          const nextNumInt = currentNumInt < total ? currentNumInt + 1 : 1;
          const nextNumber = nextNumInt < 10 ? `0${nextNumInt}` : `${nextNumInt}`;

          const author = latest.guestName ? latest.guestName : "Um convidado";
          const tableText = latest.tableId ? tableLabels[latest.tableId] ?? "" : "";

          setActiveToast({
            id: latest.id,
            author,
            tableText,
            challengeTitle: challenge ? challenge.title : "Momento Especial",
            challengeNumber: currentNumber,
            nextChallengeNumber: nextNumber,
            caption: latest.caption || undefined,
          });

          dismissTimer = setTimeout(() => {
            setActiveToast(null);
          }, 7000);
        }
      } catch (err) {
        console.error("Toast error checking memories:", err);
      }
    }

    void checkForRecentMemory();

    return () => {
      cancelled = true;
      if (dismissTimer) clearTimeout(dismissTimer);
    };
  }, [challenges, copy.liveGallery.showToast, refreshTrigger, slug, tableLabels]);

  if (!copy.liveGallery.showToast || !activeToast) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -40, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -40, scale: 0.95 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="fixed top-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-50 backdrop-blur-md border shadow-xl rounded-2xl p-4"
        style={{
          backgroundColor: theme.cardBg,
          borderColor: theme.borderColor,
          color: theme.inkText,
        }}
      >
        <div className="flex items-start gap-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 shadow-sm mt-0.5"
            style={{
              backgroundColor: theme.accentBg,
              color: theme.ctaText,
            }}
          >
            <Camera className="w-5 h-5" aria-hidden />
          </div>

          <div className="flex-1 min-w-0 pr-4">
            <div className="flex items-center gap-2 mb-0.5">
              <span
                className="font-display text-[9px] tracking-[0.24em] uppercase font-medium"
                style={{ color: theme.accentText }}
              >
                {copy.liveGallery.toastEyebrow}
              </span>
            </div>

            <p className="font-display text-sm font-medium leading-snug">
              {activeToast.author}{" "}
              {activeToast.tableText && (
                <span className="font-normal" style={{ color: theme.accentText }}>
                  ({activeToast.tableText})
                </span>
              )}
            </p>

            <p className="font-body text-xs mt-0.5" style={{ color: theme.mutedText }}>
              Cumprido o <strong style={{ color: theme.inkText }}>Desafio #{activeToast.challengeNumber}</strong>: &ldquo;{activeToast.challengeTitle}&rdquo;
            </p>

            {activeToast.caption && (
              <p
                className="font-body text-xs italic mt-1 p-1.5 rounded border"
                style={{
                  color: theme.accentText,
                  backgroundColor: theme.mutedSurfaceBg,
                  borderColor: theme.borderColor,
                }}
              >
                &ldquo;{activeToast.caption}&rdquo;
              </p>
            )}

            <div
              className="mt-2.5 pt-2 border-t flex items-center gap-1.5 text-[11px] font-display"
              style={{
                borderColor: theme.borderColor,
                color: theme.accentText,
              }}
            >
              <Compass className="w-3.5 h-3.5 shrink-0" style={{ color: theme.highlightColor }} aria-hidden />
              <span>
                {copy.liveGallery.toastPromptPrefix} <strong>Desafio #{activeToast.nextChallengeNumber}</strong>?
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveToast(null)}
            className="p-1 opacity-45 hover:opacity-100 transition-opacity rounded-full shrink-0"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
