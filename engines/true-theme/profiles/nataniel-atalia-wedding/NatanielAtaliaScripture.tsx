"use client";

import React from "react";
import { motion } from "framer-motion";
import { NATANIEL_ATALIA_COUPLE } from "@lib/nataniel-atalia-wedding/event-details";
import {
  NATANIEL_ATALIA_VIEWPORT,
  hairlineExpandVariants,
  silkPassageVariants,
} from "@lib/nataniel-atalia-wedding/motion";

export function NatanielAtaliaScripture() {
  return (
    <section
      className="quote-section"
      id="convite"
      aria-labelledby="quote-heading"
    >
      <div className="container">
        <motion.div
          className="na-curatorial-rule"
          aria-hidden="true"
          variants={hairlineExpandVariants}
          initial="hidden"
          whileInView="visible"
          viewport={NATANIEL_ATALIA_VIEWPORT}
        />
        <motion.h2
          className="script-title"
          id="quote-heading"
          custom={0.08}
          variants={silkPassageVariants}
          initial="hidden"
          whileInView="visible"
          viewport={NATANIEL_ATALIA_VIEWPORT}
        >
          Com a bênção de Deus
        </motion.h2>
        <motion.p
          className="quote"
          custom={0.18}
          variants={silkPassageVariants}
          initial="hidden"
          whileInView="visible"
          viewport={NATANIEL_ATALIA_VIEWPORT}
        >
          {NATANIEL_ATALIA_COUPLE.ceremonialMessage}
        </motion.p>
        <motion.div
          className="quote-ref"
          custom={0.28}
          variants={silkPassageVariants}
          initial="hidden"
          whileInView="visible"
          viewport={NATANIEL_ATALIA_VIEWPORT}
        >
          {NATANIEL_ATALIA_COUPLE.fullNames} · {NATANIEL_ATALIA_COUPLE.guestPassNote}
        </motion.div>
      </div>
    </section>
  );
}
