"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { BABY_AYLLA_EVENT } from "@lib/aylla/event-details";
import styles from "./BabyAyllaLetter.module.css";

function LetterPaper() {
  const { editorial } = BABY_AYLLA_EVENT;
  return (
    <>
      <article className={styles.paper}>
        <span aria-hidden="true" className={`aylla-font-calligraphy ${styles.monogram}`}>A</span>
        <h2 id="aylla-letter-title" className={`aylla-font-serif ${styles.title}`}>Uma carta para ti</h2>
        <div className={`aylla-font-serif ${styles.body}`}>
          <p className={styles.opening}>{editorial.invitationLead}</p>
          <p>{editorial.closingQuote}</p>
        </div>
        <footer className={styles.signature}>
          <p className="aylla-font-serif">Com carinho,</p>
          <p className={`aylla-font-calligraphy ${styles.family}`}>Família {BABY_AYLLA_EVENT.familyName}</p>
        </footer>
      </article>
      <span aria-hidden="true" className={styles.ribbon}><span className={styles.ribbonPearl} /></span>
    </>
  );
}

function LetterBackdrop() {
  return (
    <>
      <div aria-hidden="true" className={styles.scenery}>
        <Image src="/images/baby-aylla/silk-drape-bg.webp" alt="" fill sizes="100vw" quality={90} className={styles.silk} />
      </div>
      <div aria-hidden="true" className={styles.connector}><span /><span /><span /></div>
    </>
  );
}

export function BabyAyllaLetter({ isRevealed }: { isRevealed: boolean }) {
  const envelopeRef = useRef<HTMLDivElement>(null);
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    const envelope = envelopeRef.current;
    if (!isRevealed || opened || !envelope) return;

    if (typeof IntersectionObserver === "undefined") {
      setOpened(true);
      return;
    }

    // Observe the envelope itself so the flap starts while it is visible.
    // The sequence continues even if the reader stops scrolling.
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= 0.35)) {
        observer.disconnect();
        setOpened(true);
      }
    }, { threshold: 0.35 });
    observer.observe(envelope);
    return () => observer.disconnect();
  }, [isRevealed, opened]);

  return (
    <section
      id="carta"
      data-envelope
      data-envelope-open={opened}
      aria-labelledby="aylla-letter-title"
      className={styles.section}
    >
      <LetterBackdrop />
      <div data-envelope-stage className={styles.stage}>
        <div ref={envelopeRef} aria-hidden="true" className={`${styles.envelope} ${styles.envelopeBack}`}>
          <div className={styles.lining} />
          <span data-envelope-mouth-shadow className={styles.mouthShadow} />
        </div>

        <div data-letter-paper className={styles.sheet}>
          <span aria-hidden="true" data-paper-lift-shadow className={styles.paperLiftShadow} />
          <LetterPaper />
        </div>

        <div aria-hidden="true" data-envelope-front className={`${styles.envelope} ${styles.envelopeFront}`}>
          <div className={styles.pocket} />
          <svg className={styles.seams} viewBox="0 0 620 372" fill="none" preserveAspectRatio="none">
            <path d="M1 1L310 184L619 1M1 371L268 208M619 371L352 208" stroke="#C6AD8C" strokeOpacity="0.55" />
          </svg>
          <span className={styles.envelopeRibbon} />
        </div>

        <div aria-hidden="true" className={`${styles.envelope} ${styles.flapLayer}`}>
          <div data-envelope-flap className={styles.flap}>
            <div className={styles.flapFace} />
            <div className={styles.flapLining} />
          </div>
        </div>
        <div aria-hidden="true" className={`${styles.envelope} ${styles.sealLayer}`}>
          <span className={`aylla-font-calligraphy ${styles.seal}`}>A</span>
        </div>
      </div>
    </section>
  );
}
