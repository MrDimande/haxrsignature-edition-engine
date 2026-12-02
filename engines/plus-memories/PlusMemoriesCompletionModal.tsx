"use client";

import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Feather, X, Heart } from "lucide-react";
import type { MemoriesEventProfile } from "@lib/memories/events/types";

interface PlusMemoriesCompletionModalProps {
  profile: MemoriesEventProfile;
  isOpen: boolean;
  onClose: () => void;
}

export function PlusMemoriesCompletionModal({
  profile,
  isOpen,
  onClose,
}: PlusMemoriesCompletionModalProps) {
  if (!isOpen) return null;

  const { theme } = profile;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
        <motion.div
          role="dialog"
          aria-modal="true"
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-md rounded-xl shadow-2xl border overflow-hidden text-center p-8 relative space-y-5"
          style={{
            backgroundColor: theme.cardBg,
            borderColor: theme.borderColor,
            color: theme.inkText,
          }}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 p-2 opacity-55 hover:opacity-100 transition-opacity rounded-full"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>

          <div
            className="w-16 h-16 rounded-full flex items-center justify-center mx-auto shadow-md"
            style={{
              backgroundColor: theme.accentBg,
              color: theme.ctaText,
            }}
          >
            <Feather className="w-7 h-7" aria-hidden />
          </div>

          <div className="space-y-2">
            <p
              className="font-display text-[10px] tracking-[0.28em] uppercase"
              style={{ color: theme.accentText }}
            >
              Momentos Completos
            </p>
            <h3
              className="font-display text-2xl font-normal leading-snug"
              style={{ color: theme.inkText }}
            >
              TODOS OS MOMENTOS ENCONTRADOS
            </h3>
          </div>

          <p
            className="font-body text-sm leading-relaxed italic"
            style={{ color: theme.mutedText }}
          >
            Conseguiu ver esta celebração por outros olhos. Cada registo ajuda a eternizar este dia.
          </p>

          <div className="pt-2">
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3.5 px-6 rounded-sm font-display text-[10px] tracking-[0.24em] uppercase flex items-center justify-center gap-2 plus-memories-btn-primary"
            >
              <Heart className="w-4 h-4 fill-current opacity-85" aria-hidden />
              <span>CONTINUAR A CELEBRAR</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
