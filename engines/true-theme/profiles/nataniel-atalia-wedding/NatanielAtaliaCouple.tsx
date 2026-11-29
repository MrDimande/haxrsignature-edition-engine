"use client";

import React from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  NATANIEL_ATALIA_COUPLE,
  NATANIEL_ATALIA_MEDIA,
} from "@lib/nataniel-atalia-wedding/event-details";
import {
  NATANIEL_ATALIA_VIEWPORT,
  galleryUnmaskVariants,
  lineageConvergeLeftVariants,
  lineageConvergeRightVariants,
  silkPassageVariants,
} from "@lib/nataniel-atalia-wedding/motion";

export function NatanielAtaliaCouple() {
  return (
    <section
      className="couple-section"
      id="noivos"
      aria-labelledby="noivos-heading"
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
          Com amor
        </motion.div>
        <motion.h2
          className="script-title"
          id="noivos-heading"
          custom={0.08}
          variants={silkPassageVariants}
          initial="hidden"
          whileInView="visible"
          viewport={NATANIEL_ATALIA_VIEWPORT}
        >
          Os Noivos
        </motion.h2>
        <div className="couple-wrap">
          <div className="couple-wrap__inner">
            <div className="couple-grid">
              <motion.div
                className="couple-card couple-card--bride"
                variants={lineageConvergeLeftVariants}
                initial="hidden"
                whileInView="visible"
                viewport={NATANIEL_ATALIA_VIEWPORT}
              >
                <h3>{NATANIEL_ATALIA_COUPLE.bride.fullName}</h3>
                <p className="couple-lineage">
                  A Noiva
                  <br />
                  Filha de Daniel Mabessa{" "}
                  <span className="couple-amp">&amp;</span> Margarida José Macamo
                </p>
              </motion.div>

              <motion.div
                className="couple-photo-column"
                custom={0.06}
                variants={galleryUnmaskVariants}
                initial="hidden"
                whileInView="visible"
                viewport={NATANIEL_ATALIA_VIEWPORT}
              >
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
              </motion.div>

              <motion.div
                className="couple-card couple-card--groom"
                variants={lineageConvergeRightVariants}
                initial="hidden"
                whileInView="visible"
                viewport={NATANIEL_ATALIA_VIEWPORT}
              >
                <h3>{NATANIEL_ATALIA_COUPLE.groom.fullName}</h3>
                <p className="couple-lineage">
                  O Noivo
                  <br />
                  Filho de Salvador Semende Cossa{" "}
                  <span className="couple-amp">&amp;</span> Flora Andela
                </p>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
