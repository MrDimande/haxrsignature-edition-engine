"use client";

import React from "react";
import { motion } from "motion/react";
import { Check, Camera } from "lucide-react";
import type {
  MemoriesChallengeDefinition,
  MemoriesEventProfile,
} from "@lib/memories/events/types";

interface PlusMemoriesChallengeGridProps {
  profile: MemoriesEventProfile;
  completedIds: string[];
  onSelectChallenge: (challenge: MemoriesChallengeDefinition) => void;
}

export function PlusMemoriesChallengeGrid({
  profile,
  completedIds,
  onSelectChallenge,
}: PlusMemoriesChallengeGridProps) {
  const { challenges, copy, theme } = profile;

  return (
    <section className="px-4 sm:px-6 max-w-4xl mx-auto my-6">
      <div className="text-center mb-8">
        <p
          className="font-display text-[10px] sm:text-[11px] tracking-[0.32em] uppercase font-medium mb-1"
          style={{ color: theme.accentText }}
        >
          {copy.challengesSection.eyebrow}
        </p>
        <h2
          className="font-display text-xl sm:text-2xl font-light tracking-wide mb-1"
          style={{ color: theme.inkText }}
        >
          {copy.challengesSection.title}
        </h2>
        <p className="font-body text-xs" style={{ color: theme.mutedText }}>
          {copy.challengesSection.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {challenges.map((challenge, index) => {
          const isCompleted = completedIds.includes(challenge.id);

          return (
            <motion.button
              key={challenge.id}
              type="button"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: index * 0.03,
                duration: 0.45,
                ease: [0.16, 1, 0.3, 1],
              }}
              whileHover={{ y: -3, scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onSelectChallenge(challenge)}
              className="w-full text-left p-5 rounded-2xl border transition-all duration-300 cursor-pointer relative overflow-hidden flex flex-col justify-between min-h-[145px] group focus-visible:outline-none focus-visible:ring-2"
              style={{
                backgroundColor: isCompleted ? theme.cardCompletedBg : theme.cardBg,
                borderColor: isCompleted ? theme.accentBorderColor : theme.borderColor,
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className="font-display text-xs tracking-[0.2em] font-medium"
                    style={{ color: theme.accentText }}
                  >
                    DESAFIO {challenge.number}
                  </span>

                  {isCompleted ? (
                    <span className="inline-flex items-center gap-1 text-[9px] tracking-[0.18em] uppercase font-medium px-2.5 py-0.5 rounded-full shadow-2xs plus-memories-badge-completed">
                      <Check className="w-3 h-3" aria-hidden />
                      {copy.challengesSection.badgeCompleted}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[9px] tracking-[0.18em] uppercase font-medium px-2.5 py-0.5 rounded-full plus-memories-badge-pending transition-colors duration-300">
                      <Camera className="w-3 h-3" aria-hidden />
                      {copy.challengesSection.badgePending}
                    </span>
                  )}
                </div>

                <h3
                  className="font-display text-base font-normal leading-snug mb-1.5 transition-colors"
                  style={{ color: theme.inkText }}
                >
                  {challenge.title}
                </h3>

                <p
                  className="font-body text-xs leading-relaxed font-light"
                  style={{ color: theme.mutedText }}
                >
                  {challenge.description}
                </p>
              </div>

              <div
                className="mt-4 pt-3 border-t flex items-center justify-end"
                style={{ borderColor: theme.borderColor }}
              >
                <span
                  className="text-[10px] tracking-[0.2em] uppercase group-hover:translate-x-1.5 transition-transform duration-300 inline-flex items-center gap-1 font-semibold"
                  style={{ color: theme.accentText }}
                >
                  {isCompleted
                    ? copy.challengesSection.ctaCompleted
                    : copy.challengesSection.ctaPending}
                </span>
              </div>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
