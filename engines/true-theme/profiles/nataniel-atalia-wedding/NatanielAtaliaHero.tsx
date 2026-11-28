"use client";

import {
  NATANIEL_ATALIA_COUPLE,
  NATANIEL_ATALIA_MEDIA,
} from "@lib/nataniel-atalia-wedding/event-details";

interface NatanielAtaliaHeroProps {
  onBackToCover?: () => void;
  showBackToCover?: boolean;
}

function HeroExitTransition() {
  return (
    <div className="na-hero-exit" aria-hidden="true">
      <svg
        className="na-hero-exit__curve"
        viewBox="0 0 1440 72"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          fill="currentColor"
          d="M0,18 Q720,72 1440,18 L1440,72 L0,72 Z"
        />
      </svg>
    </div>
  );
}

export function NatanielAtaliaHero({
  onBackToCover,
  showBackToCover = true,
}: NatanielAtaliaHeroProps) {
  return (
    <>
      {onBackToCover && showBackToCover && (
        <button
          type="button"
          className="na-back-to-cover cursor-pointer"
          onClick={onBackToCover}
          aria-label="Voltar à capa do convite"
        >
          <svg
            className="na-back-to-cover__icon"
            width="8"
            height="8"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
          <span className="na-back-to-cover__text">Voltar à capa</span>
        </button>
      )}

      {/* SEGUNDA CAPA / INTRO */}
      <section
        id="intro"
        className="hero hero-intro"
        aria-labelledby="intro-heading"
      >
        <div className="hero-intro__bg" aria-hidden="true">
          <picture>
            <source
              media="(orientation: landscape) and (min-width: 560px)"
              srcSet={NATANIEL_ATALIA_MEDIA.segundaCapa}
            />
            <source
              media="(orientation: portrait) and (min-width: 768px)"
              srcSet={NATANIEL_ATALIA_MEDIA.segundaCapa}
            />
            <img
              src={NATANIEL_ATALIA_MEDIA.segundaCapa}
              alt={NATANIEL_ATALIA_COUPLE.fullNames}
              className="hero-intro__bg-img"
              loading="eager"
              fetchPriority="high"
            />
          </picture>
          <div className="hero-intro__overlay" />
        </div>
        <div className="hero-intro__film" aria-hidden="true" />
        <div className="hero-intro__vignette" aria-hidden="true" />
        <div className="hero-content hero-content--intro">
          <div className="hero-intro__copy">
            <p className="eyebrow">O casamento de</p>
            <h1 className="names names--display names--lockup" id="intro-heading">
              <span className="names__line">
                {NATANIEL_ATALIA_COUPLE.bride.fullName}
              </span>
              <span className="names__amp">&amp;</span>
              <span className="names__line">
                {NATANIEL_ATALIA_COUPLE.groom.fullName}
              </span>
            </h1>
            <p className="date">05&nbsp;•&nbsp;12&nbsp;•&nbsp;2026</p>
          </div>
          <a
            href="#convite"
            className="hero-intro__scroll cursor-pointer"
            aria-label="Descer para continuar a ler o convite"
          >
            <span className="hero-intro__scroll-chevrons" aria-hidden="true">
              <svg
                className="hero-intro__chev"
                width="22"
                height="14"
                viewBox="0 0 20 12"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                focusable="false"
              >
                <path
                  d="M1.5 2.5L10 9.5 18.5 2.5"
                  stroke="currentColor"
                  strokeWidth="1.35"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <svg
                className="hero-intro__chev hero-intro__chev--2"
                width="22"
                height="14"
                viewBox="0 0 20 12"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                focusable="false"
              >
                <path
                  d="M1.5 2.5L10 9.5 18.5 2.5"
                  stroke="currentColor"
                  strokeWidth="1.35"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </a>
        </div>
        <HeroExitTransition />
      </section>
    </>
  );
}
