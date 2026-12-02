"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { Compass, Check, User, ShieldCheck } from "lucide-react";
import type { MemoriesEventProfile } from "@lib/memories/events/types";
import {
  setParticipantName,
  setCompetitionOptInStatus,
  getParticipantName,
} from "@engines/true-theme/profiles/jessica-samuel-wedding/memories/plus-memorias-identity";

interface PlusMemoriesCompetitionOptInProps {
  profile: MemoriesEventProfile;
  onOptInSuccess: (name: string) => void;
  onOptOut: () => void;
}

export function PlusMemoriesCompetitionOptIn({
  profile,
  onOptInSuccess,
  onOptOut,
}: PlusMemoriesCompetitionOptInProps) {
  const { slug, theme } = profile;
  const [name, setName] = useState(getParticipantName(slug) || "");
  const [error, setError] = useState("");

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Por favor introduza o seu nome para entrar no desafio.");
      return;
    }
    if (trimmed.length > 80) {
      setError("O nome deve ter no máximo 80 caracteres.");
      return;
    }

    setParticipantName(slug, trimmed);
    setCompetitionOptInStatus(slug, "opted_in");
    onOptInSuccess(trimmed);
  };

  const handleSkip = () => {
    setCompetitionOptInStatus(slug, "opted_out");
    onOptOut();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="max-w-xl mx-auto my-6 px-4"
    >
      <div
        className="border rounded-xl p-6 shadow-md relative overflow-hidden text-center space-y-4"
        style={{
          backgroundColor: theme.cardBg,
          borderColor: theme.borderColor,
        }}
      >
        <div
          className="absolute top-0 left-0 right-0 h-1"
          style={{ backgroundColor: theme.accentBg }}
        />

        <div
          className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mt-1"
          style={{
            backgroundColor: theme.accentSoftBg,
            color: theme.accentText,
          }}
        >
          <Compass className="w-6 h-6" aria-hidden />
        </div>

        <div>
          <p
            className="font-display text-[10px] tracking-[0.26em] uppercase font-semibold"
            style={{ color: theme.accentText }}
          >
            Explorador da Noite
          </p>
          <h3
            className="font-display text-xl font-normal leading-snug mt-1"
            style={{ color: theme.inkText }}
          >
            QUER ENTRAR NO DESAFIO?
          </h3>
          <p
            className="font-body text-xs max-w-md mx-auto mt-1.5 leading-relaxed"
            style={{ color: theme.mutedText }}
          >
            Complete o maior número de momentos desta celebração. O participante com mais momentos únicos capturados será o vencedor.
          </p>
        </div>

        <form onSubmit={handleJoin} className="space-y-3.5 max-w-md mx-auto pt-2">
          <div className="text-left space-y-1">
            <label
              htmlFor="pm-optin-name"
              className="block text-[10px] tracking-[0.2em] uppercase font-medium"
              style={{ color: theme.mutedText }}
            >
              Como devemos chamar-lhe?
            </label>
            <div className="relative">
              <input
                id="pm-optin-name"
                type="text"
                maxLength={80}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError("");
                }}
                placeholder="Ex: Maria & João"
                className="w-full pl-9 pr-3 py-2.5 text-sm rounded border focus:outline-none focus:ring-1 transition-all"
                style={{
                  backgroundColor: theme.mutedSurfaceBg,
                  borderColor: theme.borderColor,
                  color: theme.inkText,
                }}
              />
              <User
                className="w-4 h-4 opacity-45 absolute left-3 top-3"
                style={{ color: theme.inkText }}
                aria-hidden
              />
            </div>
            {error && <p className="text-[11px] text-red-700 pt-0.5">{error}</p>}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
            <button
              type="submit"
              className="w-full sm:w-auto px-6 py-3 rounded-sm font-display text-[10px] tracking-[0.22em] uppercase flex items-center justify-center gap-2 plus-memories-btn-primary"
            >
              <Check className="w-4 h-4" aria-hidden />
              <span>ENTRAR NO DESAFIO</span>
            </button>

            <button
              type="button"
              onClick={handleSkip}
              className="w-full sm:w-auto px-5 py-3 rounded-sm border font-display text-[10px] tracking-[0.18em] uppercase transition-colors plus-memories-btn-outline"
            >
              Continuar sem participar
            </button>
          </div>
        </form>

        <div
          className="flex items-center justify-center gap-1.5 text-[10px] pt-1"
          style={{ color: theme.mutedText }}
        >
          <ShieldCheck
            className="w-3.5 h-3.5 shrink-0"
            style={{ color: theme.accentText }}
            aria-hidden
          />
          <span>
            O seu nome será utilizado apenas para identificar a sua participação no desafio desta celebração.
          </span>
        </div>
      </div>
    </motion.div>
  );
}
