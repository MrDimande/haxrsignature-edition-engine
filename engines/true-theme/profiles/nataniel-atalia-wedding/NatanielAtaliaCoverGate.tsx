"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import {
  NATANIEL_ATALIA_COLORS,
  NATANIEL_ATALIA_COUNTDOWN_TARGET_ISO,
  NATANIEL_ATALIA_COUPLE,
  NATANIEL_ATALIA_MEDIA,
} from "@lib/nataniel-atalia-wedding/event-details";
import {
  ENVELOPE_EASE,
  LUXURY_EASE,
} from "@lib/nataniel-atalia-wedding/motion";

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
    if (isOpen) {
      setIsExiting(false);
    }
  }, [isOpen]);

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
            y: -28,
            pointerEvents: "none",
            transition: { duration: 0.85, ease: ENVELOPE_EASE },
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
            <motion.div
              className="cover-bg"
              aria-hidden="true"
              initial={false}
              exit={{
                scale: 1.045,
                transition: { duration: 0.85, ease: ENVELOPE_EASE },
              }}
            >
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
            </motion.div>

            <div className="cover-vignette" aria-hidden="true" />
            <div className="cover-grain" aria-hidden="true" />

            {/* Moldura arquitetónica fina atelier em Champagne Gold */}
            <motion.div
              className="na-cover-atelier-frame"
              aria-hidden="true"
              initial={false}
              exit={{
                scale: 1.03,
                opacity: 0,
                transition: { duration: 0.6, ease: LUXURY_EASE },
              }}
            />

            {/* Cortinas acetinadas que apenas surgem e deslizam ao abrir o convite */}
            <motion.div
              className="na-envelope-wing na-envelope-wing--top"
              aria-hidden="true"
              initial={{ opacity: 0, y: "0%" }}
              exit={{
                opacity: [0, 0.72, 0],
                y: "-100%",
                transition: { duration: 0.85, ease: ENVELOPE_EASE },
              }}
            />
            <motion.div
              className="na-envelope-wing na-envelope-wing--bottom"
              aria-hidden="true"
              initial={{ opacity: 0, y: "0%" }}
              exit={{
                opacity: [0, 0.72, 0],
                y: "100%",
                transition: { duration: 0.85, ease: ENVELOPE_EASE },
              }}
            />

            {/* Visível imediatamente em SSR (initial={false}); anima com leveza na saída */}
            <motion.div
              className="cover-inner"
              initial={false}
              exit={{
                opacity: 0,
                y: -18,
                scale: 1.02,
                transition: { duration: 0.5, ease: ENVELOPE_EASE },
              }}
            >
              {/* Selo Monograma Oficial A & N */}
              <motion.div
                className="na-cover-seal"
                initial={false}
                exit={{
                  scale: 1.08,
                  opacity: 0,
                  transition: { duration: 0.45, ease: LUXURY_EASE },
                }}
              >
                <span className="na-cover-seal__halo" aria-hidden="true" />
                <Image
                  src={NATANIEL_ATALIA_MEDIA.monograma}
                  alt={NATANIEL_ATALIA_COUPLE.monogram.alt}
                  width={240}
                  height={240}
                  quality={100}
                  unoptimized
                  priority
                  className="na-cover-seal__img"
                />
              </motion.div>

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

              <motion.button
                type="button"
                className="cover-cta cursor-pointer"
                id="openInvite"
                onClick={handleOpen}
                aria-label="Abrir envelope e entrar no convite"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.975 }}
              >
                <span className="cover-cta__shimmer" aria-hidden="true" />
                <span className="cover-cta__text">Abrir convite</span>
              </motion.button>

              <p
                className="cover-date"
                aria-label="Data oficial do casamento"
              >
                05 de Dezembro de 2026 · Xai-Xai
              </p>
            </motion.div>
          </header>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
