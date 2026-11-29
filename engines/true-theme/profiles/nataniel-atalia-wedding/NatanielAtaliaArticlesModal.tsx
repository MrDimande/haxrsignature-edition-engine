"use client";

import React, { useEffect, useState, useMemo, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { NATANIEL_ATALIA_TRANSITIONS } from "@lib/nataniel-atalia-wedding/motion";
import { INVITATIONS } from "@data/invitations";
import {
  NATANIEL_ATALIA_GIFT_CATEGORIES,
  getNatanielAtaliaInitialPublicGifts,
  type NatanielAtaliaGiftCategory,
  type NatanielAtaliaPublicGiftItem,
} from "@data/gifts/nataniel-atalia";
import {
  NATANIEL_ATALIA_COLORS,
  NATANIEL_ATALIA_SLUG,
} from "@lib/nataniel-atalia-wedding/event-details";

const INITIAL_GIFTS: NatanielAtaliaPublicGiftItem[] =
  getNatanielAtaliaInitialPublicGifts();

interface NatanielAtaliaArticlesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function AtelierCloseIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function AtelierCrestIcon({
  className = "w-3.5 h-3.5",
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
      <polygon points="12 2 20 12 12 22 4 12" />
      <circle cx="12" cy="12" r="2.5" strokeWidth="1" />
    </svg>
  );
}

function AtelierAllCategoriesIcon({
  className = "w-4 h-4",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <polygon points="12 2 2 12 12 22 22 12 12 2" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function AtelierAppliancesIcon({
  className = "w-4 h-4",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <line x1="4" y1="8" x2="20" y2="8" />
      <circle cx="12" cy="14" r="3.5" />
    </svg>
  );
}

function AtelierFurnitureIcon({
  className = "w-4 h-4",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 11V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v4" />
      <path d="M3 11h18v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-6Z" />
      <path d="M6 19v2M18 19v2" />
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
      <rect x="3" y="10" width="18" height="11" rx="1.5" />
      <line x1="12" y1="10" x2="12" y2="21" />
      <line x1="3" y1="15" x2="21" y2="15" />
      <path d="M12 10C10.5 7.5 7.5 6 6 7.5C4.5 9 6.5 10 12 10Z" />
      <path d="M12 10C13.5 7.5 16.5 6 18 7.5C19.5 9 17.5 10 12 10Z" />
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

function AtelierAlertIcon({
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
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

function AtelierPackageCheckIcon({
  className = "w-4 h-4",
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
      <path d="M16.5 9.4 7.55 4.24a1.78 1.78 0 0 0-2.5 1.55v12.42a1.78 1.78 0 0 0 .91 1.55l8.54 4.93a1.78 1.78 0 0 0 2.5-1.55V10.72a1.78 1.78 0 0 0-.91-1.32Z" />
      <polyline points="15 15 18 18 22 13" />
    </svg>
  );
}

function AtelierHeartIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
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

function AtelierBackArrowIcon({
  className = "w-3.5 h-3.5",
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
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
    </svg>
  );
}

function getCategoryIcon(category: string) {
  switch (category) {
    case "electrodomesticos":
      return AtelierAppliancesIcon;
    case "mobiliario":
      return AtelierFurnitureIcon;
    default:
      return AtelierAllCategoriesIcon;
  }
}

export function NatanielAtaliaArticlesModal({
  isOpen,
  onClose,
}: NatanielAtaliaArticlesModalProps) {
  const isDraftLocked = INVITATIONS[NATANIEL_ATALIA_SLUG]?.status !== "active";
  const [gifts, setGifts] =
    useState<NatanielAtaliaPublicGiftItem[]>(INITIAL_GIFTS);
  const [reservationsEnabled, setReservationsEnabled] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<
    NatanielAtaliaGiftCategory | "todas"
  >("todas");
  const [activeItem, setActiveItem] =
    useState<NatanielAtaliaPublicGiftItem | null>(null);
  const [isHonorsExpanded, setIsHonorsExpanded] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const fetchGifts = async () => {
    try {
      const res = await fetch(
        `/api/gifts?slug=atalianatanielswedding&t=${Date.now()}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (data.success && Array.isArray(data.gifts)) {
        setGifts(data.gifts);
        setReservationsEnabled(Boolean(data.registry?.reservationsEnabled));
      }
    } catch (err) {
      console.error("Erro ao sincronizar catálogo de Atália & Nataniel:", err);
    }
  };

  useEffect(() => {
    fetchGifts();
  }, []);

  useEffect(() => {
    if (isOpen) {
      triggerRef.current = document.activeElement as HTMLElement | null;
      fetchGifts();
      document.body.classList.add("na-artigos-modal-open");
      document.documentElement.classList.add("na-artigos-modal-open");

      setTimeout(() => {
        closeButtonRef.current?.focus();
      }, 50);
    } else {
      document.body.classList.remove("na-artigos-modal-open");
      document.documentElement.classList.remove("na-artigos-modal-open");
      setActiveItem(null);
      setFeedback(null);
      setIsHonorsExpanded(false);
      triggerRef.current?.focus();
    }
    return () => {
      document.body.classList.remove("na-artigos-modal-open");
      document.documentElement.classList.remove("na-artigos-modal-open");
    };
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === "Escape") {
        if (activeItem) {
          setActiveItem(null);
          setFeedback(null);
        } else {
          onClose();
        }
        return;
      }

      if (e.key === "Tab" && modalRef.current) {
        const focusableElements = modalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            lastElement.focus();
            e.preventDefault();
          }
        } else {
          if (document.activeElement === lastElement) {
            firstElement.focus();
            e.preventDefault();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, activeItem, onClose]);

  const filteredGifts = useMemo(() => {
    if (selectedCategory === "todas") return gifts;
    return gifts.filter((g) => g.category === selectedCategory);
  }, [gifts, selectedCategory]);

  const selectedGifts = useMemo(() => {
    return gifts.filter((g) => g.selectedQuantity > 0);
  }, [gifts]);

  const totalArticles = gifts.length;

  const handleOpenReserve = (item: NatanielAtaliaPublicGiftItem) => {
    if (item.availableQuantity <= 0) return;
    setActiveItem(item);
    setQuantity(1);
    setFeedback(null);
  };

  const handleReserveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem || isSubmitting) return;

    if (!reservationsEnabled) {
      setFeedback({
        type: "error",
        message: isDraftLocked
          ? "Este convite encontra-se em modo de revisão (draft). As reservas online serão activadas após a publicação oficial."
          : "As reservas online de presentes encontram-se temporariamente bloqueadas pela organização.",
      });
      return;
    }

    if (!guestName.trim()) {
      setFeedback({
        type: "error",
        message: "Por favor, indica o teu nome completo.",
      });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/gifts/reserve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: "atalianatanielswedding",
          itemId: activeItem.id,
          quantity,
          guestName: guestName.trim(),
          guestPhone: guestPhone.trim() || undefined,
          message: message.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setFeedback({
          type: "success",
          message: `Presente "${activeItem.name}" confirmado com carinho.`,
        });
        await fetchGifts();
        setTimeout(() => {
          setActiveItem(null);
          setGuestName("");
          setGuestPhone("");
          setMessage("");
          setFeedback(null);
        }, 2200);
      } else {
        setFeedback({
          type: "error",
          message:
            data.error || "Não foi possível confirmar a escolha neste momento.",
        });
        await fetchGifts();
      }
    } catch {
      setFeedback({
        type: "error",
        message: "Ocorreu uma falha de ligação. Por favor, tenta novamente.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="na-artigos-modal-overlay"
          className="artigos-modal-overlay na-atelier-overlay is-open"
          id="artigosModalOverlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="artigos-modal-title"
          aria-describedby="artigos-modal-desc"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={NATANIEL_ATALIA_TRANSITIONS.modalBackdrop}
        >
          <motion.div
            ref={modalRef}
            className="artigos-modal na-atelier-modal"
            id="artigosModalDialog"
            initial={{ opacity: 0, y: 16, scale: 0.975 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={NATANIEL_ATALIA_TRANSITIONS.modalSurface}
          >
        <div className="na-atelier-header">
          <div className="na-atelier-header__lead">
            <div className="na-atelier-header__eyebrow">
              <AtelierCrestIcon
                className="w-3.5 h-3.5"
                color={NATANIEL_ATALIA_COLORS.accent}
              />
              <span>LISTA OFICIAL DE CASAMENTO</span>
            </div>
            <h2 className="na-atelier-header__title" id="artigos-modal-title">
              Lista de Presentes
            </h2>
            <p className="na-atelier-header__desc" id="artigos-modal-desc">
              Com amor e carinho, escolhe um dos 5 artigos oficiais para o novo
              lar de Atália &amp; Nataniel.
            </p>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            className="na-atelier-header__close"
            id="closeArtigosModal"
            onClick={onClose}
            aria-label="Fechar lista de presentes"
          >
            <AtelierCloseIcon className="w-4 h-4" />
          </button>
        </div>

        {selectedGifts.length > 0 && (
          <div className="na-atelier-mural">
            <button
              type="button"
              onClick={() => setIsHonorsExpanded((prev) => !prev)}
              className="na-atelier-mural__btn"
              aria-expanded={isHonorsExpanded}
            >
              <div className="na-atelier-mural__left">
                <div className="na-atelier-mural__icon-box">
                  <AtelierPackageCheckIcon
                    className="w-4 h-4"
                    color={NATANIEL_ATALIA_COLORS.accent}
                  />
                </div>
                <div>
                  <h3 className="na-atelier-mural__title">
                    Mural de Presentes Oferecidos
                  </h3>
                  <p className="na-atelier-mural__sub">
                    {selectedGifts.length}{" "}
                    {selectedGifts.length === 1
                      ? "presente já escolhido"
                      : "presentes já escolhidos"}
                  </p>
                </div>
              </div>

              <div className="na-atelier-mural__right">
                <span className="na-atelier-mural__badge">
                  {selectedGifts.length}
                </span>
                <span className="na-atelier-mural__toggle-text">
                  {isHonorsExpanded ? "Ocultar ▲" : "Ver lista ▼"}
                </span>
              </div>
            </button>

            {isHonorsExpanded && (
              <div className="na-atelier-mural__grid">
                {selectedGifts.map((item) => (
                  <div
                    key={`selected-${item.id}`}
                    className="na-atelier-mural__item"
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        overflow: "hidden",
                      }}
                    >
                      <AtelierCheckIcon
                        className="w-4 h-4 shrink-0"
                        color="#1E6B37"
                      />
                      <span
                        style={{
                          fontWeight: 600,
                          color: NATANIEL_ATALIA_COLORS.primary,
                          textOverflow: "ellipsis",
                          overflow: "hidden",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {item.name}
                      </span>
                    </div>
                    <span
                      style={{
                        fontSize: "0.68rem",
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: "6px",
                        background: NATANIEL_ATALIA_COLORS.surface,
                        border: `1px solid ${NATANIEL_ATALIA_COLORS.ivoryBorder}`,
                        color: NATANIEL_ATALIA_COLORS.primary,
                        flexShrink: 0,
                      }}
                    >
                      {item.selectedQuantity}{" "}
                      {item.selectedQuantity === 1 ? "unidade" : "unidades"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="na-atelier-nav-categories">
          <div
            className="na-atelier-nav-categories__track"
            role="tablist"
            aria-label="Filtrar presentes por categoria"
          >
            {NATANIEL_ATALIA_GIFT_CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              const count =
                cat.id === "todas"
                  ? totalArticles
                  : gifts.filter((g) => g.category === cat.id).length;

              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-label={cat.label}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`na-atelier-pill ${isSelected ? "is-active" : ""}`}
                >
                  {cat.id === "todas" ? (
                    <span>
                      <span className="na-all-short">TODAS</span>
                      <span className="na-all-long"> AS CATEGORIAS</span>
                    </span>
                  ) : (
                    <span>{cat.label}</span>
                  )}
                  <span className="na-atelier-pill__badge">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="na-atelier-catalog">
          <div className="na-atelier-grid">
            {filteredGifts.map((item) => {
              const isSoldOut = item.availableQuantity <= 0;
              const CategoryIcon = getCategoryIcon(item.category);

              return (
                <div
                  key={item.id}
                  className={`na-atelier-card ${isSoldOut ? "is-sold-out" : ""}`}
                >
                  <div className="na-atelier-card__top">
                    <div className="na-atelier-card__category">
                      <div className="na-atelier-card__cat-icon">
                        <CategoryIcon className="w-3.5 h-3.5" />
                      </div>
                      <span className="na-atelier-card__cat-label">
                        {item.categoryLabel}
                      </span>
                    </div>

                    <div style={{ flexShrink: 0 }}>
                      {isSoldOut ? (
                        <span className="na-atelier-card__badge na-atelier-card__badge--sold">
                          Já oferecido
                        </span>
                      ) : (
                        <span className="na-atelier-card__badge na-atelier-card__badge--available">
                          {item.availableQuantity} disponível
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="na-atelier-card__body">
                    <h3 className="na-atelier-card__title">{item.name}</h3>
                    <p className="na-atelier-card__meta">
                      {isSoldOut
                        ? "Já oferecido para o novo lar dos noivos"
                        : "Artigo oficial do enxoval · 1 unidade disponível"}
                    </p>
                  </div>

                  <div className="na-atelier-card__bottom">
                    <button
                      type="button"
                      disabled={isSoldOut}
                      onClick={() => handleOpenReserve(item)}
                      className="na-atelier-card__btn"
                    >
                      {!isSoldOut && (
                        <AtelierGiftRibbonIcon className="w-4 h-4 shrink-0" />
                      )}
                      <span>
                        {isSoldOut
                          ? "Já escolhido ✓"
                          : reservationsEnabled
                            ? "Escolher presente"
                            : isDraftLocked
                              ? "Ver artigo (Draft)"
                              : "Consultar artigo"}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="na-atelier-footer">
          <AtelierHeartIcon className="w-3.5 h-3.5 shrink-0" />
          <span className="na-atelier-footer__text">
            A vossa bênção é o nosso maior presente.
          </span>
        </div>

        <AnimatePresence>
          {activeItem && (
            <motion.div
              key={`drawer-${activeItem.id}`}
              className="na-atelier-drawer"
              id="reservationFormContainer"
              role="region"
              aria-label="Painel de Confirmação de Presente"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={NATANIEL_ATALIA_TRANSITIONS.modalSurface}
            >
            <div className="na-atelier-drawer__header">
              <div className="na-atelier-header__eyebrow">
                <AtelierGiftRibbonIcon
                  className="w-4 h-4"
                  color={NATANIEL_ATALIA_COLORS.accent}
                />
                <span>Gesto de Carinho &amp; Enxoval</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveItem(null);
                  setFeedback(null);
                }}
                className="na-atelier-pill"
                style={{
                  minHeight: "38px",
                  padding: "6px 14px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <AtelierBackArrowIcon
                  className="w-3.5 h-3.5 shrink-0"
                  color="currentColor"
                />
                <span>Voltar à lista</span>
              </button>
            </div>

            <div className="na-atelier-drawer__content">
              <div className="na-atelier-drawer__form-box">
                <div className="na-atelier-jewel">
                  <div
                    style={{
                      width: "42px",
                      height: "42px",
                      borderRadius: "12px",
                      background: "#ffffff",
                      border: `1px solid ${NATANIEL_ATALIA_COLORS.ivoryBorder}`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: NATANIEL_ATALIA_COLORS.primary,
                      marginBottom: "8px",
                      boxShadow: "0 2px 6px rgba(12, 28, 44, 0.06)",
                    }}
                  >
                    {React.createElement(getCategoryIcon(activeItem.category), {
                      className: "w-5 h-5",
                    })}
                  </div>
                  <span
                    style={{
                      fontSize: "0.65rem",
                      fontWeight: 700,
                      letterSpacing: "0.18em",
                      textTransform: "uppercase",
                      color: NATANIEL_ATALIA_COLORS.midnightLight,
                    }}
                  >
                    {activeItem.categoryLabel}
                  </span>
                  <h3
                    style={{
                      fontFamily:
                        "var(--font-playfair-display), var(--font-display), 'Playfair Display', Georgia, serif",
                      fontSize: "1.6rem",
                      fontWeight: 400,
                      color: NATANIEL_ATALIA_COLORS.primary,
                      margin: "4px 0 6px 0",
                    }}
                  >
                    {activeItem.name}
                  </h3>
                  <p
                    style={{
                      fontSize: "0.8rem",
                      color: NATANIEL_ATALIA_COLORS.text,
                      margin: 0,
                    }}
                  >
                    Artigo oficial do enxoval · Disponível:{" "}
                    <strong>{activeItem.availableQuantity}</strong> de{" "}
                    {activeItem.totalQuantity}
                  </p>
                </div>

                {!reservationsEnabled && (
                  <div
                    role="status"
                    style={{
                      padding: "12px 16px",
                      borderRadius: "12px",
                      fontSize: "0.78rem",
                      background: NATANIEL_ATALIA_COLORS.surface,
                      color: NATANIEL_ATALIA_COLORS.primary,
                      border: `1px solid ${NATANIEL_ATALIA_COLORS.secondary}`,
                    }}
                  >
                    {isDraftLocked ? (
                      <>
                        <strong>Modo de Revisão (Draft):</strong> as reservas
                        reais encontram-se bloqueadas até à publicação oficial do
                        convite.
                      </>
                    ) : (
                      <>
                        <strong>Lista em Exposição:</strong> os 5 artigos
                        oficiais e os canais de contribuição estão disponíveis
                        para consulta; as reservas online aguardam activação da
                        organização.
                      </>
                    )}
                  </div>
                )}

                {feedback && (
                  <div
                    style={{
                      padding: "14px 18px",
                      borderRadius: "12px",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      background:
                        feedback.type === "success" ? "#F0FDF4" : "#FEF2F2",
                      color:
                        feedback.type === "success" ? "#166534" : "#991B1B",
                      border:
                        feedback.type === "success"
                          ? "1px solid #BBF7D0"
                          : "1px solid #FECACA",
                    }}
                    role="alert"
                  >
                    {feedback.type === "success" ? (
                      <AtelierCheckIcon
                        className="w-5 h-5 shrink-0"
                        color="#166534"
                      />
                    ) : (
                      <AtelierAlertIcon
                        className="w-5 h-5 shrink-0"
                        color="#991B1B"
                      />
                    )}
                    <span>{feedback.message}</span>
                  </div>
                )}

                <form
                  onSubmit={handleReserveSubmit}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                    background: "#ffffff",
                    padding: "20px",
                    borderRadius: "18px",
                    border: `1px solid ${NATANIEL_ATALIA_COLORS.ivoryBorder}`,
                    boxShadow: "0 2px 8px rgba(12, 28, 44, 0.04)",
                  }}
                >
                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "0.7rem",
                        fontWeight: 700,
                        letterSpacing: "0.14em",
                        textTransform: "uppercase",
                        color: NATANIEL_ATALIA_COLORS.primary,
                        marginBottom: "6px",
                      }}
                    >
                      O teu nome completo{" "}
                      <span style={{ color: NATANIEL_ATALIA_COLORS.accent }}>
                        *
                      </span>
                    </label>
                    <input
                      type="text"
                      required
                      disabled={!reservationsEnabled}
                      placeholder="O teu primeiro e último nome"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      className="na-atelier-input"
                    />
                  </div>

                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "0.7rem",
                        fontWeight: 700,
                        letterSpacing: "0.14em",
                        textTransform: "uppercase",
                        color: NATANIEL_ATALIA_COLORS.primary,
                        marginBottom: "6px",
                      }}
                    >
                      Telemóvel / WhatsApp (opcional)
                    </label>
                    <input
                      type="tel"
                      disabled={!reservationsEnabled}
                      placeholder="Ex.: +258 84 000 0000"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      className="na-atelier-input"
                    />
                  </div>

                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "0.7rem",
                        fontWeight: 700,
                        letterSpacing: "0.14em",
                        textTransform: "uppercase",
                        color: NATANIEL_ATALIA_COLORS.primary,
                        marginBottom: "6px",
                      }}
                    >
                      Mensagem de bênção aos noivos (opcional)
                    </label>
                    <textarea
                      rows={2}
                      disabled={!reservationsEnabled}
                      placeholder="Escreve uma bênção especial para Atália & Nataniel..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="na-atelier-input"
                      style={{ minHeight: "72px", resize: "none" }}
                    />
                  </div>

                  <div style={{ paddingTop: "6px" }}>
                    <button
                      type="submit"
                      disabled={!reservationsEnabled || isSubmitting}
                      className="na-atelier-drawer__submit-btn"
                    >
                      <AtelierGiftRibbonIcon className="w-4 h-4" />
                      <span>
                        {!reservationsEnabled
                          ? "Reservas disponíveis após publicação"
                          : isSubmitting
                            ? "A confirmar com carinho..."
                            : "Confirmar escolha com carinho"}
                      </span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
            </motion.div>
          )}
        </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
