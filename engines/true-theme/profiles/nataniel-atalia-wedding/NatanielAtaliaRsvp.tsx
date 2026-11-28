"use client";

import React, { useState } from "react";
import { INVITATIONS } from "@data/invitations";
import {
  NATANIEL_ATALIA_COLORS,
  NATANIEL_ATALIA_COUPLE,
  NATANIEL_ATALIA_MOMENTS,
  NATANIEL_ATALIA_SLUG,
  buildMomentGoogleCalendarUrl,
  buildMomentIcsContent,
} from "@lib/nataniel-atalia-wedding/event-details";
import {
  NATANIEL_ATALIA_MOMENT_OPTIONS,
  NATANIEL_ATALIA_PERSONAL_NOTE_MAX_CHARS,
  countCodePoints,
  type NatanielAtaliaMomentChoice,
} from "@lib/nataniel-atalia-wedding/rsvp-moments";
import { submitUniversalRsvp } from "@lib/rsvp/universal-client";
import { triggerCelebrationConfetti } from "./NatanielAtaliaAmbient";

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

function AtelierGiftRibbonIcon({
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
      <rect x="3" y="8" width="18" height="13" rx="2" />
      <line x1="12" y1="8" x2="12" y2="21" />
      <line x1="3" y1="13" x2="21" y2="13" />
      <path d="M12 8C10.5 5 7.5 3.5 6 5C4.5 6.5 6.5 8 12 8Z" />
      <path d="M12 8C13.5 5 16.5 3.5 18 5C19.5 6.5 17.5 8 12 8Z" />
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

const MOMENT_CARDS: ReadonlyArray<{
  choice: NatanielAtaliaMomentChoice;
  title: string;
  desc: string;
  attending: boolean;
}> = [
  {
    choice: "casamento",
    title: "Casamento — 05/12/2026",
    desc: "Xai-Xai · Bairro de Marien Ngouabi (11h00).",
    attending: true,
  },
  {
    choice: "xiguiane",
    title: "Xiguiane — 06/12/2026",
    desc: "Maputo · Bairro do Fomento Sial (11h00).",
    attending: true,
  },
  {
    choice: "ambos",
    title: "Ambos os momentos",
    desc: "Participarei no Casamento (05/12) e no Xiguiane (06/12).",
    attending: true,
  },
  {
    choice: "declined",
    title: "Não comparecerá",
    desc: "Não poderei estar, mas celebro convosco em oração e carinho.",
    attending: false,
  },
];

export function NatanielAtaliaRsvp() {
  const isDraftLocked = INVITATIONS[NATANIEL_ATALIA_SLUG]?.status !== "active";

  const [formData, setFormData] = useState<{
    nome: string;
    nomeAcompanhante: string;
    email: string;
    telefone: string;
    acompanhantes: string;
    ceremonyMoment: "" | NatanielAtaliaMomentChoice;
    restricoes: string;
    mensagem: string;
  }>({
    nome: "",
    nomeAcompanhante: "",
    email: "",
    telefone: "",
    acompanhantes: "0",
    ceremonyMoment: "",
    restricoes: "",
    mensagem: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successStatus, setSuccessStatus] = useState<null | {
    attending: boolean;
    momentChoice: NatanielAtaliaMomentChoice;
    name: string;
    guestsCount: number;
    companionName?: string;
    phone: string;
  }>(null);

  const isAttendingSelected =
    formData.ceremonyMoment === "casamento" ||
    formData.ceremonyMoment === "xiguiane" ||
    formData.ceremonyMoment === "ambos";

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

  const handleMomentSelect = (choice: NatanielAtaliaMomentChoice) => {
    setFormData((prev) => ({ ...prev, ceremonyMoment: choice }));
    setErrorMessage("");
  };

  const handleGuestsSelect = (value: string) => {
    setFormData((prev) => ({ ...prev, acompanhantes: value }));
  };

  const validate = (): boolean => {
    if (!formData.ceremonyMoment) {
      setErrorMessage(
        "Por favor, indica em qual momento irás celebrar connosco (Casamento, Xiguiane, Ambos os momentos ou Não comparecerá)."
      );
      return false;
    }

    if (!formData.nome.trim()) {
      setErrorMessage("Por favor, preenche o teu nome completo.");
      return false;
    }

    if (!formData.telefone.trim()) {
      setErrorMessage("Por favor, indica o teu telemóvel para contacto.");
      return false;
    }

    const digits = formData.telefone.replace(/\D/g, "");
    if (digits.length < 8) {
      setErrorMessage("Por favor, indica um telemóvel válido (mínimo 8 dígitos).");
      return false;
    }

    if (formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      setErrorMessage("Por favor, indica um email válido ou deixa o campo em branco.");
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isDraftLocked) {
      setErrorMessage(
        "Convite em modo de revisão (draft): a confirmação online de presença será activada apenas após a publicação oficial."
      );
      return;
    }

    if (!validate() || !formData.ceremonyMoment) return;

    setIsSubmitting(true);
    setErrorMessage("");

    const momentChoice = formData.ceremonyMoment;
    const isAttending = NATANIEL_ATALIA_MOMENT_OPTIONS[momentChoice].attending;
    const guestsCount = isAttending ? (formData.acompanhantes === "1" ? 2 : 1) : 0;
    const companionNameTrimmed = formData.nomeAcompanhante.trim();
    const normalizedPhone = normalizePhoneForSubmission(formData.telefone.trim());

    const companionLine =
      isAttending && formData.acompanhantes === "1" && companionNameTrimmed
        ? `Acompanhante: ${companionNameTrimmed}`
        : "";
    const restrictionsLine =
      isAttending && formData.restricoes.trim()
        ? `Restrições: ${formData.restricoes.trim()}`
        : "";
    const messageLine = formData.mensagem.trim() ? formData.mensagem.trim() : "";

    const composedPersonalNote = [companionLine, restrictionsLine, messageLine]
      .filter(Boolean)
      .join(" · ");

    try {
      const result = await submitUniversalRsvp({
        slug: NATANIEL_ATALIA_SLUG,
        name: formData.nome.trim(),
        attending: isAttending,
        guests: guestsCount,
        ceremonyMoment: momentChoice,
        email: formData.email.trim() || undefined,
        phone: normalizedPhone || undefined,
        messageForBride: composedPersonalNote || undefined,
        honeypot: "",
      });

      if (
        result.outcome.kind !== "success" &&
        result.outcome.kind !== "persisted_partial"
      ) {
        setErrorMessage(
          result.outcome.message || "Não foi possível registar a confirmação."
        );
        return;
      }

      setSuccessStatus({
        attending: isAttending,
        momentChoice,
        name: formData.nome.trim(),
        guestsCount,
        companionName:
          isAttending && formData.acompanhantes === "1"
            ? companionNameTrimmed
            : undefined,
        phone: normalizedPhone,
      });

      if (isAttending) {
        setTimeout(() => {
          triggerCelebrationConfetti();
        }, 200);
      }
    } catch (err) {
      console.error("RSVP error:", err);
      setErrorMessage(
        "Não foi possível enviar o RSVP agora. Verifica a ligação e tenta novamente."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const downloadMomentIcs = (momentIndex: 0 | 1) => {
    const moment = NATANIEL_ATALIA_MOMENTS[momentIndex];
    const ics = buildMomentIcsContent(moment);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", moment.icsFilename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleOpenGiftsModal = () => {
    const modalBtn = document.getElementById("openArtigosModal");
    if (modalBtn) {
      modalBtn.click();
    } else {
      document
        .getElementById("presentes")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const personalCharCount = countCodePoints(formData.mensagem);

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

      {isDraftLocked && (
        <div className="na-rsvp-draft-banner" role="status">
          <strong>Pré-visualização em preparação (Draft)</strong> — O registo
          online encontra-se temporariamente bloqueado até à publicação oficial.
        </div>
      )}

      {successStatus ? (
        <div
          className={`rsvp-confirmation na-rsvp-success-card animate-in fade-in duration-300 ${
            successStatus.attending
              ? "rsvp-confirmation--yes"
              : "rsvp-confirmation--no"
          }`}
          role="status"
        >
          <div className="na-rsvp-success-crest">
            {successStatus.attending ? (
              <AtelierDiamondIcon
                className="w-6 h-6"
                color={NATANIEL_ATALIA_COLORS.accent}
              />
            ) : (
              <AtelierDoveIcon
                className="w-6 h-6"
                color={NATANIEL_ATALIA_COLORS.mutedEditorial}
              />
            )}
          </div>

          <h3 className="rsvp-confirmation__title na-rsvp-success-title">
            {successStatus.attending
              ? `Presença Confirmada, ${successStatus.name}!`
              : `Obrigado pelo carinho, ${successStatus.name}`}
          </h3>

          <p className="rsvp-confirmation__text na-rsvp-success-text">
            {successStatus.attending
              ? "A tua confirmação ficou registada com muito carinho na lista oficial de Atália & Nataniel."
              : "Registámos a tua resposta com carinho. Sentiremos a tua falta nesta celebração."}
          </p>

          <div className="na-rsvp-receipt-card animate-in fade-in duration-300">
            <div className="na-rsvp-receipt-header">
              <AtelierDiamondIcon
                className="w-3.5 h-3.5"
                color={NATANIEL_ATALIA_COLORS.accent}
              />
              <span>Comprovativo Oficial de Confirmação</span>
            </div>
            <div className="na-rsvp-receipt-body">
              <div className="na-rsvp-receipt-row">
                <span className="na-rsvp-receipt-label">Convidado(a)</span>
                <span className="na-rsvp-receipt-value">
                  {successStatus.name}
                </span>
              </div>
              <div className="na-rsvp-receipt-row">
                <span className="na-rsvp-receipt-label">Momento(s)</span>
                <span className="na-rsvp-receipt-value">
                  <strong>
                    {
                      NATANIEL_ATALIA_MOMENT_OPTIONS[successStatus.momentChoice]
                        .label
                    }
                  </strong>
                </span>
              </div>
              <div className="na-rsvp-receipt-row">
                <span className="na-rsvp-receipt-label">Lugares Reservados</span>
                <span className="na-rsvp-receipt-value">
                  {successStatus.attending ? (
                    successStatus.guestsCount === 2 ? (
                      <>
                        <span>
                          <strong>2 lugares</strong> (Tu e Acompanhante)
                        </span>
                        {successStatus.companionName && (
                          <span className="na-rsvp-receipt-subvalue">
                            Acompanhante: {successStatus.companionName}
                          </span>
                        )}
                      </>
                    ) : (
                      <span>
                        <strong>1 lugar individual</strong>
                      </span>
                    )
                  ) : (
                    <span>Ausência registada</span>
                  )}
                </span>
              </div>
              <div className="na-rsvp-receipt-row">
                <span className="na-rsvp-receipt-label">Contacto Registado</span>
                <span className="na-rsvp-receipt-value">
                  {successStatus.phone}
                </span>
              </div>
              <div className="na-rsvp-receipt-row">
                <span className="na-rsvp-receipt-label">Estado</span>
                <span
                  className={`na-rsvp-receipt-badge ${
                    successStatus.attending ? "is-confirmed" : "is-declined"
                  }`}
                >
                  {successStatus.attending
                    ? "Presença Confirmada ✓"
                    : "Ausência Notificada"}
                </span>
              </div>
            </div>
            <div className="na-rsvp-receipt-footer">
              Registo cerimonial HAXR Signature · Atália &amp; Nataniel 2026
            </div>
          </div>

          <div className="na-rsvp-success-actions">
            {successStatus.attending &&
              (successStatus.momentChoice === "casamento" ||
                successStatus.momentChoice === "ambos") && (
                <>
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
                    <span>Google Calendar · Casamento (05/12)</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => downloadMomentIcs(0)}
                    className="na-rsvp-btn-calendar"
                  >
                    <AtelierCalendarIcon
                      className="w-4 h-4"
                      color={NATANIEL_ATALIA_COLORS.primary}
                    />
                    <span>Guardar Casamento (.ics)</span>
                  </button>
                </>
              )}

            {successStatus.attending &&
              (successStatus.momentChoice === "xiguiane" ||
                successStatus.momentChoice === "ambos") && (
                <>
                  <a
                    href={buildMomentGoogleCalendarUrl(NATANIEL_ATALIA_MOMENTS[1])}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="na-rsvp-btn-calendar"
                    style={{ textDecoration: "none" }}
                  >
                    <AtelierCalendarIcon
                      className="w-4 h-4"
                      color={NATANIEL_ATALIA_COLORS.accent}
                    />
                    <span>Google Calendar · Xiguiane (06/12)</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => downloadMomentIcs(1)}
                    className="na-rsvp-btn-calendar"
                  >
                    <AtelierCalendarIcon
                      className="w-4 h-4"
                      color={NATANIEL_ATALIA_COLORS.primary}
                    />
                    <span>Guardar Xiguiane (.ics)</span>
                  </button>
                </>
              )}

            <button
              type="button"
              onClick={handleOpenGiftsModal}
              className="na-rsvp-btn-gifts"
            >
              <AtelierGiftRibbonIcon className="w-4 h-4" />
              <span>Ver Lista de Presentes</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSuccessStatus(null);
                setErrorMessage("");
              }}
              style={{
                background: "transparent",
                border: "none",
                fontSize: "0.75rem",
                color: NATANIEL_ATALIA_COLORS.primary,
                textDecoration: "underline",
                cursor: "pointer",
                padding: "8px",
                marginTop: "4px",
              }}
            >
              Alterar ou enviar nova confirmação
            </button>
          </div>
        </div>
      ) : (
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
                  Em qual momento vais participar?{" "}
                  <span style={{ color: NATANIEL_ATALIA_COLORS.accent }}>*</span>
                </span>
                {formData.ceremonyMoment && (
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
                aria-label="Escolha do momento cerimonial"
              >
                {MOMENT_CARDS.map((card) => {
                  const isSelected = formData.ceremonyMoment === card.choice;
                  const stateClass = isSelected
                    ? card.attending
                      ? "is-selected-yes"
                      : "is-selected-no"
                    : "";
                  return (
                    <button
                      key={card.choice}
                      type="button"
                      data-moment-choice={card.choice}
                      className={`na-rsvp-choice-card ${stateClass}`}
                      onClick={() => handleMomentSelect(card.choice)}
                      role="radio"
                      aria-checked={isSelected}
                    >
                      <div className="na-rsvp-choice-card__badge">
                        {card.choice === "xiguiane" ? (
                          <AtelierCalendarIcon className="w-4 h-4" />
                        ) : card.attending ? (
                          <AtelierDiamondIcon className="w-4 h-4" />
                        ) : (
                          <AtelierDoveIcon className="w-4 h-4" />
                        )}
                      </div>
                      <h4 className="na-rsvp-choice-card__title">
                        <span>{card.title}</span>
                        {isSelected && (
                          <AtelierCheckIcon
                            className="w-4 h-4 shrink-0"
                            color={
                              card.attending
                                ? NATANIEL_ATALIA_COLORS.primary
                                : NATANIEL_ATALIA_COLORS.mutedEditorial
                            }
                          />
                        )}
                      </h4>
                      <p className="na-rsvp-choice-card__desc">{card.desc}</p>
                    </button>
                  );
                })}
              </div>

              <select
                id="ceremonyMoment"
                name="ceremonyMoment"
                value={formData.ceremonyMoment}
                onChange={handleChange}
                style={{ display: "none" }}
                tabIndex={-1}
                aria-hidden="true"
              >
                <option value="">Por favor, seleciona...</option>
                {MOMENT_CARDS.map((card) => (
                  <option key={card.choice} value={card.choice}>
                    {card.title}
                  </option>
                ))}
              </select>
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

            {isAttendingSelected && (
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

                  <select
                    id="acompanhantes"
                    name="acompanhantes"
                    value={formData.acompanhantes}
                    onChange={handleChange}
                    style={{ display: "none" }}
                    tabIndex={-1}
                    aria-hidden="true"
                  >
                    <option value="0">Apenas eu (1 pessoa)</option>
                    <option value="1">Eu e +1 acompanhante (2 pessoas)</option>
                  </select>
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
                {formData.ceremonyMoment === "declined"
                  ? "Mensagem de carinho para os noivos (opcional)"
                  : "Mensagem de bênção aos noivos (opcional)"}
              </label>
              <textarea
                id="mensagem"
                name="mensagem"
                rows={formData.ceremonyMoment === "declined" ? 3 : 2}
                maxLength={NATANIEL_ATALIA_PERSONAL_NOTE_MAX_CHARS}
                placeholder={
                  formData.ceremonyMoment === "declined"
                    ? "Deixa uma palavra de carinho e felicidades para Atália & Nataniel..."
                    : "Escreve uma bênção especial para Atália & Nataniel..."
                }
                value={formData.mensagem}
                onChange={handleChange}
                style={{ resize: "none" }}
              />
              <span className="na-rsvp-input-hint">
                {personalCharCount}/{NATANIEL_ATALIA_PERSONAL_NOTE_MAX_CHARS} caracteres
              </span>
            </div>

            <button
              type="submit"
              className="submit cursor-pointer"
              id="submitRsvp"
              disabled={isSubmitting}
            >
              {isDraftLocked ? (
                <>
                  <AtelierHeartIcon className="w-4 h-4" color="currentColor" />
                  <span>Confirmação em Revisão (Draft)</span>
                </>
              ) : isSubmitting ? (
                <span>A registar com carinho...</span>
              ) : formData.ceremonyMoment === "declined" ? (
                <>
                  <AtelierDoveIcon className="w-4 h-4" />
                  <span>Enviar Resposta com Carinho</span>
                </>
              ) : (
                <>
                  <AtelierHeartIcon className="w-4 h-4" color="currentColor" />
                  <span>Confirmar Presença com Alegria</span>
                </>
              )}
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
                <span>Adicionar Casamento (05/12) ao Google Calendar</span>
              </a>
              <button
                type="button"
                onClick={() => downloadMomentIcs(0)}
                className="na-rsvp-btn-calendar"
              >
                <AtelierCalendarIcon
                  className="w-4 h-4"
                  color={NATANIEL_ATALIA_COLORS.primary}
                />
                <span>Guardar Casamento (.ics)</span>
              </button>
              <a
                href={buildMomentGoogleCalendarUrl(NATANIEL_ATALIA_MOMENTS[1])}
                target="_blank"
                rel="noopener noreferrer"
                className="na-rsvp-btn-calendar"
                style={{ textDecoration: "none" }}
              >
                <AtelierCalendarIcon
                  className="w-4 h-4"
                  color={NATANIEL_ATALIA_COLORS.accent}
                />
                <span>Adicionar Xiguiane (06/12) ao Google Calendar</span>
              </a>
              <button
                type="button"
                onClick={() => downloadMomentIcs(1)}
                className="na-rsvp-btn-calendar"
              >
                <AtelierCalendarIcon
                  className="w-4 h-4"
                  color={NATANIEL_ATALIA_COLORS.primary}
                />
                <span>Guardar Xiguiane (.ics)</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
