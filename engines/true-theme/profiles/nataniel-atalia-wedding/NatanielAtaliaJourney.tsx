"use client";

import Image from "next/image";
import {
  NATANIEL_ATALIA_COUPLE,
  NATANIEL_ATALIA_MEDIA,
} from "@lib/nataniel-atalia-wedding/event-details";

export function NatanielAtaliaJourney() {
  return (
    <section
      className="journey journey--premium"
      aria-labelledby="journey-heading"
    >
      <div className="container">
        <div className="section-title">A nossa jornada começa aqui</div>
        <h2 className="script-title" id="journey-heading">
          Esperamos por ti
        </h2>
        <p className="lead">
          {NATANIEL_ATALIA_COUPLE.ceremonialMessage}
        </p>

        <div className="gallery-grid gallery-grid--premium">
          <div className="gallery-card gallery-card--premium">
            <Image
              src={NATANIEL_ATALIA_MEDIA.capa}
              alt={`${NATANIEL_ATALIA_COUPLE.editorialName} — Amor`}
              className="gallery-photo gallery-photo--sonho"
              width={3840}
              height={5760}
              quality={100}
              unoptimized
              loading="lazy"
            />
            <span>Amor</span>
          </div>

          <div className="gallery-card gallery-card--premium">
            <Image
              src={NATANIEL_ATALIA_MEDIA.jornadaIntimidade}
              alt={`${NATANIEL_ATALIA_COUPLE.editorialName} — União`}
              className="gallery-photo gallery-photo--amor"
              width={3840}
              height={5064}
              quality={100}
              unoptimized
              loading="lazy"
            />
            <span>União</span>
          </div>

          <div className="gallery-card gallery-card--premium">
            <Image
              src={NATANIEL_ATALIA_MEDIA.segundaCapa}
              alt={`${NATANIEL_ATALIA_COUPLE.editorialName} — Alegria`}
              className="gallery-photo"
              width={3840}
              height={5617}
              quality={100}
              unoptimized
              loading="lazy"
            />
            <span>Alegria</span>
          </div>
        </div>
      </div>
    </section>
  );
}
