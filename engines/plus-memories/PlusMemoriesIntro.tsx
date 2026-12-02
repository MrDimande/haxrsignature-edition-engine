"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import type { MemoriesEventProfile } from "@lib/memories/events/types";

interface PlusMemoriesIntroProps {
  profile: MemoriesEventProfile;
  tableId?: string;
}

export function PlusMemoriesIntro({ profile, tableId }: PlusMemoriesIntroProps) {
  const { copy, theme } = profile;
  const trimmedTable = tableId?.trim() || "";
  const tableLabel = trimmedTable ? profile.tableLabels[trimmedTable] ?? null : null;

  const [capsuleStatus, setCapsuleStatus] = useState<"hidden" | "open" | "closed">("hidden");

  useEffect(() => {
    const tc = copy.timeCapsule;
    if (!tc?.enabled) {
      setCapsuleStatus("hidden");
      return;
    }

    const nowMs = Date.now();
    const opensMs = tc.opensAfterIso ? Date.parse(tc.opensAfterIso) : null;
    const closesMs = tc.closesAfterIso ? Date.parse(tc.closesAfterIso) : null;

    if (opensMs && Number.isFinite(opensMs) && nowMs < opensMs) {
      setCapsuleStatus("hidden");
      return;
    }

    if (closesMs && Number.isFinite(closesMs) && nowMs > closesMs) {
      setCapsuleStatus(tc.closedTitle ? "closed" : "hidden");
      return;
    }

    setCapsuleStatus("open");
  }, [copy.timeCapsule]);

  return (
    <section className="text-center pt-8 pb-10 px-6 max-w-2xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* Monograma Oficial do Evento */}
        <div
          className="relative mx-auto mb-4"
          style={{ width: copy.monogramSizePx, height: copy.monogramSizePx }}
        >
          <Image
            src={copy.monogramSrc}
            alt={copy.monogramAlt}
            fill
            sizes={`${copy.monogramSizePx}px`}
            className="object-contain object-center drop-shadow-xs"
            quality={100}
            unoptimized
            priority
          />
        </div>

        {/* Eyebrow Editorial */}
        <p
          className="font-display text-[10px] sm:text-[11px] font-medium tracking-[0.38em] uppercase mb-2"
          style={{ color: theme.accentText }}
        >
          {copy.eyebrow}
        </p>

        {/* Nomes Oficiais do Casal */}
        <h1
          className="font-display text-2xl sm:text-4xl md:text-[2.75rem] font-light tracking-[0.03em] leading-tight mb-2"
          style={{ color: theme.inkText }}
        >
          {copy.couplePrimary}{" "}
          <span
            className="font-display italic font-normal"
            style={{ color: theme.highlightColor }}
          >
            {copy.coupleConnector}
          </span>{" "}
          {copy.coupleSecondary}
        </h1>

        <p
          className="font-body text-[10px] sm:text-[11px] font-light tracking-[0.26em] uppercase mb-2"
          style={{ color: theme.mutedText }}
        >
          {copy.eventLocationLine}
        </p>

        {copy.biblicalReference && (
          <p
            className="font-display italic text-xs sm:text-sm tracking-[0.08em] mb-5"
            style={{ color: theme.accentText }}
          >
            {copy.biblicalReference}
          </p>
        )}

        {/* Badge de Mesa validado (apenas para eventos com mesa configurada) */}
        {tableLabel && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full shadow-xs mb-6"
            style={{
              backgroundColor: theme.cardBg,
              border: `1px solid ${theme.accentBorderColor}`,
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: theme.accentText }}
            />
            <span
              className="font-display text-xs tracking-wider uppercase font-medium"
              style={{ color: theme.accentText }}
            >
              {copy.tableGuestPrefix} · {tableLabel}
            </span>
          </motion.div>
        )}

        {/* Emolduramento Poético */}
        <div
          className="my-6 border-y py-5 px-4 max-w-xl mx-auto"
          style={{ borderColor: theme.borderColor }}
        >
          <p
            className="font-display italic text-base sm:text-lg font-light leading-relaxed"
            style={{ color: theme.inkText }}
          >
            &ldquo;{copy.introQuote}&rdquo;
          </p>
        </div>

        {/* Banner da Cápsula do Tempo (renderizado pós-hidratação sem mismatch SSR) */}
        {capsuleStatus !== "hidden" && copy.timeCapsule && (
          <div
            className="mb-6 p-4 rounded-xl text-center shadow-xs"
            style={{
              backgroundColor: theme.cardBg,
              border: `1px solid ${theme.borderColor}`,
            }}
          >
            <p
              className="font-display text-[10px] tracking-[0.25em] uppercase font-semibold mb-1"
              style={{ color: theme.accentText }}
            >
              {capsuleStatus === "closed"
                ? copy.timeCapsule.closedTitle
                : copy.timeCapsule.openTitle}
            </p>
            <p
              className="font-body text-xs italic font-light"
              style={{ color: theme.mutedText }}
            >
              &ldquo;
              {capsuleStatus === "closed"
                ? copy.timeCapsule.closedDescription
                : copy.timeCapsule.openDescription}
              &rdquo;
            </p>
          </div>
        )}

        <p
          className="font-body text-xs sm:text-sm tracking-wide max-w-xl mx-auto"
          style={{ color: theme.mutedText }}
        >
          {copy.introInstruction}
        </p>
      </motion.div>
    </section>
  );
}
