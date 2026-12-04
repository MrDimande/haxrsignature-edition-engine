"use client";

import React, { useEffect, useRef, useState, type FormEvent } from "react";
import { motion } from "motion/react";
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Feather,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldCheck,
  Upload,
  WifiOff,
} from "lucide-react";
import {
  uploadMemoryClient,
  validateClientMediaLimits,
  type ClientMemoryUploadProgress,
} from "@lib/memories/client-upload";
import { NEIDY_JOSE_CHALLENGES, NEIDY_JOSE_MEMORIES_PROFILE } from "@lib/memories/events/neidy-jose";

const DEFAULT_PRIVATE_IMAGE_MAX_BYTES = 15 * 1024 * 1024;
const DEFAULT_PRIVATE_VIDEO_MAX_BYTES = 20 * 1024 * 1024;

interface PrivateGuestExperienceProps {
  maxImageFileSizeBytes?: number;
  maxVideoFileSizeBytes?: number;
}

type AuthViewState =
  | "checking"
  | "needs_credential"
  | "authenticated"
  | "session_revoked"
  | "session_expired"
  | "access_denied"
  | "event_before"
  | "event_closed";

type SubmitState =
  | "idle"
  | "uploading"
  | "confirmed"
  | "connectivity_error"
  | "error";

interface ScheduleWindowInfo {
  opensAt: string;
  closesAt: string;
  retainUntil: string;
}

const maputoDateFormatter = new Intl.DateTimeFormat("pt-PT", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Africa/Maputo",
});

function formatMaputoIso(iso?: string): string | null {
  if (!iso) return null;
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return null;
  return maputoDateFormatter.format(new Date(parsed));
}

export function PrivateGuestExperience({
  maxImageFileSizeBytes = DEFAULT_PRIVATE_IMAGE_MAX_BYTES,
  maxVideoFileSizeBytes = DEFAULT_PRIVATE_VIDEO_MAX_BYTES,
}: PrivateGuestExperienceProps) {
  const { copy, theme } = NEIDY_JOSE_MEMORIES_PROFILE;
  const maxImageMb = Math.max(1, Math.round(maxImageFileSizeBytes / (1024 * 1024)));
  const maxVideoMb = Math.max(1, Math.round(maxVideoFileSizeBytes / (1024 * 1024)));

  const [authState, setAuthState] = useState<AuthViewState>("checking");
  const [authError, setAuthError] = useState<string>("");
  const [windowInfo, setWindowInfo] = useState<ScheduleWindowInfo | null>(null);
  const [credentialBusy, setCredentialBusy] = useState(false);

  const [selectedChallengeId, setSelectedChallengeId] = useState<string>("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [caption, setCaption] = useState<string>("");
  const [guestName, setGuestName] = useState<string>("");
  const [consentAccepted, setConsentAccepted] = useState<boolean>(false);

  const [submitState, setSubmitState] = useState<SubmitState>("idle");
  const [submitMessage, setSubmitMessage] = useState<string>("");
  const [progress, setProgress] = useState<ClientMemoryUploadProgress | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [completedChallengeIds, setCompletedChallengeIds] = useState<string[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const formSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof navigator !== "undefined") {
      setIsOnline(navigator.onLine);
    }
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/memories/private/session", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!active || !data) {
          if (active) setAuthState("needs_credential");
          return;
        }
        if (data.window) setWindowInfo(data.window as ScheduleWindowInfo);
        if (data.authenticated) {
          setAuthState("authenticated");
          return;
        }
        const allowedStates: AuthViewState[] = [
          "needs_credential",
          "session_revoked",
          "session_expired",
          "access_denied",
          "event_before",
          "event_closed",
        ];
        setAuthState(
          allowedStates.includes(data.state) ? (data.state as AuthViewState) : "needs_credential",
        );
      })
      .catch(() => {
        if (active) setAuthState("needs_credential");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const token = String(new FormData(form).get("credential") ?? "").trim();
    form.reset();
    if (!token) {
      setAuthError("Introduza a credencial individual recebida.");
      return;
    }

    setCredentialBusy(true);
    setAuthError("");
    try {
      const res = await fetch("/api/memories/private/session", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 429) {
          setAuthError("Demasiadas tentativas seguidas. Aguarde alguns minutos antes de tentar novamente.");
        } else if (res.status === 403 && typeof data.error === "string") {
          setAuthError(data.error);
        } else {
          setAuthError("O acesso está temporariamente indisponível. Tente novamente em instantes.");
        }
        return;
      }

      const check = await fetch("/api/memories/private/session", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      }).catch(() => null);
      const stateData = check ? await check.json().catch(() => null) : null;
      if (stateData?.window) setWindowInfo(stateData.window as ScheduleWindowInfo);
      if (stateData && !stateData.authenticated) {
        const nextState = stateData.state as AuthViewState | undefined;
        setAuthState(
          nextState === "event_before" ||
            nextState === "event_closed" ||
            nextState === "access_denied"
            ? nextState
            : "authenticated",
        );
        return;
      }
      setAuthState("authenticated");
      setSubmitState("idle");
      setSubmitMessage("");
    } catch {
      setAuthError("Verifique a ligação à Internet e volte a tentar.");
    } finally {
      setCredentialBusy(false);
    }
  }

  async function executeUpload() {
    if (!file || !consentAccepted || submitState === "uploading") return;
    const limitError = validateClientMediaLimits(file, {
      maxImageFileSizeBytes,
      maxVideoFileSizeBytes,
    });
    if (limitError) {
      setSubmitState("error");
      setSubmitMessage(limitError);
      setProgress(null);
      return;
    }
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setSubmitState("connectivity_error");
      setSubmitMessage(
        "Sem ligação à Internet neste momento. O seu ficheiro e dedicatória continuam prontos neste ecrã para reenvio seguro.",
      );
      return;
    }

    setSubmitState("uploading");
    setSubmitMessage("");
    setProgress({ phase: "hashing" });

    try {
      const outcome = await uploadMemoryClient({
        slug: "neidyejosewedding",
        file,
        challengeId: selectedChallengeId || undefined,
        caption: caption.trim() || undefined,
        guestName: guestName.trim() || undefined,
        privateConsent: true,
        maxImageFileSizeBytes,
        maxVideoFileSizeBytes,
        onProgress: (p) => setProgress(p),
      });

      if (outcome.status === "confirmed") {
        setSubmitState("confirmed");
        setSubmitMessage(
          outcome.message ||
            "Momento recebido com sucesso. Após revisão editorial, ficará guardado no álbum privado dos noivos.",
        );
        if (selectedChallengeId) {
          setCompletedChallengeIds((prev) =>
            prev.includes(selectedChallengeId) ? prev : [...prev, selectedChallengeId],
          );
        }
        setFile(null);
        setCaption("");
        setConsentAccepted(false);
        setProgress(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
      }

      if (outcome.status === "queued-offline") {
        setSubmitState("connectivity_error");
        setSubmitMessage(
          "Falha de conectividade durante a transferência. Os seus dados permanecem seguros aqui para reenvio seguro assim que a ligação estabilizar.",
        );
        setProgress(null);
        return;
      }

      const code = outcome.code;
      if (code === "SESSION_REVOKED") {
        setAuthState("session_revoked");
        setSubmitState("idle");
        setProgress(null);
        return;
      }
      if (code === "PRIVATE_SESSION_EXPIRED") {
        setAuthState("session_expired");
        setSubmitState("idle");
        setProgress(null);
        return;
      }
      if (code === "PRIVATE_SESSION_REQUIRED") {
        setAuthState("needs_credential");
        setAuthError(outcome.error);
        setSubmitState("idle");
        setProgress(null);
        return;
      }
      if (code === "ACCESS_DENIED") {
        setAuthState("access_denied");
        setSubmitState("idle");
        setProgress(null);
        return;
      }
      if (code === "EVENT_WINDOW_CLOSED") {
        setAuthState("event_closed");
        setSubmitState("idle");
        setProgress(null);
        return;
      }

      if (outcome.retryable) {
        setSubmitState("connectivity_error");
        setSubmitMessage(
          `${outcome.error} Pode tentar reenviar com segurança sem voltar a escolher o ficheiro.`,
        );
      } else {
        setSubmitState("error");
        setSubmitMessage(outcome.error);
      }
      setProgress(null);
    } catch {
      setSubmitState("connectivity_error");
      setSubmitMessage(
        "Falha de ligação ao confirmar o envio. O ficheiro mantém-se seleccionado para reenvio seguro.",
      );
      setProgress(null);
    }
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void executeUpload();
  }

  function handleChallengeCardClick(challengeId: string) {
    setSelectedChallengeId(challengeId);
    setSubmitState("idle");
    setSubmitMessage("");
    formSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const isImageFile =
    Boolean(file) &&
    (file!.type.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif)$/i.test(file!.name));
  const isVideoFile =
    Boolean(file) &&
    (file!.type.startsWith("video/") || /\.(mp4|mov|webm)$/i.test(file!.name));

  const progressText =
    progress?.phase === "hashing"
      ? "A verificar integridade criptográfica (SHA-256)…"
      : progress?.phase === "uploading"
        ? `A enviar em segurança (${progress.percent ?? 0}%)…`
        : progress?.phase === "verifying"
          ? "A confirmar recepção no servidor…"
          : "A processar…";

  if (authState === "checking") {
    return (
      <div className="mt-8 py-6 text-center" role="status" aria-live="polite">
        <p className="font-display text-xs tracking-[0.28em] uppercase text-[#2D5A4C]">
          A verificar sessão privada…
        </p>
      </div>
    );
  }

  if (authState === "session_revoked" || authState === "session_expired" || authState === "access_denied") {
    const headline =
      authState === "session_revoked"
        ? "Sessão privada revogada"
        : authState === "session_expired"
          ? "Sessão privada expirada"
          : "Acesso não autorizado ao envio";
    const description =
      authState === "session_revoked"
        ? "Esta credencial foi revogada pela organização. Solicite uma nova credencial individual à equipa HAXR caso necessite de enviar memórias."
        : authState === "session_expired"
          ? "A sua sessão temporária de 24 horas terminou. Utilize uma credencial válida para abrir uma nova sessão."
          : "O perfil associado a esta credencial não autoriza submissões de convidado.";

    return (
      <div
        className="mt-8 rounded-xl border border-[#CBB994] bg-[#F7F3EB] p-6 text-left space-y-4"
        role="alert"
      >
        <div className="flex items-start gap-3">
          <Lock className="w-5 h-5 text-[#0A211A] shrink-0 mt-0.5" aria-hidden />
          <div className="space-y-1.5">
            <h2 className="font-display text-xl text-[#0A211A]">{headline}</h2>
            <p className="font-body text-sm text-[#4A5E56] leading-relaxed">{description}</p>
          </div>
        </div>
        {authState !== "access_denied" && (
          <button
            type="button"
            onClick={() => {
              setAuthState("needs_credential");
              setAuthError("");
            }}
            className="inline-flex items-center gap-2 bg-[#0A211A] hover:bg-[#2D5A4C] transition-colors px-5 py-2.5 text-xs font-display tracking-[0.2em] uppercase text-[#FCFDFC]"
          >
            <KeyRound className="w-3.5 h-3.5" aria-hidden />
            <span>Introduzir nova credencial</span>
          </button>
        )}
      </div>
    );
  }

  if (authState === "event_before" || authState === "event_closed") {
    const opensLabel = formatMaputoIso(windowInfo?.opensAt);
    const closesLabel = formatMaputoIso(windowInfo?.closesAt);
    return (
      <div
        className="mt-8 rounded-xl border border-[#CBB994] bg-[#F7F3EB] p-6 text-left space-y-3"
        role="status"
      >
        <div className="flex items-start gap-3">
          <Clock className="w-5 h-5 text-[#0A211A] shrink-0 mt-0.5" aria-hidden />
          <div className="space-y-1.5">
            <h2 className="font-display text-xl text-[#0A211A]">
              {authState === "event_before"
                ? "Cápsula do Tempo ainda não aberta"
                : "Período oficial de envios encerrado"}
            </h2>
            <p className="font-body text-sm text-[#4A5E56] leading-relaxed">
              {authState === "event_before"
                ? "A recepção individual abre após confirmação oficial do início da janela de partilha."
                : "A janela de 14 dias da Cápsula do Tempo foi concluída. As memórias recebidas permanecem protegidas sob a política de retenção de 90 dias."}
            </p>
            {(opensLabel || closesLabel) && (
              <p className="font-body text-xs text-[#2D5A4C]">
                {authState === "event_before" && opensLabel ? `Abertura prevista: ${opensLabel} (Maputo)` : ""}
                {authState === "event_closed" && closesLabel ? `Encerramento: ${closesLabel} (Maputo)` : ""}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (authState !== "authenticated") {
    return (
      <div className="mt-8 text-left space-y-5">
        <div className="rounded-xl border border-[#CBB994]/60 bg-[#F7F3EB]/80 p-5 space-y-2">
          <div className="flex items-center gap-2 text-[#0A211A]">
            <ShieldCheck className="w-4 h-4 text-[#2D5A4C]" aria-hidden />
            <p className="font-display text-xs tracking-[0.22em] uppercase font-medium">
              Acesso Privado por Credencial Individual
            </p>
          </div>
          <p className="font-body text-xs sm:text-sm text-[#4A5E56] leading-relaxed">
            O QR geral conduz exclusivamente a esta entrada. Para proteger a privacidade de Neidy e José,
            introduza a credencial individual recebida para desbloquear os 12 desafios e enviar as suas fotografias.
          </p>
        </div>

        <form method="post" onSubmit={unlock} className="space-y-4">
          <label className="block font-display text-xs tracking-[0.16em] uppercase text-[#0A211A]">
            Credencial individual
            <input
              className="mt-2 block w-full rounded-sm border border-[#CBB994] bg-white px-4 py-3 font-body text-sm text-[#0A211A] placeholder:text-[#4A5E56]/55 focus:outline-none focus:border-[#0A211A]"
              name="credential"
              type="password"
              autoComplete="off"
              spellCheck={false}
              placeholder="Cole aqui a sua credencial individual"
              required
              maxLength={64}
            />
          </label>

          {authError && (
            <div
              className="flex items-start gap-2.5 rounded-sm border border-red-200 bg-red-50/90 p-3.5 text-red-900"
              role="alert"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden />
              <p className="font-body text-xs sm:text-sm leading-relaxed">{authError}</p>
            </div>
          )}

          <button
            type="submit"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#0A211A] hover:bg-[#2D5A4C] transition-colors px-7 py-3.5 text-xs font-display tracking-[0.22em] uppercase text-[#FCFDFC] disabled:opacity-60 cursor-pointer"
            disabled={credentialBusy}
          >
            <KeyRound className="w-3.5 h-3.5" aria-hidden />
            <span>{credentialBusy ? "A validar…" : "Entrar"}</span>
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mt-8 text-left space-y-10">
      {/* Banner de Estado da Sessão Privada & Janela */}
      <div className="rounded-xl border border-[#CBB994]/70 bg-[#F7F3EB] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-[#2D5A4C] shrink-0 mt-0.5" aria-hidden />
          <div>
            <p className="font-display text-xs tracking-[0.2em] uppercase text-[#0A211A] font-semibold">
              Sessão Privada Activa · Cápsula do Tempo (14 Dias)
            </p>
            <p className="font-body text-xs text-[#4A5E56] mt-0.5">
              Envio privado directo para os anfitriões · Álbum reservado exclusivamente a Neidy, José e equipa autorizada.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start sm:self-center shrink-0 rounded-full border border-[#0A211A]/20 bg-white px-3 py-1 font-display text-[10px] tracking-[0.18em] uppercase text-[#0A211A]">
          <CheckCircle2 className="w-3 h-3 text-[#2D5A4C]" aria-hidden />
          {completedChallengeIds.length} de {NEIDY_JOSE_CHALLENGES.length} desafios
        </span>
      </div>

      {!isOnline && (
        <div
          className="flex items-start gap-2.5 rounded-sm border border-amber-300 bg-amber-50 p-3.5 text-amber-950"
          role="status"
        >
          <WifiOff className="w-4 h-4 shrink-0 mt-0.5" aria-hidden />
          <p className="font-body text-xs leading-relaxed">
            Sem ligação detectada no dispositivo. Pode preparar a sua selecção aqui e enviar assim que o sinal regressar.
          </p>
        </div>
      )}

      {/* Grelha Editorial dos 12 Desafios + Momento Livre */}
      <section aria-labelledby="private-challenges-title" className="space-y-5">
        <div className="text-center space-y-1">
          <p className="font-display text-[10px] tracking-[0.32em] uppercase text-[#2D5A4C] font-medium">
            {copy.challengesSection.eyebrow}
          </p>
          <h2 id="private-challenges-title" className="font-display text-2xl font-light text-[#0A211A]">
            {copy.challengesSection.title}
          </h2>
          <p className="font-body text-xs text-[#4A5E56]">{copy.challengesSection.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {NEIDY_JOSE_CHALLENGES.map((challenge, index) => {
            const isDone = completedChallengeIds.includes(challenge.id);
            const isSelected = selectedChallengeId === challenge.id;
            return (
              <motion.button
                key={challenge.id}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.02, duration: 0.35 }}
                onClick={() => handleChallengeCardClick(challenge.id)}
                className="text-left p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between min-h-[124px]"
                style={{
                  backgroundColor: isSelected
                    ? "rgba(10, 33, 26, 0.05)"
                    : isDone
                      ? theme.cardCompletedBg
                      : "#FFFFFF",
                  borderColor: isSelected ? "#0A211A" : theme.borderColor,
                }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-display text-[10px] tracking-[0.2em] uppercase text-[#2D5A4C] font-semibold">
                      Desafio {challenge.number}
                    </span>
                    {isDone ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#0A211A] px-2 py-0.5 font-display text-[9px] tracking-[0.16em] uppercase text-[#FCFDFC]">
                        <Check className="w-2.5 h-2.5" aria-hidden />
                        Enviado
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#CBB994] px-2 py-0.5 font-display text-[9px] tracking-[0.16em] uppercase text-[#0A211A]">
                        <Camera className="w-2.5 h-2.5" aria-hidden />
                        {isSelected ? "Seleccionado" : "Escolher"}
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-base text-[#0A211A] leading-snug">{challenge.title}</h3>
                  <p className="font-body text-xs text-[#4A5E56] mt-1 leading-relaxed font-light">
                    {challenge.description}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>

        <div className="rounded-xl border border-[#CBB994] bg-[#F7F3EB]/70 p-4 text-center space-y-2.5">
          <div className="flex items-center justify-center gap-2 text-[#0A211A]">
            <Feather className="w-4 h-4 text-[#9E8960]" aria-hidden />
            <p className="font-display text-sm uppercase tracking-[0.18em]">{copy.spontaneousSection.title}</p>
          </div>
          <p className="font-body text-xs text-[#4A5E56] max-w-md mx-auto">
            {copy.spontaneousSection.description}
          </p>
          <button
            type="button"
            onClick={() => handleChallengeCardClick("")}
            className="inline-flex items-center gap-2 border border-[#0A211A] bg-white hover:bg-[#0A211A] hover:text-white transition-colors px-4 py-2 text-[10px] font-display tracking-[0.2em] uppercase text-[#0A211A] cursor-pointer"
          >
            Partilhar Momento Livre
          </button>
        </div>
      </section>

      {/* Formulário Seguro de Captura & Envio Privado */}
      <div
        ref={formSectionRef}
        className="rounded-xl border border-[#CBB994] bg-white p-5 sm:p-7 space-y-5 shadow-2xs"
      >
        <div className="border-b border-[#CBB994]/40 pb-3">
          <p className="font-display text-[10px] tracking-[0.26em] uppercase text-[#2D5A4C]">
            Envio Encriptado e Pré-Moderado
          </p>
          <h3 className="font-display text-xl text-[#0A211A] mt-0.5">
            {selectedChallengeId
              ? `Desafio #${selectedChallengeId} — ${
                  NEIDY_JOSE_CHALLENGES.find((c) => c.id === selectedChallengeId)?.title ?? ""
                }`
              : "Momento Livre"}
          </h3>
        </div>

        <form method="post" onSubmit={handleFormSubmit} className="space-y-4">
          <label className="block font-display text-xs tracking-[0.16em] uppercase text-[#0A211A]">
            Desafio
            <select
              className="mt-2 block w-full rounded-sm border border-[#CBB994] bg-[#FCFDFC] p-3 font-body text-sm text-[#0A211A]"
              name="challenge"
              value={selectedChallengeId}
              onChange={(event) => setSelectedChallengeId(event.target.value)}
            >
              <option value="">Momento Livre</option>
              {NEIDY_JOSE_CHALLENGES.map((challenge) => (
                <option key={challenge.id} value={challenge.id}>
                  {challenge.title}
                </option>
              ))}
            </select>
          </label>

          <label className="block font-display text-xs tracking-[0.16em] uppercase text-[#0A211A]">
            Fotografia ou vídeo
            <input
              ref={fileInputRef}
              className="mt-2 block w-full rounded-sm border border-dashed border-[#CBB994] bg-[#F7F3EB]/60 p-3 font-body text-xs sm:text-sm text-[#0A211A]"
              type="file"
              accept="image/*,video/*"
              required
              onChange={(event) => {
                const chosen = event.target.files?.[0] ?? null;
                if (chosen) {
                  const limitError = validateClientMediaLimits(chosen, {
                    maxImageFileSizeBytes,
                    maxVideoFileSizeBytes,
                  });
                  if (limitError) {
                    setFile(null);
                    setSubmitState("error");
                    setSubmitMessage(limitError);
                    setProgress(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                    return;
                  }
                }
                setFile(chosen);
                setSubmitState("idle");
                setSubmitMessage("");
                setProgress(null);
              }}
            />
          </label>

          <p className="font-body text-[11px] text-[#4A5E56] leading-relaxed">
            Limites operacionais por envio: fotografias até <strong>{maxImageMb} MB</strong> (JPG, PNG, WEBP, HEIC/HEIF)
            e vídeos curtos até <strong>{maxVideoMb} MB</strong> ({maxVideoMb} MiB · MP4, MOV, WEBM).
          </p>

          {previewUrl && isImageFile && (
            <div className="rounded-sm border border-[#CBB994]/50 bg-[#F7F3EB] p-2">
              {/* Local object URL. Next Image cannot optimise a browser-local file. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="Pré-visualização da fotografia"
                className="max-h-64 w-full object-contain"
              />
            </div>
          )}

          {previewUrl && isVideoFile && (
            <div className="rounded-sm border border-[#CBB994]/50 bg-black p-1">
              <video
                src={previewUrl}
                aria-label="Pré-visualização do vídeo"
                controls
                playsInline
                className="max-h-64 w-full"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block font-display text-xs tracking-[0.14em] uppercase text-[#0A211A]">
              Seu nome (opcional)
              <input
                type="text"
                maxLength={80}
                value={guestName}
                onChange={(event) => setGuestName(event.target.value)}
                placeholder="Ex: Família Matsinhe"
                className="mt-1.5 block w-full rounded-sm border border-[#CBB994]/80 bg-[#FCFDFC] px-3 py-2 font-body text-sm text-[#0A211A]"
              />
            </label>
            <label className="block font-display text-xs tracking-[0.14em] uppercase text-[#0A211A]">
              Dedicatória (opcional)
              <input
                type="text"
                maxLength={200}
                value={caption}
                onChange={(event) => setCaption(event.target.value)}
                placeholder="Uma breve nota para os noivos"
                className="mt-1.5 block w-full rounded-sm border border-[#CBB994]/80 bg-[#FCFDFC] px-3 py-2 font-body text-sm text-[#0A211A]"
              />
            </label>
          </div>

          <div className="rounded-sm border border-[#CBB994]/60 bg-[#F7F3EB]/70 p-3.5 space-y-2">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                name="consent"
                required
                checked={consentAccepted}
                onChange={(event) => setConsentAccepted(event.target.checked)}
                className="mt-1 h-4 w-4 accent-[#0A211A]"
              />
              <span className="font-body text-xs sm:text-sm text-[#0A211A] leading-relaxed">
                Autorizo a moderação e partilha desta memória com Neidy e José no álbum privado.
              </span>
            </label>
            <p className="font-body text-[11px] text-[#4A5E56] pl-6 leading-relaxed">
              Política privada: retenção durante 90 dias após encerramento, álbum inacessível ao público geral,
              e qualquer utilização comercial futura exige consentimento explícito separado. Pode solicitar remoção mediante verificação.
            </p>
          </div>

          {submitState === "uploading" && (
            <div className="rounded-sm border border-[#CBB994] bg-[#F7F3EB] p-3.5 space-y-2" role="status">
              <div className="flex items-center justify-between text-xs font-body text-[#0A211A]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Upload className="w-3.5 h-3.5 text-[#2D5A4C]" aria-hidden />
                  {progressText}
                </span>
                {typeof progress?.percent === "number" && (
                  <span className="font-display font-semibold">{progress.percent}%</span>
                )}
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#CBB994]/35">
                <div
                  className="h-full bg-[#0A211A] transition-all duration-200"
                  style={{ width: `${progress?.phase === "verifying" ? 100 : (progress?.percent ?? 12)}%` }}
                />
              </div>
            </div>
          )}

          {submitState === "confirmed" && submitMessage && (
            <div
              className="flex items-start gap-2.5 rounded-sm border border-emerald-300 bg-emerald-50 p-3.5 text-emerald-950"
              role="status"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#2D5A4C]" aria-hidden />
              <div className="space-y-0.5">
                <p className="font-display text-xs tracking-[0.18em] uppercase font-semibold">
                  Memória recebida
                </p>
                <p className="font-body text-xs sm:text-sm leading-relaxed">{submitMessage}</p>
              </div>
            </div>
          )}

          {submitState === "connectivity_error" && submitMessage && (
            <div
              className="rounded-sm border border-amber-300 bg-amber-50 p-3.5 text-amber-950 space-y-2.5"
              role="alert"
            >
              <div className="flex items-start gap-2.5">
                <WifiOff className="w-4 h-4 shrink-0 mt-0.5" aria-hidden />
                <p className="font-body text-xs sm:text-sm leading-relaxed">{submitMessage}</p>
              </div>
              <button
                type="button"
                onClick={() => void executeUpload()}
                className="inline-flex items-center gap-2 bg-[#0A211A] hover:bg-[#2D5A4C] px-4 py-2 text-[11px] font-display tracking-[0.18em] uppercase text-white cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden />
                <span>Tentar reenviar com segurança</span>
              </button>
            </div>
          )}

          {submitState === "error" && submitMessage && (
            <div
              className="flex items-start gap-2.5 rounded-sm border border-red-200 bg-red-50 p-3.5 text-red-900"
              role="alert"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden />
              <p className="font-body text-xs sm:text-sm leading-relaxed">{submitMessage}</p>
            </div>
          )}

          <div className="pt-1">
            <button
              type="submit"
              disabled={submitState === "uploading"}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#0A211A] hover:bg-[#2D5A4C] transition-colors px-7 py-3.5 text-xs font-display tracking-[0.22em] uppercase text-[#FCFDFC] disabled:opacity-60 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden />
              <span>{submitState === "uploading" ? "A enviar…" : "Enviar memória"}</span>
            </button>
          </div>
        </form>

        <p className="sr-only" role="status" aria-live="polite">
          {submitState === "uploading" ? progressText : submitState === "idle" ? "" : submitMessage}
        </p>
      </div>
    </div>
  );
}
