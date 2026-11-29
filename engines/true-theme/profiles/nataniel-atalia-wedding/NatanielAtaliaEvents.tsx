"use client";

import React from "react";
import {
  NATANIEL_ATALIA_COUPLE,
  NATANIEL_ATALIA_MOMENTS,
  buildMomentIcsContent,
  type NatanielAtaliaMoment,
} from "@lib/nataniel-atalia-wedding/event-details";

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
  return (
    <section
      className="love-section"
      id="cerimonias"
      aria-labelledby="love-heading"
    >
      <div className="container">
        <div className="section-title">Com amor</div>
        <h2 className="script-title" id="love-heading">
          Celebra connosco estes momentos
        </h2>
        <p className="lead">{NATANIEL_ATALIA_COUPLE.ceremonialMessage}</p>

        <div className="events-grid">
          {NATANIEL_ATALIA_MOMENTS.map((moment) => (
            <article key={moment.id} className="event-card">
              <div className="event-content">
                <div className="event-title">{moment.title}</div>
                <div className="event-meta">{moment.dateLabel}</div>
                <div className="event-time">{moment.time}</div>
                <div className="event-venue">{moment.locationLabel}</div>
                <div className="na-event-card-actions">
                  <a
                    href={moment.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="na-event-action-pill"
                    aria-label={`Abrir localização de ${moment.title} no Google Maps`}
                  >
                    <AtelierPinTinyIcon />
                    <span>Google Maps</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => downloadMomentIcs(moment)}
                    className="na-event-action-pill cursor-pointer"
                    aria-label={`Adicionar ${moment.title} ao calendário (.ics)`}
                  >
                    <AtelierCalendarTinyIcon />
                    <span>Calendário</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
