"use client";

import React from "react";
import { NATANIEL_ATALIA_COUPLE } from "@lib/nataniel-atalia-wedding/event-details";

export function NatanielAtaliaScripture() {
  return (
    <section
      className="quote-section"
      id="convite"
      aria-labelledby="quote-heading"
    >
      <div className="container">
        <h2 className="script-title" id="quote-heading">
          Com a bênção de Deus
        </h2>
        <p className="quote">{NATANIEL_ATALIA_COUPLE.ceremonialMessage}</p>
        <div className="quote-ref">
          {NATANIEL_ATALIA_COUPLE.fullNames} · {NATANIEL_ATALIA_COUPLE.guestPassNote}
        </div>
      </div>
    </section>
  );
}
