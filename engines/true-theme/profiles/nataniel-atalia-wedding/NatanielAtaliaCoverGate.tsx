"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  NATANIEL_ATALIA_COLORS,
  NATANIEL_ATALIA_COUNTDOWN_TARGET_ISO,
  NATANIEL_ATALIA_COUPLE,
  NATANIEL_ATALIA_MEDIA,
} from "@lib/nataniel-atalia-wedding/event-details";

const WEDDING_DATE = new Date(NATANIEL_ATALIA_COUNTDOWN_TARGET_ISO);

interface NatanielAtaliaCoverGateProps {
  isOpen: boolean;
  onOpen: () => void;
}

export function NatanielAtaliaCoverGate({
  isOpen,
  onOpen,
}: NatanielAtaliaCoverGateProps) {
  const [daysRemaining, setDaysRemaining] = useState("00");
  const [isPast, setIsPast] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  const handleOpen = () => {
    setIsExiting(true);
    onOpen();
  };

  useEffect(() => {
    const calculateDays = () => {
      const now = Date.now();
      const diffMs = WEDDING_DATE.getTime() - now;
      if (diffMs <= 0) {
        setDaysRemaining("00");
        setIsPast(true);
      } else {
        const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
        setDaysRemaining(String(days).padStart(2, "0"));
        setIsPast(false);
      }
    };

    calculateDays();
    const interval = setInterval(calculateDays, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (isOpen) {
      const origOverflow = document.body.style.overflow;
      const origHtmlOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = origOverflow;
        document.documentElement.style.overflow = origHtmlOverflow;
      };
    }
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="nataniel-atalia-cover-gate"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            y: -24,
            pointerEvents: "none",
            transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
          }}
          className={`fixed inset-0 z-50 overflow-hidden flex items-center justify-center select-none ${
            isExiting ? "pointer-events-none" : ""
          }`}
          style={{
            backgroundColor: NATANIEL_ATALIA_COLORS.midnightDeep,
            height: "100vh",
            maxHeight: "100dvh",
            width: "100vw",
          }}
        >
          <header className="cover-hero" id="topo" aria-label="Capa do convite">
            <div className="cover-bg" aria-hidden="true">
              <picture>
                <source
                  media="(orientation: landscape) and (min-width: 560px)"
                  srcSet={NATANIEL_ATALIA_MEDIA.capa}
                />
                <img
                  src={NATANIEL_ATALIA_MEDIA.capa}
                  alt={NATANIEL_ATALIA_COUPLE.fullNames}
                  className="cover-bg-img"
                  loading="eager"
                  fetchPriority="high"
                />
              </picture>
            </div>
            <div className="cover-vignette" aria-hidden="true" />
            <div className="cover-grain" aria-hidden="true" />
            <div className="cover-inner">
              <p className="cover-kicker">Família e amigos, o casamento de</p>

              <div className="cover-names-wrap">
                <div className="cover-names">
                  <span className="cover-name-line">
                    {NATANIEL_ATALIA_COUPLE.bride.fullName}
                  </span>
                  <span className="cover-name-amp">&amp;</span>
                  <span className="cover-name-line">
                    {NATANIEL_ATALIA_COUPLE.groom.fullName}
                  </span>
                </div>
              </div>

              <div
                className="cover-countdown"
                aria-label="Contagem regressiva"
                data-target-date={NATANIEL_ATALIA_COUNTDOWN_TARGET_ISO}
              >
                <div
                  className="cover-countdown-box"
                  role="group"
                  aria-label={isPast ? "Evento celebrado" : "Dias restantes"}
                >
                  <div
                    className="cover-days"
                    id="heroDays"
                    suppressHydrationWarning
                  >
                    {daysRemaining}
                  </div>
                  <div className="cover-days-label" suppressHydrationWarning>
                    {isPast ? "CELEBRADO" : "DIAS"}
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="cover-cta cursor-pointer"
                id="openInvite"
                onClick={handleOpen}
                aria-label="Entrar e ver convite"
              >
                <span className="cover-cta__shimmer" aria-hidden="true" />
                <span className="cover-cta__text">Ver convite</span>
              </button>

              <p className="cover-date" aria-label="Data principal do casamento">
                05 de Dezembro de 2026
              </p>
            </div>
          </header>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
