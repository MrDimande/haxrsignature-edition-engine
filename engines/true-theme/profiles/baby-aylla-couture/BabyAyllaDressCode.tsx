"use client";

import type { CSSProperties } from "react";
import { BABY_AYLLA_EVENT } from "@lib/aylla/event-details";
import { CoutureReveal } from "./BabyAyllaCouture";
import styles from "./BabyAyllaCelebration.module.css";

export function BabyAyllaDressCode() {
  const { dressCode } = BABY_AYLLA_EVENT;
  return (
    <section id="dress-code" aria-labelledby="aylla-tones-title" className={`${styles.section} ${styles.atelierSection}`}>
      <header className={styles.sectionHeader}>
        <p className={`aylla-font-calligraphy ${styles.scriptLead}`}>{dressCode.subtitle}</p>
        <h2 id="aylla-tones-title" className={`aylla-font-serif ${styles.sectionTitle}`}>{dressCode.title}</h2>
      </header>
      <CoutureReveal variant="fabric" className={styles.fabricCollection}>
        {dressCode.swatches.map((swatch) => (
          <figure key={swatch.name} className={styles.fabricSample} style={{ "--fabric-color": swatch.hex } as CSSProperties}>
            <div aria-hidden="true" className={styles.fabric} />
            <figcaption className={`aylla-font-serif ${styles.fabricName}`}>{swatch.name}</figcaption>
          </figure>
        ))}
      </CoutureReveal>
      <p className={`aylla-font-serif ${styles.paletteNote}`}>
        {dressCode.description}
      </p>
    </section>
  );
}
