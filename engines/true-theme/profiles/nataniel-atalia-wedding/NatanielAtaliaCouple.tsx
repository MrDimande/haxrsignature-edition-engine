"use client";

import React from "react";
import Image from "next/image";
import {
  NATANIEL_ATALIA_COUPLE,
  NATANIEL_ATALIA_MEDIA,
} from "@lib/nataniel-atalia-wedding/event-details";

export function NatanielAtaliaCouple() {
  return (
    <section
      className="couple-section"
      id="noivos"
      aria-labelledby="noivos-heading"
    >
      <div className="container">
        <div className="section-title">Com amor</div>
        <h2 className="script-title" id="noivos-heading">
          Os Noivos
        </h2>
        <div className="couple-wrap">
          <div className="couple-wrap__inner">
            <div className="couple-grid">
              <div className="couple-card couple-card--bride">
                <h3>{NATANIEL_ATALIA_COUPLE.bride.fullName}</h3>
                <p className="couple-lineage">
                  A Noiva
                  <br />
                  Filha de Daniel Mabessa{" "}
                  <span className="couple-amp">&amp;</span> Margarida José Macamo
                </p>
              </div>

              <div className="couple-photo-column">
                <figure className="couple-photo relative overflow-hidden">
                  <Image
                    src={NATANIEL_ATALIA_MEDIA.osNoivos}
                    alt={NATANIEL_ATALIA_COUPLE.editorialName}
                    width={3771}
                    height={5160}
                    quality={100}
                    unoptimized
                    className="w-full h-auto object-cover"
                    priority
                  />
                </figure>
              </div>

              <div className="couple-card couple-card--groom">
                <h3>{NATANIEL_ATALIA_COUPLE.groom.fullName}</h3>
                <p className="couple-lineage">
                  O Noivo
                  <br />
                  Filho de Salvador Semende Cossa{" "}
                  <span className="couple-amp">&amp;</span> Flora Andela
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
