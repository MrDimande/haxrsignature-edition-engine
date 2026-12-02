"use client";

import React from "react";
import { motion } from "motion/react";
import { PlusCircle } from "lucide-react";
import type { MemoriesEventProfile } from "@lib/memories/events/types";

interface PlusMemoriesProgressProps {
  profile: MemoriesEventProfile;
  completedCount: number;
  totalCount: number;
  onOpenFreeMoment: () => void;
}

export function PlusMemoriesProgress({
  profile,
  completedCount,
  totalCount,
  onOpenFreeMoment,
}: PlusMemoriesProgressProps) {
  const { copy, theme } = profile;
  const safeTotal = Math.max(1, totalCount);
  const percentage = Math.min(100, Math.round((completedCount / safeTotal) * 100));
  const counterLabel =
    completedCount === 1
      ? copy.progressSection.counterUnitSingular
      : copy.progressSection.counterUnitPlural;

  return (
    <section className="px-4 sm:px-6 max-w-4xl mx-auto my-10 space-y-8">
      {/* Barra de Progresso Pessoal */}
      <div
        className="p-6 rounded-xl text-center"
        style={{
          backgroundColor: theme.cardBg,
          border: `1px solid ${theme.borderColor}`,
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 max-w-md mx-auto">
          <span
            className="font-display text-xs tracking-[0.2em] uppercase"
            style={{ color: theme.mutedText }}
          >
            {copy.progressSection.title}
          </span>
          <span
            className="font-display text-xs tracking-[0.08em] font-medium"
            style={{ color: theme.accentText }}
          >
            {completedCount} de {totalCount} {counterLabel}
          </span>
        </div>

        <div
          className="w-full max-w-md h-2 rounded-full mx-auto overflow-hidden"
          style={{ backgroundColor: theme.accentSoftBg }}
        >
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="h-full rounded-full"
            style={{ backgroundColor: theme.accentBg }}
          />
        </div>
      </div>

      {/* Momento Espontâneo / Outro Momento */}
      <div
        className="p-8 rounded-xl text-center relative overflow-hidden"
        style={{
          backgroundColor: theme.cardCompletedBg,
          border: `1px solid ${theme.accentBorderColor}`,
        }}
      >
        <div
          className="w-10 h-10 mx-auto mb-3 rounded-full flex items-center justify-center"
          style={{ backgroundColor: theme.accentSoftBg }}
        >
          <PlusCircle className="w-5 h-5" style={{ color: theme.accentText }} aria-hidden />
        </div>

        <h3
          className="font-display text-xl sm:text-2xl font-light mb-2"
          style={{ color: theme.inkText }}
        >
          {copy.spontaneousSection.title}
        </h3>

        <p
          className="font-body text-xs sm:text-sm italic max-w-md mx-auto mb-6"
          style={{ color: theme.mutedText }}
        >
          &ldquo;{copy.spontaneousSection.description}&rdquo;
        </p>

        <button
          type="button"
          onClick={onOpenFreeMoment}
          className="inline-flex items-center justify-center gap-2 px-8 py-3.5 font-display text-[10px] sm:text-[11px] tracking-[0.24em] uppercase rounded-sm plus-memories-btn-primary"
        >
          <PlusCircle className="w-4 h-4" aria-hidden />
          <span>{copy.spontaneousSection.ctaLabel}</span>
        </button>
      </div>
    </section>
  );
}
