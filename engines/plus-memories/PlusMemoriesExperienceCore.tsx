"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Compass, Edit3, WifiOff, RefreshCw } from "lucide-react";
import type { MemoriesEventConfig } from "@lib/memories/config";
import type { MemoriesChallengeDefinition, MemoriesEventProfile } from "@lib/memories/events/types";
import { ensureMemoriesGuestSession, memoriesFetch } from "@lib/memories/client-session";
import { uploadMemoryClient } from "@lib/memories/client-upload";
import { getQueuedMemories, processOfflineQueue } from "@lib/memories/offline-queue";
import {
  getCompletedChallenges,
  markChallengeCompleted,
  replaceCompletedChallenges,
} from "@lib/memories/progress-storage";
import {
  getOrCreateParticipantId,
  getCompetitionOptInStatus,
  getParticipantName,
  type OptInStatus,
} from "@engines/true-theme/profiles/jessica-samuel-wedding/memories/plus-memorias-identity";
import { PlusMemoriesIntro } from "./PlusMemoriesIntro";
import { PlusMemoriesChallengeGrid } from "./PlusMemoriesChallengeGrid";
import { PlusMemoriesProgress } from "./PlusMemoriesProgress";
import { PlusMemoriesLiveGallery } from "./PlusMemoriesLiveGallery";
import { PlusMemoriesCaptureModal } from "./PlusMemoriesCaptureModal";
import { PlusMemoriesCompetitionOptIn } from "./PlusMemoriesCompetitionOptIn";
import { PlusMemoriesCompletionModal } from "./PlusMemoriesCompletionModal";
import { PlusMemoriesToast } from "./PlusMemoriesToast";
import { PlusMemoriesFooter } from "./PlusMemoriesFooter";
import "./plus-memories.css";

interface PlusMemoriesExperienceCoreProps {
  config: MemoriesEventConfig;
  profile: MemoriesEventProfile;
  tableId?: string;
}

export function PlusMemoriesExperienceCore({
  config,
  profile,
  tableId,
}: PlusMemoriesExperienceCoreProps) {
  const slug = config.invitationSlug;
  const competitionEnabled = Boolean(config.competition?.enabled);
  const challengeIds = profile.challenges.map((c) => c.id);

  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [selectedChallenge, setSelectedChallenge] =
    useState<MemoriesChallengeDefinition | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCompletionModalOpen, setIsCompletionModalOpen] = useState(false);
  const [galleryRefreshTrigger, setGalleryRefreshTrigger] = useState(0);
  const [pendingOfflineCount, setPendingOfflineCount] = useState(0);
  const [syncingOffline, setSyncingOffline] = useState(false);

  const [participantId, setParticipantId] = useState<string>("");
  const [optInStatus, setOptInStatus] = useState<OptInStatus>("undecided");
  const [participantName, setParticipantNameState] = useState<string>("");
  const [isEditingOptIn, setIsEditingOptIn] = useState(false);
  const [windowState, setWindowState] = useState<"open" | "before" | "after">("open");

  useEffect(() => {
    const nowMs = Date.now();
    const opensMs = config.opensAt ? Date.parse(config.opensAt) : null;
    const closesMs = config.closesAt ? Date.parse(config.closesAt) : null;
    if (opensMs && Number.isFinite(opensMs) && nowMs < opensMs) {
      setWindowState("before");
    } else if (closesMs && Number.isFinite(closesMs) && nowMs > closesMs) {
      setWindowState("after");
    } else {
      setWindowState("open");
    }
  }, [config.closesAt, config.opensAt]);

  const refreshPendingQueueCount = useCallback(async () => {
    const items = await getQueuedMemories(slug);
    setPendingOfflineCount(items.length);
  }, [slug]);

  const syncOfflineQueue = useCallback(async () => {
    setSyncingOffline(true);
    try {
      const result = await processOfflineQueue(slug, async (item) => {
        const file = new File([item.blob], item.fileName, {
          type: item.contentType || "image/jpeg",
        });
        const outcome = await uploadMemoryClient({
          slug: item.slug,
          file,
          challengeId: item.challengeId,
          tableId: item.tableId,
          guestName: item.guestName,
          caption: item.caption,
          participantId: item.participantId,
        });
        if (outcome.status === "confirmed") return { status: "confirmed" };
        if (outcome.status === "queued-offline") return { status: "queued-offline" };
        return { status: "error", retryable: outcome.retryable };
      });

      if (result.uploadedChallengeIds.length > 0) {
        for (const chId of result.uploadedChallengeIds) {
          const updated = markChallengeCompleted(slug, chId);
          setCompletedIds(updated);
        }
      }

      if (result.uploadedCount > 0) {
        setGalleryRefreshTrigger((prev) => prev + 1);
      }

      await refreshPendingQueueCount();
    } finally {
      setSyncingOffline(false);
    }
  }, [refreshPendingQueueCount, slug]);

  useEffect(() => {
    void ensureMemoriesGuestSession(slug);

    const localCompleted = getCompletedChallenges(slug);
    setCompletedIds(localCompleted);

    if (competitionEnabled) {
      const pId = getOrCreateParticipantId(slug);
      setParticipantId(pId);
      setOptInStatus(getCompetitionOptInStatus(slug));
      setParticipantNameState(getParticipantName(slug) || "");

      if (pId) {
        memoriesFetch(
          slug,
          `/api/memories/progress?slug=${encodeURIComponent(slug)}&participantId=${encodeURIComponent(pId)}`
        )
          .then((res) => res.json())
          .then((data) => {
            if (data.success && Array.isArray(data.completedChallengeIds)) {
              const serverCompleted = replaceCompletedChallenges(
                slug,
                data.completedChallengeIds,
                challengeIds
              );
              setCompletedIds(serverCompleted);
            }
          })
          .catch((err) => {
            console.warn("Failed to reconcile progress with server:", err);
          });
      }
    }

    void refreshPendingQueueCount();
    void syncOfflineQueue();

    const handleOnline = () => {
      void syncOfflineQueue();
    };
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
    // challengeIds derived consistently from slug/profile
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [competitionEnabled, refreshPendingQueueCount, slug, syncOfflineQueue]);

  const handleSelectChallenge = (challenge: MemoriesChallengeDefinition) => {
    setSelectedChallenge(challenge);
    setIsModalOpen(true);
  };

  const handleOpenFreeMoment = () => {
    setSelectedChallenge(null);
    setIsModalOpen(true);
  };

  const handleConfirmedSuccess = (challengeId?: string) => {
    if (challengeId) {
      const updated = markChallengeCompleted(slug, challengeId);
      setCompletedIds(updated);

      if (updated.length >= profile.challenges.length) {
        setTimeout(() => {
          setIsCompletionModalOpen(true);
        }, 600);
      }
    }
    setGalleryRefreshTrigger((prev) => prev + 1);
  };

  const handleQueuedOffline = () => {
    void refreshPendingQueueCount();
  };

  const showOptInScreen =
    competitionEnabled && (optInStatus === "undecided" || isEditingOptIn);

  const cssVars = {
    "--pm-surface": profile.theme.surfaceBg,
    "--pm-card": profile.theme.cardBg,
    "--pm-card-completed": profile.theme.cardCompletedBg,
    "--pm-muted-surface": profile.theme.mutedSurfaceBg,
    "--pm-footer-bg": profile.theme.footerBg,
    "--pm-accent": profile.theme.accentBg,
    "--pm-accent-hover": profile.theme.accentHoverBg,
    "--pm-accent-soft": profile.theme.accentSoftBg,
    "--pm-cta-text": profile.theme.ctaText,
    "--pm-ink": profile.theme.inkText,
    "--pm-muted": profile.theme.mutedText,
    "--pm-border": profile.theme.borderColor,
    "--pm-accent-border": profile.theme.accentBorderColor,
    "--pm-highlight": profile.theme.highlightColor,
  } as React.CSSProperties;

  return (
    <div
      className={`plus-memories-root ${profile.theme.containerClass} min-h-screen pb-16`}
      style={cssVars}
    >
      <PlusMemoriesToast profile={profile} refreshTrigger={galleryRefreshTrigger} />

      <PlusMemoriesIntro profile={profile} tableId={tableId} />

      {!config.uploadsEnabled ? (
        <div className="max-w-xl mx-auto mb-6 px-4">
          <div
            className="rounded-xl px-4 py-3 text-center text-xs border"
            style={{
              backgroundColor: profile.theme.mutedSurfaceBg,
              borderColor: profile.theme.borderColor,
              color: profile.theme.mutedText,
            }}
          >
            O envio de novos registos encontra-se temporariamente pausado pela organização.
          </div>
        </div>
      ) : windowState === "before" ? (
        <div className="max-w-xl mx-auto mb-6 px-4">
          <div
            className="rounded-xl px-4 py-3 text-center text-xs border"
            style={{
              backgroundColor: profile.theme.mutedSurfaceBg,
              borderColor: profile.theme.borderColor,
              color: profile.theme.mutedText,
            }}
          >
            A recepção oficial de fotografias e vídeos abre no dia{" "}
            <strong style={{ color: profile.theme.inkText }}>5 de Dezembro de 2026</strong>{" "}
            e permanece aberta por 7 dias após a celebração.
          </div>
        </div>
      ) : null}

      {pendingOfflineCount > 0 && (
        <div className="max-w-xl mx-auto mb-6 px-4">
          <div
            className="rounded-xl px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs border shadow-xs"
            style={{
              backgroundColor: profile.theme.cardBg,
              borderColor: profile.theme.accentBorderColor,
              color: profile.theme.inkText,
            }}
          >
            <div className="flex items-center gap-2 text-center sm:text-left">
              <WifiOff
                className="w-4 h-4 shrink-0"
                style={{ color: profile.theme.accentText }}
                aria-hidden
              />
              <span>
                Tem <strong>{pendingOfflineCount}</strong>{" "}
                {pendingOfflineCount === 1
                  ? "registo guardado localmente a aguardar ligação."
                  : "registos guardados localmente a aguardar ligação."}
              </span>
            </div>
            <button
              type="button"
              disabled={syncingOffline}
              onClick={() => void syncOfflineQueue()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm font-display text-[10px] tracking-wider uppercase plus-memories-btn-outline shrink-0 disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3 h-3 ${syncingOffline ? "animate-spin" : ""}`}
                aria-hidden
              />
              <span>{syncingOffline ? "A enviar..." : "Tentar reenviar"}</span>
            </button>
          </div>
        </div>
      )}

      {showOptInScreen ? (
        <PlusMemoriesCompetitionOptIn
          profile={profile}
          onOptInSuccess={(name) => {
            setOptInStatus("opted_in");
            setParticipantNameState(name);
            setIsEditingOptIn(false);
          }}
          onOptOut={() => {
            setOptInStatus("opted_out");
            setIsEditingOptIn(false);
          }}
        />
      ) : (
        <>
          {competitionEnabled && optInStatus === "opted_in" && participantName && (
            <div className="max-w-md mx-auto my-3 px-4">
              <div
                className="border rounded-lg px-4 py-2 flex items-center justify-between shadow-xs text-xs"
                style={{
                  backgroundColor: profile.theme.cardBg,
                  borderColor: profile.theme.borderColor,
                }}
              >
                <div className="flex items-center gap-2">
                  <Compass
                    className="w-4 h-4"
                    style={{ color: profile.theme.accentText }}
                    aria-hidden
                  />
                  <span>
                    A participar como:{" "}
                    <strong
                      className="font-semibold"
                      style={{ color: profile.theme.accentText }}
                    >
                      {participantName}
                    </strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditingOptIn(true)}
                  className="text-[10px] hover:underline flex items-center gap-1 font-display tracking-wider uppercase"
                  style={{ color: profile.theme.accentText }}
                >
                  <Edit3 className="w-3 h-3" aria-hidden />
                  <span>Editar</span>
                </button>
              </div>
            </div>
          )}

          <PlusMemoriesChallengeGrid
            profile={profile}
            completedIds={completedIds}
            onSelectChallenge={handleSelectChallenge}
          />

          <PlusMemoriesProgress
            profile={profile}
            completedCount={completedIds.length}
            totalCount={profile.challenges.length}
            onOpenFreeMoment={handleOpenFreeMoment}
          />

          <PlusMemoriesLiveGallery
            profile={profile}
            publicGalleryEnabled={config.publicGalleryEnabled}
            refreshTrigger={galleryRefreshTrigger}
          />
        </>
      )}

      <PlusMemoriesCaptureModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        challenge={selectedChallenge}
        config={config}
        profile={profile}
        tableId={tableId}
        participantId={
          competitionEnabled && optInStatus === "opted_in" ? participantId : undefined
        }
        onConfirmedSuccess={handleConfirmedSuccess}
        onQueuedOffline={handleQueuedOffline}
      />

      <PlusMemoriesCompletionModal
        profile={profile}
        isOpen={isCompletionModalOpen}
        onClose={() => setIsCompletionModalOpen(false)}
      />

      <PlusMemoriesFooter profile={profile} />
    </div>
  );
}
