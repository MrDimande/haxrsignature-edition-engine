"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { NATANIEL_ATALIA_COUPLE } from "@lib/nataniel-atalia-wedding/event-details";
import {
  LUXURY_EASE,
  NATANIEL_ATALIA_VIEWPORT,
  hairlineExpandVariants,
  silkPassageVariants,
} from "@lib/nataniel-atalia-wedding/motion";

export function NatanielAtaliaFooter() {
  return (
    <footer
      className="premium-footer na-footer relative overflow-hidden"
      aria-label="Rodapé do convite"
    >
      {/* Top champagne gold hairline divider */}
      <motion.div
        className="absolute top-0 left-0 right-0 h-[1px] z-10 pointer-events-none origin-center"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(184, 155, 112, 0.3) 15%, rgba(220, 198, 161, 0.85) 50%, rgba(184, 155, 112, 0.3) 85%, transparent 100%)",
        }}
        aria-hidden="true"
        variants={hairlineExpandVariants}
        initial="hidden"
        whileInView="visible"
        viewport={NATANIEL_ATALIA_VIEWPORT}
      />

      <div
        className="container premium-footer__inner relative z-10 px-4 pt-16 md:pt-24 pb-[130px] max-w-3xl mx-auto flex flex-col items-center text-center"
        style={{ paddingBottom: "130px" }}
      >
        {/* 1. Monograma Oficial A & N em Champagne Gold */}
        <motion.div
          className="na-footer-monogram-wrap mb-5"
          initial={{ opacity: 0, scale: 0.94, y: 12 }}
          whileInView={{ opacity: 1, scale: 1, y: 0 }}
          viewport={NATANIEL_ATALIA_VIEWPORT}
          transition={{ duration: 0.95, ease: LUXURY_EASE }}
        >
          <Image
            src={NATANIEL_ATALIA_COUPLE.monogram.imageSrc}
            alt={NATANIEL_ATALIA_COUPLE.monogram.alt}
            width={240}
            height={240}
            priority
            unoptimized
            className="w-28 h-28 sm:w-32 sm:h-32 md:w-36 md:h-36 object-contain transition-transform duration-500 hover:scale-105"
          />
        </motion.div>

        {/* 2. Eyebrow Cerimonial */}
        <motion.p
          className="na-footer-eyebrow font-sans text-[0.68rem] md:text-xs tracking-[0.32em] uppercase text-[#D5A3AE] font-semibold mb-2"
          custom={0.08}
          variants={silkPassageVariants}
          initial="hidden"
          whileInView="visible"
          viewport={NATANIEL_ATALIA_VIEWPORT}
        >
          Celebração Matrimonial
        </motion.p>

        {/* 3. Nomes Oficiais dos Noivos */}
        <motion.h3
          className="na-footer-names text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-normal text-[#F7F2EA] leading-tight my-2"
          style={{
            fontFamily:
              "var(--font-great-vibes), 'Great Vibes', var(--font-playfair-display), var(--font-display), 'Playfair Display', Georgia, serif",
            textShadow:
              "0 4px 28px rgba(12, 28, 44, 0.8), 0 0 36px rgba(184, 155, 112, 0.32)",
          }}
          aria-label={NATANIEL_ATALIA_COUPLE.editorialName}
          custom={0.16}
          variants={silkPassageVariants}
          initial="hidden"
          whileInView="visible"
          viewport={NATANIEL_ATALIA_VIEWPORT}
        >
          Atália{" "}
          <span
            className="font-serif italic text-2xl sm:text-3xl md:text-4xl text-[#D5A3AE] mx-1.5"
            aria-hidden="true"
          >
            &amp;
          </span>{" "}
          Nataniel
        </motion.h3>

        {/* 4. Data da Cerimónia Única */}
        <motion.p
          className="na-footer-date-badge font-sans text-[0.75rem] md:text-xs tracking-[0.28em] uppercase text-[#DCC6A1] font-semibold mt-2 mb-6"
          custom={0.22}
          variants={silkPassageVariants}
          initial="hidden"
          whileInView="visible"
          viewport={NATANIEL_ATALIA_VIEWPORT}
        >
          05 de Dezembro de 2026 · Xai-Xai
        </motion.p>

        {/* 5. Mensagem Cerimonial Oficial */}
        <motion.div
          className="na-footer-verse-box max-w-xl mx-auto my-4 px-6 py-6 rounded-2xl border border-[#D5A3AE]/35 bg-[#0C1C2C]/75 backdrop-blur-xl shadow-[0_12px_36px_rgba(0,0,0,0.35)]"
          custom={0.28}
          variants={silkPassageVariants}
          initial="hidden"
          whileInView="visible"
          viewport={NATANIEL_ATALIA_VIEWPORT}
        >
          <blockquote className="m-0">
            <p className="na-footer-verse-text font-playfair italic text-lg sm:text-xl md:text-2xl leading-relaxed text-[#F7F2EA]/95 font-normal">
              &ldquo;{NATANIEL_ATALIA_COUPLE.ceremonialMessage}&rdquo;
            </p>
            <cite className="na-footer-verse-ref block not-italic font-sans text-[0.7rem] md:text-xs tracking-[0.26em] uppercase text-[#DCC6A1] font-bold mt-3">
              Casamento · 05 de Dezembro de 2026 · 11h00
            </cite>
          </blockquote>
        </motion.div>

        {/* 6. Informação Individual */}
        <motion.p
          className="na-footer-farewell font-sans text-sm md:text-base text-[#F7F2EA]/85 font-light tracking-wide mt-4 mb-6 max-w-md leading-relaxed"
          custom={0.32}
          variants={silkPassageVariants}
          initial="hidden"
          whileInView="visible"
          viewport={NATANIEL_ATALIA_VIEWPORT}
        >
          {NATANIEL_ATALIA_COUPLE.guestPassNote}.
        </motion.p>

        {/* Divisor Heráldico Dusty Rose & Champagne Gold */}
        <div
          className="flex items-center justify-center gap-4 w-full my-6 max-w-xs mx-auto"
          style={{ margin: "24px auto" }}
          aria-hidden="true"
        >
          <div className="h-[1px] w-16 sm:w-24 bg-gradient-to-r from-transparent to-[#D5A3AE]/60" />
          <span className="text-xs text-[#DCC6A1] drop-shadow-[0_0_8px_rgba(184,155,112,0.55)]">
            ❖
          </span>
          <div className="h-[1px] w-16 sm:w-24 bg-gradient-to-l from-transparent to-[#D5A3AE]/60" />
        </div>

        {/* 7. Assinatura Oficial da Maison HAXR Signature */}
        <div className="na-footer-maison w-full max-w-sm flex flex-col items-center text-center">
          <p
            className="na-footer-maison-label text-[9.5px] uppercase font-sans font-medium text-[#DCC6A1]/85 mb-2"
            style={{ letterSpacing: "0.34em" }}
          >
            Design &amp; Assinatura Digital
          </p>

          <div className="na-signature-logo-wrap my-1 transition-transform duration-300 hover:scale-[1.02] flex items-center justify-center">
            <Image
              src="/images/haxr-logo-horizontal-white.png"
              alt="HAXR Signature"
              width={180}
              height={44}
              priority
              unoptimized
              className="h-[36px] md:h-[42px] w-auto object-contain drop-shadow-[0_4px_16px_rgba(0,0,0,0.6)]"
            />
          </div>

          <p
            className="na-footer-maison-sub text-[13px] md:text-[14px] italic text-[#E7BCC5] mt-1"
            style={{
              fontFamily:
                "var(--font-playfair-display), var(--font-display), 'Playfair Display', Georgia, serif",
              letterSpacing: "0.14em",
            }}
          >
            Alta-Costura Digital · Private Wedding Editions
          </p>
        </div>

        {/* 7.1. Crédito Musical */}
        <p
          className="na-footer-music-credit text-[10px] md:text-[11px] font-sans text-[#DCC6A1]/90 tracking-[0.16em] uppercase mt-5"
          style={{ letterSpacing: "0.16em" }}
        >
          Música: “Technicolor Steamboat” — Nickelback
        </p>

        {/* 8. Copyright Oficial */}
        <p
          className="na-footer-copyright text-[9.5px] tracking-wider text-[#F7F2EA]/60 mt-6 font-sans"
          style={{ marginTop: "24px" }}
        >
          {NATANIEL_ATALIA_COUPLE.copyright}
        </p>
      </div>
    </footer>
  );
}
