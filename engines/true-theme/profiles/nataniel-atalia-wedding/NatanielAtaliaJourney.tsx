"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import {
  NATANIEL_ATALIA_COUPLE,
  NATANIEL_ATALIA_MEDIA,
} from "@lib/nataniel-atalia-wedding/event-details";
import {
  NATANIEL_ATALIA_VIEWPORT,
  galleryUnmaskVariants,
  silkPassageVariants,
} from "@lib/nataniel-atalia-wedding/motion";

const JOURNEY_FRAMES = [
  {
    src: NATANIEL_ATALIA_MEDIA.capa,
    caption: "Amor",
    photoClass: "gallery-photo gallery-photo--sonho",
    width: 3840,
    height: 5760,
  },
  {
    src: NATANIEL_ATALIA_MEDIA.jornadaIntimidade,
    caption: "União",
    photoClass: "gallery-photo gallery-photo--amor",
    width: 3840,
    height: 5064,
  },
  {
    src: NATANIEL_ATALIA_MEDIA.segundaCapa,
    caption: "Alegria",
    photoClass: "gallery-photo",
    width: 3840,
    height: 5617,
  },
] as const;

export function NatanielAtaliaJourney() {
  return (
    <section
      className="journey journey--premium"
      aria-labelledby="journey-heading"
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
          A nossa jornada começa aqui
        </motion.div>
        <motion.h2
          className="script-title"
          id="journey-heading"
          custom={0.08}
          variants={silkPassageVariants}
          initial="hidden"
          whileInView="visible"
          viewport={NATANIEL_ATALIA_VIEWPORT}
        >
          Esperamos por ti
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

        <div className="gallery-grid gallery-grid--premium">
          {JOURNEY_FRAMES.map((frame, index) => (
            <motion.div
              key={frame.caption}
              className="gallery-card gallery-card--premium"
              custom={index * 0.14}
              variants={galleryUnmaskVariants}
              initial="hidden"
              whileInView="visible"
              viewport={NATANIEL_ATALIA_VIEWPORT}
            >
              <Image
                src={frame.src}
                alt={`${NATANIEL_ATALIA_COUPLE.editorialName} — ${frame.caption}`}
                className={frame.photoClass}
                width={frame.width}
                height={frame.height}
                quality={100}
                unoptimized
                loading="lazy"
              />
              <span>{frame.caption}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
