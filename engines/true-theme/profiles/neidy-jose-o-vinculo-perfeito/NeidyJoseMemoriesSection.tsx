"use client";

import React from "react";
import Link from "next/link";
import { Camera, ArrowUpRight, ShieldCheck } from "lucide-react";
import { motion } from "motion/react";
import { getInvitation } from "@data/invitations";

interface NeidyJoseMemoriesSectionProps {
  prefersReducedMotion?: boolean;
}

/**
 * Secção editorial discreta no convite de Neidy Marino e José Mateus
 * encaminhando os convidados para o álbum colectivo / experiência Eu Espio…
 */
export function NeidyJoseMemoriesSection({
  prefersReducedMotion = false,
}: NeidyJoseMemoriesSectionProps) {
  const invitation = getInvitation("neidyejosewedding");
  const isEnabled =
    invitation?.status === "active" &&
    Boolean(invitation?.features?.memories?.enabled);

  if (!isEnabled) return null;

  const duration = prefersReducedMotion ? 0.01 : 0.9;
  const ease = [0.16, 1, 0.3, 1] as const;

  return (
    <section
      id="memorias"
      aria-label="Recolha privada Plus Memories"
      className="nj-section-full nj-section-rise relative w-full overflow-hidden border-t border-[#CBB994]/25 bg-[#FCFDFC] py-16 sm:py-20 md:py-24"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_50%_at_50%_50%,rgba(203,185,148,0.10)_0%,transparent_75%)]"
        aria-hidden
      />

      <div className="relative z-10 mx-auto max-w-2xl px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration, ease }}
          className="rounded-sm border border-[#CBB994]/40 bg-[#F7F3EB]/75 px-6 py-10 sm:px-10 sm:py-12 shadow-[0_18px_40px_-24px_rgba(10,33,26,0.18)]"
        >
          <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-[#CBB994]/50 bg-[#0A211A] text-[#FCFDFC] shadow-xs">
            <Camera className="h-5 w-5" aria-hidden />
          </div>

          <p className="mb-2 font-body text-[10px] uppercase tracking-[0.38em] text-[#3B6456] sm:text-[11px]">
            Plus Memories · Eu Espio…
          </p>

          <h2 className="nj-script-font mb-3 text-4xl text-[#0A211A] sm:text-5xl">
            Memórias pelos Seus Olhos
          </h2>

          <p className="mx-auto mb-6 max-w-lg font-serif text-base italic leading-relaxed text-[#0A211A]/85 sm:text-lg">
            &ldquo;O Vínculo da Perfeição vive nos detalhes que cada pessoa testemunha. Os convidados autorizados poderão enviar fotografias e vídeos para os anfitriões.&rdquo;
          </p>

          <div className="mb-7 flex flex-wrap items-center justify-center gap-2 text-[10px] uppercase tracking-[0.2em] text-[#355348]">
            <span className="rounded-full border border-[#CBB994]/45 bg-[#FCFDFC] px-3 py-1">
              14 dias após a abertura
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#CBB994]/45 bg-[#FCFDFC] px-3 py-1">
              <ShieldCheck className="h-3 w-3 text-[#2D5A4C]" aria-hidden />
              <span>Álbum Privado com Curadoria</span>
            </span>
          </div>

          <Link
            href="/neidyejosewedding/memorias"
            className="inline-flex items-center justify-center gap-2.5 rounded-sm border border-[#CBB994]/55 bg-[#0A211A] px-7 py-3.5 font-body text-[11px] font-medium uppercase tracking-[0.24em] text-[#FCFDFC] shadow-md transition-colors hover:bg-[#2D5A4C]"
          >
            <span>Consultar acesso às Memórias</span>
            <ArrowUpRight className="h-4 w-4 text-[#CBB994]" aria-hidden />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
