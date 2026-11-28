"use client";

import React, { useState } from "react";
import {
  NATANIEL_ATALIA_COLORS,
  NATANIEL_ATALIA_COUPLE,
  NATANIEL_ATALIA_MOMENTS,
  buildMomentGoogleCalendarUrl,
  buildMomentIcsContent,
} from "@lib/nataniel-atalia-wedding/event-details";

function AtelierHeartIcon({
  className = "w-5 h-5",
  color = NATANIEL_ATALIA_COLORS.accent,
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  );
}

function AtelierCalendarIcon({
  className = "w-4 h-4",
  color = "currentColor",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

function AtelierCheckIcon({
  className = "w-4 h-4",
  color = "currentColor",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9.5" />
      <polyline points="16 9 10.5 15 8 12.5" />
    </svg>
  );
}

function AtelierDiamondIcon({
  className = "w-4 h-4",
  color = "currentColor",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <polygon points="12 2 15 9 22 12 15 15 12 22 9 15 2 12 9 9 12 2" />
    </svg>
  );
}

function AtelierDoveIcon({
  className = "w-4 h-4",
  color = "currentColor",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 21.5c-4.5 0-8-3.5-8-8 0-4.5 3.5-8 8-8s8 3.5 8 8c0 2.2-.9 4.2-2.3 5.7" />
      <path d="m15 9-6 6" />
    </svg>
  );
}

function formatPhoneInput(value: string): string {
  if (!value) return "";

  if (value.startsWith("+")) {
    const clean = value.replace(/[^\d+]/g, "");
    if (clean.startsWith("+258")) {
      const localDigits = clean.slice(4).replace(/\D/g, "");
      if (localDigits.length <= 2) return `+258 ${localDigits}`;
      if (localDigits.length <= 5)
        return `+258 ${localDigits.slice(0, 2)} ${localDigits.slice(2)}`;
      return `+258 ${localDigits.slice(0, 2)} ${localDigits.slice(2, 5)} ${localDigits.slice(5, 9)}`;
    }
    return value;
  }

  if (value.startsWith("258") && value.length > 3) {
    const localDigits = value.slice(3).replace(/\D/g, "");
    if (localDigits.length <= 2) return `+258 ${localDigits}`;
    if (localDigits.length <= 5)
      return `+258 ${localDigits.slice(0, 2)} ${localDigits.slice(2)}`;
    return `+258 ${localDigits.slice(0, 2)} ${localDigits.slice(2, 5)} ${localDigits.slice(5, 9)}`;
  }

  const digitsOnly = value.replace(/\D/g, "");
  if (digitsOnly.length <= 2) return digitsOnly;
  if (digitsOnly.length <= 5)
    return `${digitsOnly.slice(0, 2)} ${digitsOnly.slice(2)}`;
  return `${digitsOnly.slice(0, 2)} ${digitsOnly.slice(2, 5)} ${digitsOnly.slice(5, 9)}`;
}

function normalizePhoneForSubmission(raw: string): string {
  const clean = raw.trim();
  const digits = clean.replace(/\D/g, "");
  if (digits.length === 9 && digits.startsWith("8") && !clean.startsWith("+")) {
    return `+258 ${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
  }
  if (digits.length === 12 && digits.startsWith("2588")) {
    return `+258 ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`;
  }
  return clean;
}

export function NatanielAtaliaRsvp() {
  const [formData, setFormData] = useState({
    nome: "",
    nomeAcompanhante: "",
    email: "",
    telefone: "",
    acompanhantes: "0",
    presenca: "",
    restricoes: "",
    mensagem: "",
  });

  const [errorMessage, setErrorMessage] = useState("");

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrorMessage("");
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhoneInput(e.target.value);
    setFormData((prev) => ({ ...prev, telefone: formatted }));
    setErrorMessage("");
  };

  const handlePhoneBlur = () => {
    const raw = formData.telefone.trim();
    const normalized = normalizePhoneForSubmission(raw);
    if (normalized !== raw) {
      setFormData((prev) => ({ ...prev, telefone: normalized }));
    }
  };

  const handlePresenceSelect = (value: string) => {
    setFormData((prev) => ({ ...prev, presenca: value }));
    setErrorMessage("");
  };

  const handleGuestsSelect = (value: string) => {
    setFormData((prev) => ({ ...prev, acompanhantes: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Estado draft fail-closed: nunca submeter confirmações nem gravar em produção
    setErrorMessage(
      "Convite em modo de revisão (draft): a confirmação online de presença será activada apenas após publicação e definição oficial da elegibilidade por momento."
    );
  };

  const downloadWeddingIcs = () => {
    const casamento = NATANIEL_ATALIA_MOMENTS[0];
    const ics = buildMomentIcsContent(casamento);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", casamento.icsFilename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="panel panel--rsvp panel--rsvp-layout" id="rsvpPanel">
      <div className="na-gifts-header text-left">
        <div className="na-gifts-tag">
          <span className="na-gifts-tag__glyph">❖</span>
          <span>RSVP &amp; Confirmação</span>
        </div>

        <h3 id="rsvp-card-title" className="na-gifts-title">
          <AtelierHeartIcon
            className="w-6 h-6 shrink-0"
            color={NATANIEL_ATALIA_COLORS.accent}
          />
          <span>Confirmação de Presença</span>
        </h3>

        <p className="na-gifts-lead">
          {NATANIEL_ATALIA_COUPLE.guestPassNote}. A tua presença no Casamento
          (05 Dez) e no Xiguiane (06 Dez) é a nossa maior alegria.
        </p>
      </div>

      {/* Aviso explícito do estado Draft (Fail-Closed & Transparência) */}
      <div className="na-rsvp-draft-banner" role="status">
        <strong>Pré-visualização em preparação (Draft)</strong> — O registo
        online e a distinção de elegibilidade entre <em>Casamento</em> e{" "}
        <em>Xiguiane</em> encontram-se desactivados até à publicação oficial.
      </div>

      <div className="na-rsvp-moments-preview" aria-label="Momentos do convite">
        <span className="na-rsvp-moments-pill">
          Casamento · 05 Dez 2026 · 11h00
        </span>
        <span className="na-rsvp-moments-pill">
          Xiguiane · 06 Dez 2026 · 11h00
        </span>
      </div>

      <div className="rsvp-main-block" style={{ marginTop: "14px" }}>
        {errorMessage && (
          <div
            className="rsvp-error mb-4 animate-in fade-in duration-200"
            role="alert"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
            }}
          >
            <AtelierHeartIcon className="w-4 h-4 shrink-0" color="#ffffff" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form
          id="rsvp-form"
          className="rsvp-form"
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="form-group" style={{ marginBottom: "22px" }}>
            <label
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <span>
                Vais estar presente?{" "}
                <span style={{ color: NATANIEL_ATALIA_COLORS.accent }}>*</span>
              </span>
              {formData.presenca && (
                <span
                  style={{
                    fontSize: "0.68rem",
                    textTransform: "none",
                    color: "#166534",
                    fontWeight: 600,
                  }}
                >
                  Opção selecionada ✓
                </span>
              )}
            </label>

            <div
              className="na-rsvp-choice-grid"
              role="radiogroup"
              aria-label="Confirmação de presença"
            >
              <button
                type="button"
                className={`na-rsvp-choice-card ${
                  formData.presenca === "Sim, com muito gosto"
                    ? "is-selected-yes"
                    : ""
                }`}
                onClick={() => handlePresenceSelect("Sim, com muito gosto")}
                role="radio"
                aria-checked={formData.presenca === "Sim, com muito gosto"}
              >
                <div className="na-rsvp-choice-card__badge">
                  <AtelierDiamondIcon className="w-4 h-4" />
                </div>
                <h4 className="na-rsvp-choice-card__title">
                  <span>Sim, com muito gosto</span>
                  {formData.presenca === "Sim, com muito gosto" && (
                    <AtelierCheckIcon
                      className="w-4 h-4 shrink-0"
                      color={NATANIEL_ATALIA_COLORS.primary}
                    />
                  )}
                </h4>
                <p className="na-rsvp-choice-card__desc">
                  Estarei presente para celebrar convosco esta união.
                </p>
              </button>

              <button
                type="button"
                className={`na-rsvp-choice-card ${
                  formData.presenca === "Infelizmente não poderei comparecer"
                    ? "is-selected-no"
                    : ""
                }`}
                onClick={() =>
                  handlePresenceSelect("Infelizmente não poderei comparecer")
                }
                role="radio"
                aria-checked={
                  formData.presenca === "Infelizmente não poderei comparecer"
                }
              >
                <div className="na-rsvp-choice-card__badge">
                  <AtelierDoveIcon className="w-4 h-4" />
                </div>
                <h4 className="na-rsvp-choice-card__title">
                  <span>Infelizmente não poderei</span>
                  {formData.presenca ===
                    "Infelizmente não poderei comparecer" && (
                    <AtelierCheckIcon
                      className="w-4 h-4 shrink-0"
                      color={NATANIEL_ATALIA_COLORS.mutedEditorial}
                    />
                  )}
                </h4>
                <p className="na-rsvp-choice-card__desc">
                  Não poderei estar, mas celebro em oração e carinho.
                </p>
              </button>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="nome">
              Nome e apelido{" "}
              <span style={{ color: NATANIEL_ATALIA_COLORS.accent }}>*</span>
            </label>
            <input
              id="nome"
              name="nome"
              type="text"
              placeholder="O teu primeiro e último nome"
              value={formData.nome}
              onChange={handleChange}
              autoComplete="name"
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 0 }}>
            <div className="form-group">
              <label htmlFor="telefone">
                Telemóvel / WhatsApp{" "}
                <span style={{ color: NATANIEL_ATALIA_COLORS.accent }}>*</span>
              </label>
              <input
                id="telefone"
                name="telefone"
                type="tel"
                placeholder="Ex.: 84 000 0000 ou +258..."
                value={formData.telefone}
                onChange={handlePhoneChange}
                onBlur={handlePhoneBlur}
                autoComplete="tel"
              />
              <span className="na-rsvp-input-hint">
                Moçambique (84, 85, 86, 87, 82, 83) ou indicativo internacional
              </span>
            </div>

            <div className="form-group">
              <label htmlFor="email">Email (opcional)</label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="exemplo@email.com"
                value={formData.email}
                onChange={handleChange}
                autoComplete="email"
              />
            </div>
          </div>

          {formData.presenca === "Sim, com muito gosto" && (
            <div className="animate-in fade-in duration-300">
              <div className="form-group">
                <label>Acompanhantes (máximo 2 pessoas)</label>
                <div
                  className="na-rsvp-guests-pills"
                  role="radiogroup"
                  aria-label="Número de acompanhantes"
                >
                  <button
                    type="button"
                    className={`na-rsvp-guest-pill ${formData.acompanhantes === "0" ? "is-active" : ""}`}
                    onClick={() => handleGuestsSelect("0")}
                    role="radio"
                    aria-checked={formData.acompanhantes === "0"}
                  >
                    <span>Apenas eu (1 pessoa)</span>
                  </button>
                  <button
                    type="button"
                    className={`na-rsvp-guest-pill ${formData.acompanhantes === "1" ? "is-active" : ""}`}
                    onClick={() => handleGuestsSelect("1")}
                    role="radio"
                    aria-checked={formData.acompanhantes === "1"}
                  >
                    <span>Eu e +1 acompanhante (2 pessoas)</span>
                  </button>
                </div>
              </div>

              {formData.acompanhantes === "1" && (
                <div className="na-rsvp-companion-wrap animate-in fade-in duration-200">
                  <label htmlFor="nomeAcompanhante">
                    Nome do(a) acompanhante{" "}
                    <span
                      style={{
                        fontSize: "0.68rem",
                        textTransform: "none",
                        color: NATANIEL_ATALIA_COLORS.midnightLight,
                        fontWeight: 500,
                      }}
                    >
                      (opcional)
                    </span>
                  </label>
                  <input
                    id="nomeAcompanhante"
                    name="nomeAcompanhante"
                    type="text"
                    placeholder="Nome e apelido do acompanhante"
                    value={formData.nomeAcompanhante}
                    onChange={handleChange}
                    autoComplete="off"
                  />
                </div>
              )}

              <div className="form-group" style={{ marginTop: "14px" }}>
                <label htmlFor="restricoes">
                  Restrições alimentares (opcional)
                </label>
                <input
                  id="restricoes"
                  name="restricoes"
                  type="text"
                  placeholder="Ex.: Vegetariano, alergia..."
                  value={formData.restricoes}
                  onChange={handleChange}
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="mensagem">
              Mensagem de bênção aos noivos (opcional)
            </label>
            <textarea
              id="mensagem"
              name="mensagem"
              rows={2}
              placeholder="Escreve uma bênção especial para Atália & Nataniel..."
              value={formData.mensagem}
              onChange={handleChange}
              style={{ resize: "none" }}
            />
          </div>

          <button
            type="submit"
            className="submit cursor-pointer"
            id="submitRsvp"
          >
            <AtelierHeartIcon className="w-4 h-4" color="currentColor" />
            <span>Confirmação em Revisão (Draft)</span>
          </button>

          <div className="na-rsvp-quick-calendar">
            <a
              href={buildMomentGoogleCalendarUrl(NATANIEL_ATALIA_MOMENTS[0])}
              target="_blank"
              rel="noopener noreferrer"
              className="na-rsvp-btn-calendar"
              style={{ textDecoration: "none" }}
            >
              <AtelierCalendarIcon
                className="w-4 h-4"
                color={NATANIEL_ATALIA_COLORS.accent}
              />
              <span>Adicionar Casamento ao Google Calendar</span>
            </a>
            <button
              type="button"
              onClick={downloadWeddingIcs}
              className="na-rsvp-btn-calendar"
            >
              <AtelierCalendarIcon
                className="w-4 h-4"
                color={NATANIEL_ATALIA_COLORS.primary}
              />
              <span>Guardar Casamento (.ics)</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
