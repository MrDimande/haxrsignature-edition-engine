"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  NATANIEL_ATALIA_COUNTDOWN_TARGET_ISO,
  NATANIEL_ATALIA_COUPLE,
  NATANIEL_ATALIA_MEDIA,
} from "@lib/nataniel-atalia-wedding/event-details";
import {
  NATANIEL_ATALIA_VIEWPORT,
  galleryUnmaskVariants,
  silkPassageVariants,
} from "@lib/nataniel-atalia-wedding/motion";

const COUNTDOWN_TARGET = new Date(NATANIEL_ATALIA_COUNTDOWN_TARGET_ISO);

export function NatanielAtaliaCountdown() {
  const [isPast, setIsPast] = useState(false);
  const [timeLeft, setTimeLeft] = useState({
    days: "00",
    hours: "00",
    minutes: "00",
    seconds: "00",
  });

  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      const diffMs = COUNTDOWN_TARGET.getTime() - now;

      if (diffMs <= 0) {
        setIsPast(true);
        setTimeLeft({
          days: "00",
          hours: "00",
          minutes: "00",
          seconds: "00",
        });
        return;
      }

      setIsPast(false);
      const totalSec = Math.floor(diffMs / 1000);
      const d = Math.floor(totalSec / 86400);
      const h = Math.floor((totalSec % 86400) / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      const s = totalSec % 60;

      setTimeLeft({
        days: String(d).padStart(2, "0"),
        hours: String(h).padStart(2, "0"),
        minutes: String(m).padStart(2, "0"),
        seconds: String(s).padStart(2, "0"),
      });
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, []);

  const units = [
    { id: "days", value: timeLeft.days, label: "Dias", delay: 0.1 },
    { id: "hours", value: timeLeft.hours, label: "Horas", delay: 0.16 },
    { id: "minutes", value: timeLeft.minutes, label: "Minutos", delay: 0.22 },
    { id: "seconds", value: timeLeft.seconds, label: "Segundos", delay: 0.28 },
  ] as const;

  return (
    <section className="count-section" aria-labelledby="count-heading">
      <div className="container">
        <div className="count-grid">
          <motion.div
            className="count-image"
            custom={0.04}
            variants={galleryUnmaskVariants}
            initial="hidden"
            whileInView="visible"
            viewport={NATANIEL_ATALIA_VIEWPORT}
          >
            <Image
              src={NATANIEL_ATALIA_MEDIA.osNoivos}
              alt={`${NATANIEL_ATALIA_COUPLE.editorialName} — Contagem Regressiva`}
              width={3771}
              height={5160}
              quality={100}
              unoptimized
              loading="lazy"
              className="w-full h-auto object-cover"
            />
          </motion.div>

          <div className="count-panel">
            <motion.div
              className="section-title"
              custom={0}
              variants={silkPassageVariants}
              initial="hidden"
              whileInView="visible"
              viewport={NATANIEL_ATALIA_VIEWPORT}
            >
              Contagem regressiva
            </motion.div>
            <motion.h2
              className="script-title"
              id="count-heading"
              custom={0.08}
              variants={silkPassageVariants}
              initial="hidden"
              whileInView="visible"
              viewport={NATANIEL_ATALIA_VIEWPORT}
            >
              {isPast ? "Momento Celebrado" : "Para o grande dia"}
            </motion.h2>
            <motion.p
              className="mini-lead"
              custom={0.14}
              variants={silkPassageVariants}
              initial="hidden"
              whileInView="visible"
              viewport={NATANIEL_ATALIA_VIEWPORT}
            >
              {isPast
                ? "Este momento único foi celebrado com amor e bênçãos em 05 de Dezembro de 2026 em Xai-Xai. Agradecemos a todos que partilharam esta alegria connosco."
                : "Faltam poucos dias para celebrarmos este momento único em Xai-Xai. Queremos muito ter-te connosco."}
            </motion.p>

            <div
              className="count-grid-boxes"
              data-target-date={NATANIEL_ATALIA_COUNTDOWN_TARGET_ISO}
              aria-label={`Contagem regressiva até ${NATANIEL_ATALIA_COUNTDOWN_TARGET_ISO}`}
            >
              {units.map((unit) => (
                <motion.div
                  key={unit.id}
                  className="mini-box"
                  custom={unit.delay}
                  variants={silkPassageVariants}
                  initial="hidden"
                  whileInView="visible"
                  viewport={NATANIEL_ATALIA_VIEWPORT}
                >
                  <strong id={unit.id} suppressHydrationWarning>
                    {unit.value}
                  </strong>
                  <span>{unit.label}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
