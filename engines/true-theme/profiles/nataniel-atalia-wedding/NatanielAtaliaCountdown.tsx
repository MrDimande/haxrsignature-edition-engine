"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import {
  NATANIEL_ATALIA_COUNTDOWN_TARGET_ISO,
  NATANIEL_ATALIA_COUPLE,
  NATANIEL_ATALIA_MEDIA,
} from "@lib/nataniel-atalia-wedding/event-details";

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

  return (
    <section className="count-section" aria-labelledby="count-heading">
      <div className="container">
        <div className="count-grid">
          <div className="count-image">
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
          </div>

          <div className="count-panel">
            <div className="section-title">Contagem regressiva</div>
            <h2 className="script-title" id="count-heading">
              {isPast ? "Momento Celebrado" : "Para o grande dia"}
            </h2>
            <p className="mini-lead">
              {isPast
                ? "Este momento único foi celebrado com amor e bênçãos em 05 e 06 de Dezembro de 2026. Agradecemos a todos que partilharam esta alegria connosco."
                : "Faltam poucos dias para celebrarmos este momento único. Queremos muito ter-te connosco em Xai-Xai e em Maputo."}
            </p>

            <div
              className="count-grid-boxes"
              data-target-date={NATANIEL_ATALIA_COUNTDOWN_TARGET_ISO}
              aria-label={`Contagem regressiva até ${NATANIEL_ATALIA_COUNTDOWN_TARGET_ISO}`}
            >
              <div className="mini-box">
                <strong id="days" suppressHydrationWarning>
                  {timeLeft.days}
                </strong>
                <span>Dias</span>
              </div>
              <div className="mini-box">
                <strong id="hours" suppressHydrationWarning>
                  {timeLeft.hours}
                </strong>
                <span>Horas</span>
              </div>
              <div className="mini-box">
                <strong id="minutes" suppressHydrationWarning>
                  {timeLeft.minutes}
                </strong>
                <span>Minutos</span>
              </div>
              <div className="mini-box">
                <strong id="seconds" suppressHydrationWarning>
                  {timeLeft.seconds}
                </strong>
                <span>Segundos</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
