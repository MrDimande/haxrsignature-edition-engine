"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { NatanielAtaliaArticlesModal } from "./NatanielAtaliaArticlesModal";
import {
  NATANIEL_ATALIA_COLORS,
  NATANIEL_ATALIA_CONTRIBUTION_CHANNELS,
} from "@lib/nataniel-atalia-wedding/event-details";
import {
  NATANIEL_ATALIA_VIEWPORT,
  silkPassageVariants,
} from "@lib/nataniel-atalia-wedding/motion";

function HauteCoutureGiftIcon({
  className = "w-6 h-6",
  color = NATANIEL_ATALIA_COLORS.accent,
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="3.5" y="8.5" width="17" height="12.5" rx="1.5" />
      <line x1="12" y1="8.5" x2="12" y2="21" />
      <line x1="3.5" y1="13.5" x2="20.5" y2="13.5" />
      <path d="M12 8.5C10.5 5.5 7.5 4 6 5.5C4.5 7 6.5 8.5 12 8.5Z" />
      <path d="M12 8.5C13.5 5.5 16.5 4 18 5.5C19.5 7 17.5 8.5 12 8.5Z" />
      <circle cx="12" cy="8.5" r="1" fill={color} />
    </svg>
  );
}

function HauteCoutureCopyIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

export function NatanielAtaliaGifts() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 2200);
    } catch {
      // Clipboard fallback silenced without telemetry
    }
  };

  return (
    <>
      <motion.div
        className="na-gifts-panel panel gift-box gift-box--premium panel--presentes-layout"
        id="presentes"
        aria-labelledby="presentes-heading"
        custom={0.08}
        variants={silkPassageVariants}
        initial="hidden"
        whileInView="visible"
        viewport={NATANIEL_ATALIA_VIEWPORT}
      >
        <div className="na-gifts-panel__inner">
          <div className="na-gifts-header">
            <div className="na-gifts-tag">
              <span className="na-gifts-tag__glyph">❖</span>
              <span>Lista &amp; Contribuições</span>
            </div>
            <h3 id="presentes-heading" className="na-gifts-title">
              <HauteCoutureGiftIcon
                className="w-6 h-6 shrink-0"
                color={NATANIEL_ATALIA_COLORS.accent}
              />
              <span>Presente de Casamento</span>
            </h3>
            <p className="na-gifts-lead">
              A vossa presença é a nossa maior bênção. Para quem desejar ofertar
              um mimo ou contribuir para o nosso novo lar, disponibilizamos a
              nossa lista oficial de presentes e canais de contribuição.
            </p>
          </div>

          {/* Canais Oficiais de Contribuição Monetária (e-Mola & Banco BIM) */}
          <div
            className="na-gift-channels-grid"
            role="list"
            aria-label="Métodos de contribuição monetária"
          >
            {NATANIEL_ATALIA_CONTRIBUTION_CHANNELS.map((channel) => {
              const isCopied = copiedId === channel.id;
              return (
                <div
                  key={channel.id}
                  className="na-gift-channel-card"
                  role="listitem"
                >
                  <div className="na-gift-channel-card__top">
                    <span className="na-gift-channel-card__badge">
                      {channel.providerLabel} · {channel.badgeText}
                    </span>
                  </div>

                  {channel.holderName && (
                    <span className="na-gift-channel-card__holder">
                      Titular: {channel.holderName}
                    </span>
                  )}

                  <div className="na-gift-channel-card__content">
                    <span className="na-gift-channel-card__number">
                      {channel.accountNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(channel.id, channel.accountNumber)
                      }
                      className={`na-gift-copy-btn ${isCopied ? "is-copied" : ""}`}
                      aria-label={`Copiar dados ${channel.providerLabel}`}
                    >
                      <HauteCoutureCopyIcon />
                      <span>{isCopied ? "Copiado ✓" : "Copiar"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="na-gifts-divider" aria-hidden="true">
            <span className="na-gifts-divider__line" />
            <span className="na-gifts-divider__symbol">❖</span>
            <span className="na-gifts-divider__line" />
          </div>

          {/* CTA Principal da Lista Oficial de 5 Artigos */}
          <div className="na-gifts-cta-wrap">
            <motion.button
              type="button"
              className="btn presentes-lista-btn na-gifts-modal-btn cursor-pointer"
              id="openArtigosModal"
              onClick={() => setIsModalOpen(true)}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
            >
              <HauteCoutureGiftIcon
                className="w-4 h-4 shrink-0"
                color="currentColor"
              />
              <span>Ver Lista de Presentes</span>
            </motion.button>
            <p className="na-gifts-modal-hint">
              Consulta os 5 artigos oficiais escolhidos para o nosso lar.
            </p>
          </div>
        </div>
      </motion.div>

      <NatanielAtaliaArticlesModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
}
