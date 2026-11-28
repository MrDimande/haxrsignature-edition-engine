"use client";

import React, { useRef, useState } from "react";
import {
  NATANIEL_ATALIA_COLORS,
  NATANIEL_ATALIA_MOMENTS,
  buildMomentGoogleCalendarUrl,
  buildMomentIcsContent,
  type NatanielAtaliaMoment,
  type NatanielAtaliaMomentId,
} from "@lib/nataniel-atalia-wedding/event-details";

function HauteCoutureMapPinIcon({
  className = "w-5 h-5",
  size = 20,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M20 10c0 4.993-5.5 11-8 11s-8-6.007-8-11a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function HauteCoutureCompassIcon({
  className = "w-5 h-5",
  size = 20,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9.5" />
      <polygon
        points="15.8 8.2 13.4 13.4 8.2 15.8 10.6 10.6 15.8 8.2"
        strokeWidth="1.2"
        fill="currentColor"
        fillOpacity="0.15"
      />
    </svg>
  );
}

function HauteCoutureClockIcon({
  className = "w-4 h-4",
  size = 18,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9.5" />
      <polyline points="12 6.5 12 12 15.5 14" />
    </svg>
  );
}

function HauteCoutureCalendarIcon({
  className = "w-4 h-4",
  size = 16,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="17" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

function HauteCoutureMapIcon({
  className = "w-4 h-4",
  size = 16,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
      <line x1="9" y1="3" x2="9" y2="18" />
      <line x1="15" y1="6" x2="15" y2="21" />
    </svg>
  );
}

function HauteCoutureNavigationIcon({
  className = "w-4 h-4",
  size = 16,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <polygon points="3 11 21 3 13 21 11 13 3 11" />
    </svg>
  );
}

function HauteCoutureVerifiedIcon({
  className = "w-3.5 h-3.5",
  size = 13,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9.5" />
      <polyline points="8 12 11 15 16 9" />
    </svg>
  );
}

function HauteCouturePlusIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function HauteCoutureMinusIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function HauteCoutureResetIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

function HauteCoutureExpandIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="15 3 21 3 21 9" />
      <polyline points="9 21 3 21 3 15" />
      <line x1="21" y1="3" x2="14" y2="10" />
      <line x1="3" y1="21" x2="10" y2="14" />
    </svg>
  );
}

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

export function NatanielAtaliaLocation() {
  const [selectedMomentId, setSelectedMomentId] =
    useState<NatanielAtaliaMomentId>("casamento");
  const [mapScale, setMapScale] = useState(1);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedMoment =
    NATANIEL_ATALIA_MOMENTS.find((m) => m.id === selectedMomentId) ||
    NATANIEL_ATALIA_MOMENTS[0];

  const googleCalendarUrl = buildMomentGoogleCalendarUrl(selectedMoment);

  const zoomIn = () => setMapScale((prev) => Math.min(3, prev * 1.2));
  const zoomOut = () => setMapScale((prev) => Math.max(0.5, prev * 0.8));
  const resetMap = () => setMapScale(1);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  return (
    <section
      className="location-section"
      id="localizacao"
      aria-labelledby="location-heading"
    >
      <div className="container">
        <div className="section-title">Localização</div>
        <h2 className="script-title" id="location-heading">
          Onde nos encontramos
        </h2>
        <p className="lead">
          Conhece as coordenadas oficiais do Casamento em Xai-Xai e do Xiguiane
          no Bairro do Fomento Sial.
        </p>

        {/* Seletor dos Dois Momentos */}
        <div
          className="na-ceremony-tabs-wrap flex flex-wrap items-center justify-center gap-3 mb-8"
          role="tablist"
          aria-label="Selecione o momento da celebração"
        >
          {NATANIEL_ATALIA_MOMENTS.map((moment) => {
            const isSelected = moment.id === selectedMomentId;
            return (
              <button
                key={moment.id}
                type="button"
                role="tab"
                id={`tab-${moment.id}`}
                aria-controls={`panel-${moment.id}`}
                aria-selected={isSelected}
                onClick={() => {
                  setSelectedMomentId(moment.id);
                  setMapScale(1);
                }}
                className={`na-ceremony-tab ${isSelected ? "is-active" : ""}`}
              >
                <div className="na-ceremony-tab__header">
                  <span className="na-ceremony-tab__title">{moment.title}</span>
                  {isSelected && (
                    <span
                      className="na-ceremony-tab__heraldic"
                      aria-hidden="true"
                    >
                      ❖
                    </span>
                  )}
                </div>
                <div className="na-ceremony-tab__time-badge">
                  <span className="na-ceremony-tab__time">
                    {moment.shortDateLabel.slice(0, 6)} · {moment.time}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <div
          className="location-grid"
          id={`panel-${selectedMoment.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${selectedMoment.id}`}
        >
          <div className="location-info">
            <div className="venue-card venue-card--premium">
              <div className="venue-header">
                <span className="text-xs uppercase tracking-widest text-[#28465F] font-semibold block mb-1">
                  {selectedMoment.title} · {selectedMoment.time}
                </span>
                <h3>{selectedMoment.locationLabel}</h3>

                <div className="inline-flex items-center gap-1.5 px-3 py-1 mt-2.5 rounded-full bg-[#e8f5e9] border border-[#a5d6a7] text-[11px] text-[#2e7d32] font-medium">
                  <HauteCoutureVerifiedIcon
                    size={13}
                    className="text-[#2e7d32]"
                  />
                  <span>Coordenadas oficiais confirmadas</span>
                </div>
              </div>

              <div className="venue-details venue-details--essential">
                <div className="detail-item flex items-start gap-3">
                  <HauteCoutureMapPinIcon
                    size={20}
                    className="icon mt-1 text-[#142C43] shrink-0"
                  />
                  <div>
                    <span className="text-[11px] font-bold tracking-wider uppercase text-[#28465F] block mb-0.5">
                      Local
                    </span>
                    <p className="venue-address-lines text-sm text-[#29343D] leading-relaxed">
                      {selectedMoment.referenceNote}
                    </p>
                  </div>
                </div>

                <div className="detail-item flex items-start gap-3">
                  <HauteCoutureCompassIcon
                    size={20}
                    className="icon mt-1 text-[#142C43] shrink-0"
                  />
                  <div>
                    <span className="text-[11px] font-bold tracking-wider uppercase text-[#28465F] block mb-0.5">
                      Data
                    </span>
                    <p className="venue-reference text-sm text-[#29343D] leading-relaxed">
                      {selectedMoment.dateLabel}
                    </p>
                  </div>
                </div>

                <div className="detail-item flex items-start gap-3">
                  <HauteCoutureClockIcon
                    size={18}
                    className="icon mt-1 text-[#8D7047] shrink-0"
                  />
                  <div>
                    <span className="text-[11px] font-bold tracking-wider uppercase text-[#28465F] block mb-0.5">
                      Horário
                    </span>
                    <p className="venue-schedule text-xs text-[#29343D] leading-relaxed">
                      {selectedMoment.scheduleNote}
                    </p>
                  </div>
                </div>
              </div>

              <div className="navigation-buttons">
                <a
                  href={selectedMoment.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nav-btn google-maps cursor-pointer"
                  title="Abrir no Google Maps"
                >
                  <HauteCoutureMapIcon size={16} className="nav-icon" /> Google
                  Maps
                </a>

                <a
                  href={selectedMoment.wazeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nav-btn waze cursor-pointer"
                  title="Abrir no Waze"
                >
                  <HauteCoutureNavigationIcon size={16} className="nav-icon" />{" "}
                  Waze
                </a>

                <a
                  href={selectedMoment.directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nav-btn directions cursor-pointer"
                  title="Como chegar no Google Maps"
                >
                  <HauteCoutureCompassIcon size={16} className="nav-icon" />{" "}
                  Como chegar
                </a>
              </div>

              <div className="na-location-calendar-row">
                <a
                  href={googleCalendarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="na-location-cal-btn"
                >
                  <HauteCoutureCalendarIcon size={15} />
                  <span>Google Calendar ({selectedMoment.title})</span>
                </a>
                <button
                  type="button"
                  onClick={() => downloadMomentIcs(selectedMoment)}
                  className="na-location-cal-btn cursor-pointer"
                >
                  <HauteCoutureCalendarIcon size={15} />
                  <span>Guardar (.ics)</span>
                </button>
              </div>
            </div>
          </div>

          <div className="location-map">
            <div
              ref={containerRef}
              className="map-container relative overflow-hidden rounded-2xl shadow-lg flex items-center justify-center min-h-[450px]"
              style={{
                border: `1px solid ${NATANIEL_ATALIA_COLORS.ivoryBorder}`,
                backgroundColor: NATANIEL_ATALIA_COLORS.surface,
              }}
            >
              <div
                id="map"
                className="map-embed-root w-full h-full"
                style={{
                  background: "none",
                  width: "100%",
                  height: "100%",
                  minHeight: "450px",
                }}
              >
                <div
                  className="map-content w-full h-full"
                  style={{
                    transform: `scale(${mapScale})`,
                    transformOrigin: "center center",
                    transition: "transform 0.25s ease",
                    width: "100%",
                    height: "100%",
                    minHeight: "450px",
                  }}
                >
                  <iframe
                    key={selectedMoment.id}
                    title={`${selectedMoment.title} — ${selectedMoment.locationLabel}`}
                    src={selectedMoment.embedUrl}
                    style={{
                      border: 0,
                      width: "100%",
                      height: "100%",
                      minHeight: "450px",
                    }}
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              </div>

              <div className="map-controls">
                <button
                  type="button"
                  className="map-btn cursor-pointer"
                  onClick={zoomIn}
                  aria-label="Aumentar zoom do mapa"
                  title="Aumentar zoom"
                >
                  <HauteCouturePlusIcon size={16} />
                </button>
                <button
                  type="button"
                  className="map-btn cursor-pointer"
                  onClick={zoomOut}
                  aria-label="Diminuir zoom do mapa"
                  title="Diminuir zoom"
                >
                  <HauteCoutureMinusIcon size={16} />
                </button>
                <button
                  type="button"
                  className="map-btn cursor-pointer"
                  onClick={resetMap}
                  aria-label="Repor zoom do mapa"
                  title="Repor zoom"
                >
                  <HauteCoutureResetIcon size={14} />
                </button>
                <button
                  type="button"
                  className="map-btn cursor-pointer"
                  onClick={toggleFullscreen}
                  aria-label="Mapa em ecrã inteiro"
                  title="Ecrã inteiro"
                >
                  <HauteCoutureExpandIcon size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
