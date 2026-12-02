"use client";

import React, { useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Camera,
  Image as ImageIcon,
  Video,
  X,
  Check,
  AlertCircle,
  Loader2,
  SlidersHorizontal,
  WifiOff,
  ShieldCheck,
} from "lucide-react";
import type { MemoriesEventConfig } from "@lib/memories/config";
import type { MemoriesEventProfile, MemoriesChallengeDefinition } from "@lib/memories/events/types";
import { uploadMemoryClient } from "@lib/memories/client-upload";
import { queueOfflineMemory } from "@lib/memories/offline-queue";
import { getMemoriesConsentNotice } from "@lib/memories/ugc-notice";
import {
  optimizePhoto,
  isEnhanceable,
} from "@engines/true-theme/profiles/jessica-samuel-wedding/memories/plus-memorias-enhance";

interface PlusMemoriesCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  challenge: MemoriesChallengeDefinition | null;
  config: MemoriesEventConfig;
  profile: MemoriesEventProfile;
  tableId?: string;
  participantId?: string;
  onConfirmedSuccess: (challengeId?: string) => void;
  onQueuedOffline: () => void;
}

export function PlusMemoriesCaptureModal({
  isOpen,
  onClose,
  challenge,
  config,
  profile,
  tableId,
  participantId,
  onConfirmedSuccess,
  onQueuedOffline,
}: PlusMemoriesCaptureModalProps) {
  const { copy, theme } = profile;
  const maxImageMb = Math.round(config.maxImageFileSizeBytes / (1024 * 1024));
  const maxVideoMb = Math.round(config.maxVideoFileSizeBytes / (1024 * 1024));
  const consentNotice = getMemoriesConsentNotice({
    moderationRequired: config.galleryModerationPolicy === "approved-only",
    retentionMonths: copy.captureModal.retentionMonths,
  });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [guestName, setGuestName] = useState("");
  const [caption, setCaption] = useState("");
  const [showNameField, setShowNameField] = useState(false);
  const [enhanceEnabled, setEnhanceEnabled] = useState(true);
  const [consentAccepted, setConsentAccepted] = useState(
    !copy.captureModal.consentRequired
  );
  const [status, setStatus] = useState<
    "idle" | "optimizing" | "uploading" | "confirmed" | "queued-offline" | "error"
  >("idle");
  const [wasModerated, setWasModerated] = useState(
    config.galleryModerationPolicy === "approved-only"
  );
  const [errorMessage, setErrorMessage] = useState("");

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (previewUrl) URL.revokeObjectURL(previewUrl);

    setSelectedFile(file);
    setStatus("idle");
    setErrorMessage("");

    if (file.type.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)) {
      if (file.type.startsWith("image/") && !/heic|heif/i.test(file.type)) {
        setPreviewUrl(URL.createObjectURL(file));
      } else {
        setPreviewUrl(null);
      }
    } else {
      setPreviewUrl(null);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setGuestName("");
    setCaption("");
    setShowNameField(false);
    setEnhanceEnabled(true);
    setConsentAccepted(!copy.captureModal.consentRequired);
    setStatus("idle");
    setErrorMessage("");
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  const enqueueAndShowOffline = async (fileToQueue: File) => {
    await queueOfflineMemory({
      slug: config.invitationSlug,
      blob: fileToQueue,
      fileName: fileToQueue.name,
      contentType: fileToQueue.type,
      guestName: guestName.trim() || undefined,
      caption: caption.trim().slice(0, config.maxCaptionLength) || undefined,
      challengeId: challenge?.id,
      tableId,
      participantId,
    });
    setStatus("queued-offline");
    setErrorMessage("");
    setTimeout(() => {
      onQueuedOffline();
      handleClose();
    }, 2400);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    if (copy.captureModal.consentRequired && !consentAccepted) {
      setStatus("error");
      setErrorMessage("Por favor confirme a autorização de partilha antes de enviar.");
      return;
    }

    let fileToUpload = selectedFile;

    if (enhanceEnabled && isEnhanceable(selectedFile)) {
      setStatus("optimizing");
      try {
        fileToUpload = await optimizePhoto(selectedFile);
      } catch {
        fileToUpload = selectedFile;
      }
    }

    setStatus("uploading");
    setErrorMessage("");

    try {
      const outcome = await uploadMemoryClient({
        slug: config.invitationSlug,
        file: fileToUpload,
        challengeId: challenge?.id,
        tableId,
        guestName: guestName.trim() || undefined,
        caption: caption.trim().slice(0, config.maxCaptionLength) || undefined,
        participantId,
      });

      if (outcome.status === "confirmed") {
        setWasModerated(outcome.moderationRequired);
        setStatus("confirmed");
        setTimeout(() => {
          onConfirmedSuccess(challenge?.id);
          handleClose();
        }, 1900);
        return;
      }

      if (outcome.status === "queued-offline") {
        await enqueueAndShowOffline(fileToUpload);
        return;
      }

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        await enqueueAndShowOffline(fileToUpload);
        return;
      }

      setStatus("error");
      setErrorMessage(outcome.error);
    } catch {
      await enqueueAndShowOffline(fileToUpload);
    }
  };

  const showEnhanceToggle = selectedFile && isEnhanceable(selectedFile);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs">
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={challenge ? challenge.title : copy.captureModal.freeMomentTitle}
          initial={{ opacity: 0, y: 100 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 100 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-lg rounded-t-2xl sm:rounded-xl shadow-2xl border overflow-hidden max-h-[90vh] flex flex-col"
          style={{
            backgroundColor: theme.cardBg,
            borderColor: theme.borderColor,
            color: theme.inkText,
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between px-6 py-4 border-b"
            style={{
              backgroundColor: theme.mutedSurfaceBg,
              borderColor: theme.borderColor,
            }}
          >
            <div>
              <p
                className="font-display text-[9px] tracking-[0.26em] uppercase"
                style={{ color: theme.accentText }}
              >
                {challenge
                  ? `Desafio #${challenge.number}`
                  : copy.captureModal.freeMomentEyebrow}
              </p>
              <h3
                className="font-display text-lg font-normal leading-snug"
                style={{ color: theme.inkText }}
              >
                {challenge ? challenge.title : copy.captureModal.freeMomentTitle}
              </h3>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="p-2 opacity-60 hover:opacity-100 transition-opacity rounded-full"
              aria-label="Fechar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="p-6 overflow-y-auto space-y-5">
            {status === "confirmed" ? (
              <div className="py-10 text-center space-y-3">
                <div
                  className="w-14 h-14 rounded-full flex items-center justify-center mx-auto shadow-md"
                  style={{
                    backgroundColor: theme.accentBg,
                    color: theme.ctaText,
                  }}
                >
                  <Check className="w-8 h-8" aria-hidden />
                </div>
                <h4
                  className="font-display text-2xl font-light"
                  style={{ color: theme.inkText }}
                >
                  {copy.captureModal.confirmedTitle}
                </h4>
                <p
                  className="font-body text-sm italic max-w-sm mx-auto"
                  style={{ color: theme.mutedText }}
                >
                  {wasModerated
                    ? copy.captureModal.moderatedDescription
                    : copy.captureModal.confirmedDescription}
                </p>
              </div>
            ) : status === "queued-offline" ? (
              <div className="py-10 text-center space-y-3">
                <div
                  className="w-14 h-14 rounded-full flex items-center justify-center mx-auto shadow-sm border"
                  style={{
                    backgroundColor: theme.accentSoftBg,
                    borderColor: theme.accentBorderColor,
                    color: theme.accentText,
                  }}
                >
                  <WifiOff className="w-7 h-7" aria-hidden />
                </div>
                <h4
                  className="font-display text-xl font-normal uppercase tracking-wider"
                  style={{ color: theme.inkText }}
                >
                  {copy.captureModal.queuedTitle}
                </h4>
                <p
                  className="font-body text-xs sm:text-sm max-w-sm mx-auto leading-relaxed"
                  style={{ color: theme.mutedText }}
                >
                  {copy.captureModal.queuedDescription}
                </p>
              </div>
            ) : (
              <>
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/mp4,video/quicktime,video/webm"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {!selectedFile ? (
                  <div className="space-y-4 py-3">
                    <p
                      className="font-body text-xs text-center"
                      style={{ color: theme.mutedText }}
                    >
                      {copy.captureModal.choosePrompt}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <button
                        type="button"
                        onClick={() => cameraInputRef.current?.click()}
                        className="flex flex-col items-center justify-center p-5 rounded-lg border transition-all gap-2 plus-memories-btn-outline"
                      >
                        <Camera className="w-6 h-6" style={{ color: theme.accentText }} aria-hidden />
                        <span className="font-display text-[10px] tracking-[0.2em] uppercase">
                          Tirar Foto
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => galleryInputRef.current?.click()}
                        className="flex flex-col items-center justify-center p-5 rounded-lg border transition-all gap-2 plus-memories-btn-outline"
                      >
                        <ImageIcon className="w-6 h-6" style={{ color: theme.accentText }} aria-hidden />
                        <span className="font-display text-[10px] tracking-[0.2em] uppercase">
                          Galeria
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => videoInputRef.current?.click()}
                        className="flex flex-col items-center justify-center p-5 rounded-lg border transition-all gap-2 plus-memories-btn-outline"
                      >
                        <Video className="w-6 h-6" style={{ color: theme.accentText }} aria-hidden />
                        <span className="font-display text-[10px] tracking-[0.2em] uppercase">
                          Vídeo Curto
                        </span>
                      </button>
                    </div>

                    <p
                      className="text-[11px] text-center pt-1"
                      style={{ color: theme.mutedText }}
                    >
                      Fotos até {maxImageMb} MB · Vídeos até {maxVideoMb} MB
                    </p>

                    <div
                      className="p-3 rounded-lg border text-[11px] leading-relaxed space-y-1"
                      style={{
                        backgroundColor: theme.mutedSurfaceBg,
                        borderColor: theme.borderColor,
                        color: theme.mutedText,
                      }}
                    >
                      <p className="font-medium flex items-center gap-1.5" style={{ color: theme.inkText }}>
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" style={{ color: theme.accentText }} aria-hidden />
                        <span>Privacidade e Curadoria</span>
                      </p>
                      <p>{consentNotice.moderationNote}</p>
                      <p>{consentNotice.privacyNote}</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div
                      className="relative rounded-lg overflow-hidden border bg-black/5 max-h-56 flex items-center justify-center"
                      style={{ borderColor: theme.borderColor }}
                    >
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt="Pré-visualização do momento"
                          className="max-h-56 object-contain w-full"
                        />
                      ) : (
                        <div className="py-10 text-center px-4">
                          <Video className="w-10 h-10 mx-auto mb-2" style={{ color: theme.accentText }} aria-hidden />
                          <p className="font-body text-xs font-medium break-all" style={{ color: theme.inkText }}>
                            {selectedFile.name}
                          </p>
                          <p className="text-[11px]" style={{ color: theme.mutedText }}>
                            {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB
                          </p>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={handleReset}
                        className="absolute top-2 right-2 p-1.5 bg-black/65 text-white rounded-full hover:bg-black transition-colors"
                        title="Trocar ficheiro"
                        aria-label="Trocar ficheiro"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {showEnhanceToggle && (
                      <button
                        type="button"
                        onClick={() => setEnhanceEnabled(!enhanceEnabled)}
                        className="plus-memories-enhance-toggle w-full flex items-center gap-3 text-left"
                        data-active={enhanceEnabled}
                      >
                        <div
                          className="w-9 h-5 rounded-full relative transition-colors shrink-0"
                          style={{
                            backgroundColor: enhanceEnabled ? theme.accentBg : theme.borderColor,
                          }}
                        >
                          <div
                            className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
                              enhanceEnabled ? "left-4" : "left-0.5"
                            }`}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <SlidersHorizontal
                              className="w-3.5 h-3.5"
                              style={{ color: theme.accentText }}
                              aria-hidden
                            />
                            <span
                              className="font-display text-[10px] tracking-[0.15em] uppercase font-medium"
                              style={{ color: theme.inkText }}
                            >
                              {copy.captureModal.optimizeLabel}
                            </span>
                          </div>
                          <p className="text-[11px] mt-0.5" style={{ color: theme.mutedText }}>
                            {copy.captureModal.optimizeDescription}
                          </p>
                        </div>
                      </button>
                    )}

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="pm-caption-input"
                          className="block text-[10px] tracking-[0.2em] uppercase"
                          style={{ color: theme.mutedText }}
                        >
                          {copy.captureModal.captionLabel}
                        </label>
                        <span className="text-[10px]" style={{ color: theme.mutedText }}>
                          {caption.length}/{config.maxCaptionLength}
                        </span>
                      </div>
                      <textarea
                        id="pm-caption-input"
                        rows={2}
                        maxLength={config.maxCaptionLength}
                        value={caption}
                        onChange={(e) => setCaption(e.target.value)}
                        placeholder={copy.captureModal.captionPlaceholder}
                        className="w-full px-3 py-2 text-sm rounded border focus:outline-none focus:ring-1 resize-none"
                        style={{
                          backgroundColor: theme.mutedSurfaceBg,
                          borderColor: theme.borderColor,
                          color: theme.inkText,
                        }}
                      />
                    </div>

                    {!showNameField ? (
                      <button
                        type="button"
                        onClick={() => setShowNameField(true)}
                        className="text-xs hover:underline font-body transition-all block"
                        style={{ color: theme.accentText }}
                      >
                        {copy.captureModal.nameToggleLabel}
                      </button>
                    ) : (
                      <div className="space-y-1">
                        <label
                          htmlFor="pm-guest-name-input"
                          className="block text-[10px] tracking-[0.2em] uppercase"
                          style={{ color: theme.mutedText }}
                        >
                          {copy.captureModal.nameFieldLabel}
                        </label>
                        <input
                          id="pm-guest-name-input"
                          type="text"
                          maxLength={config.maxGuestNameLength}
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          placeholder={copy.captureModal.namePlaceholder}
                          className="w-full px-3 py-2 text-sm rounded border focus:outline-none focus:ring-1"
                          style={{
                            backgroundColor: theme.mutedSurfaceBg,
                            borderColor: theme.borderColor,
                            color: theme.inkText,
                          }}
                        />
                      </div>
                    )}

                    {/* Consentimento e Privacidade */}
                    <div
                      className="p-3 rounded-lg border text-[11px] space-y-2"
                      style={{
                        backgroundColor: theme.mutedSurfaceBg,
                        borderColor: theme.borderColor,
                        color: theme.mutedText,
                      }}
                    >
                      {copy.captureModal.consentRequired ? (
                        <label className="flex items-start gap-2.5 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={consentAccepted}
                            onChange={(e) => {
                              setConsentAccepted(e.target.checked);
                              if (status === "error") setErrorMessage("");
                            }}
                            className="mt-0.5 h-4 w-4 rounded shrink-0 accent-[#0A211A]"
                          />
                          <span style={{ color: theme.inkText }}>{consentNotice.consentLabel}</span>
                        </label>
                      ) : (
                        <p>{consentNotice.consentLabel}</p>
                      )}
                      <p>{consentNotice.moderationNote}</p>
                    </div>

                    {status === "error" && (
                      <div className="p-3 rounded bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden />
                        <span>{errorMessage}</span>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleUpload()}
                      disabled={
                        status === "uploading" ||
                        status === "optimizing" ||
                        (copy.captureModal.consentRequired && !consentAccepted)
                      }
                      className="w-full py-3.5 px-6 rounded-sm font-display text-[10px] sm:text-[11px] tracking-[0.24em] uppercase flex items-center justify-center gap-2 disabled:opacity-50 plus-memories-btn-primary"
                    >
                      {status === "optimizing" ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                          <span>{copy.captureModal.optimizingLabel}</span>
                        </>
                      ) : status === "uploading" ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                          <span>{copy.captureModal.uploadingLabel}</span>
                        </>
                      ) : (
                        <span>{copy.captureModal.submitLabel}</span>
                      )}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
