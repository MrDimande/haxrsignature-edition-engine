"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  NATANIEL_ATALIA_CASAMENTO_MOMENT,
  NATANIEL_ATALIA_COUPLE,
  buildMomentGoogleCalendarUrl,
  buildMomentIcsContent,
  type NatanielAtaliaMoment,
} from "@lib/nataniel-atalia-wedding/event-details";
import {
  NATANIEL_ATALIA_VIEWPORT,
  ceremonyDiptychVariants,
  silkPassageVariants,
} from "@lib/nataniel-atalia-wedding/motion";

function downloadMomentIcs(moment: NatanielAtaliaMoment) {
  const ics = buildMomentIcsContent(moment);
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", moment.icsFilename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function AtelierPinTinyIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 10c0 5-8 12-8 12s-8-7-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

function AtelierCalendarTinyIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="17" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

export function NatanielAtaliaEvents() {
  const moment = NATANIEL_ATALIA_CASAMENTO_MOMENT;
  const googleCalendarUrl = buildMomentGoogleCalendarUrl(moment);

  return (
    <section
      className="love-section"
      id="cerimonias"
      aria-labelledby="love-heading"
    >
      <div className="container">
        <motion.div
          className="section-title"
          custom={0}
          variants={silkPassageVariants}
          initial="hidden"
          whileInView="visible"
          viewport={NATANIEL_ATALIA_VIEWPORT}
        >
          A Cerimónia
        </motion.div>
        <motion.h2
          className="script-title"
          id="love-heading"
          custom={0.08}
          variants={silkPassageVariants}
          initial="hidden"
          whileInView="visible"
          viewport={NATANIEL_ATALIA_VIEWPORT}
        >
          Celebra connosco o nosso casamento
        </motion.h2>
        <motion.p
          className="lead"
          custom={0.16}
          variants={silkPassageVariants}
          initial="hidden"
          whileInView="visible"
          viewport={NATANIEL_ATALIA_VIEWPORT}
        >
          {NATANIEL_ATALIA_COUPLE.ceremonialMessage}
        </motion.p>

        <div className="events-grid events-grid--single">
          <motion.article
            key={moment.id}
            className="event-card event-card--single"
            variants={ceremonyDiptychVariants}
            initial="hidden"
            whileInView="visible"
            viewport={NATANIEL_ATALIA_VIEWPORT}
          >
            <div className="event-content">
              <div className="event-title">{moment.title}</div>
              <div className="event-meta">{moment.dateLabel}</div>
              <div className="event-time">{moment.time}</div>
              <div className="event-venue">{moment.locationLabel}</div>
              <div className="na-event-card-actions">
                <motion.a
                  href={moment.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="na-event-action-pill"
                  aria-label={`Abrir localização do ${moment.title} no Google Maps`}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                >
                  <AtelierPinTinyIcon />
                  <span>Google Maps</span>
                </motion.a>
                <motion.a
                  href={googleCalendarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="na-event-action-pill"
                  aria-label={`Adicionar ${moment.title} ao Google Calendar`}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                >
                  <AtelierCalendarTinyIcon />
                  <span>Google Calendar</span>
                </motion.a>
                <motion.button
                  type="button"
                  onClick={() => downloadMomentIcs(moment)}
                  className="na-event-action-pill cursor-pointer"
                  aria-label={`Guardar ${moment.title} no calendário (.ics)`}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                >
                  <AtelierCalendarTinyIcon />
                  <span>Calendário (.ics)</span>
                </motion.button>
              </div>
            </div>
          </motion.article>
        </div>
      </div>
    </section>
  );
}
