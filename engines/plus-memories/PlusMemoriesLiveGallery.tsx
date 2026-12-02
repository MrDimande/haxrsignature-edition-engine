"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Play, X, Camera, User, Download, Share2, Loader2 } from "lucide-react";
import type { PublicMemoryItem } from "@lib/memories/gallery";
import type { MemoriesEventProfile } from "@lib/memories/events/types";
import { memoriesFetch } from "@lib/memories/client-session";

interface PlusMemoriesLiveGalleryProps {
  profile: MemoriesEventProfile;
  publicGalleryEnabled: boolean;
  refreshTrigger?: number;
}

const PAGE_SIZE = 24;

export function PlusMemoriesLiveGallery({
  profile,
  publicGalleryEnabled,
  refreshTrigger = 0,
}: PlusMemoriesLiveGalleryProps) {
  const { copy, theme, challenges, tableLabels } = profile;
  const slug = profile.slug;

  const [memories, setMemories] = useState<PublicMemoryItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [selectedChallengeFilter, setSelectedChallengeFilter] = useState<string | null>(null);
  const [activeLightboxItem, setActiveLightboxItem] = useState<PublicMemoryItem | null>(null);
  const [downloading, setDownloading] = useState(false);

  const loadPage = useCallback(
    async (offset: number, append: boolean) => {
      if (!publicGalleryEnabled) {
        setLoading(false);
        setMemories([]);
        setHasMore(false);
        setTotalCount(0);
        return;
      }

      try {
        if (append) setLoadingMore(true);
        else setLoading(true);

        const res = await memoriesFetch(
          slug,
          `/api/memories?slug=${encodeURIComponent(slug)}&limit=${PAGE_SIZE}&offset=${offset}`
        );
        const data = await res.json();
        if (data.success && Array.isArray(data.memories)) {
          setMemories((prev) => {
            if (!append) return data.memories;
            const seen = new Set(prev.map((m) => m.id));
            const next = [...prev];
            for (const item of data.memories as PublicMemoryItem[]) {
              if (!seen.has(item.id)) next.push(item);
            }
            return next;
          });
          setHasMore(Boolean(data.hasMore));
          setTotalCount(
            typeof data.totalCount === "number" ? data.totalCount : data.memories.length
          );
        }
      } catch (e) {
        console.error("Error fetching live memories:", e);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [publicGalleryEnabled, slug]
  );

  useEffect(() => {
    void loadPage(0, false);
  }, [loadPage, refreshTrigger]);

  useEffect(() => {
    if (!activeLightboxItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveLightboxItem(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeLightboxItem]);

  const handleDownload = async (item: PublicMemoryItem) => {
    try {
      setDownloading(true);
      const response = await fetch(item.signedUrl);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);

      const ext = item.kind === "video" ? "mp4" : "jpg";
      const tableStr = item.tableId ? `mesa-${item.tableId}` : "evento";
      const filename = `${copy.liveGallery.downloadPrefix}-${tableStr}.${ext}`;

      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error("Download error:", error);
      window.open(item.signedUrl, "_blank", "noopener,noreferrer");
    } finally {
      setDownloading(false);
    }
  };

  const handleShare = async (item: PublicMemoryItem) => {
    const title = copy.liveGallery.shareTitle;
    const text = item.caption
      ? `"${item.caption}" — ${copy.liveGallery.shareTitle}`
      : copy.liveGallery.shareFallbackText;
    const url = item.signedUrl;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch {
        // Cancelado pelo utilizador
      }
    }

    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(`${text}\n${url}`)}`;
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  };

  const filteredMemories = selectedChallengeFilter
    ? memories.filter((m) => m.challengeId === selectedChallengeFilter)
    : memories;

  if (!publicGalleryEnabled) {
    return (
      <section className="px-4 sm:px-6 max-w-5xl mx-auto my-12">
        <div
          className="py-10 px-6 text-center rounded-xl"
          style={{
            backgroundColor: theme.cardBg,
            border: `1px solid ${theme.borderColor}`,
          }}
        >
          <p className="font-body text-sm" style={{ color: theme.mutedText }}>
            {copy.liveGallery.hiddenGalleryMessage}
          </p>
        </div>
      </section>
    );
  }

  const displayCount = Math.max(totalCount, memories.length);

  return (
    <section className="px-4 sm:px-6 max-w-5xl mx-auto my-12">
      {/* Header da Galeria */}
      <div
        className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6 pb-4 border-b text-center sm:text-left"
        style={{ borderColor: theme.borderColor }}
      >
        <div>
          <span
            className="font-display text-[10px] tracking-[0.28em] uppercase font-medium"
            style={{ color: theme.accentText }}
          >
            {copy.liveGallery.eyebrow}
          </span>
          <h2
            className="font-display text-2xl sm:text-3xl font-light"
            style={{ color: theme.inkText }}
          >
            {copy.liveGallery.title}
          </h2>
        </div>

        <div
          className="flex items-center gap-2 px-4 py-2 rounded-full shadow-xs"
          style={{
            backgroundColor: theme.cardBg,
            border: `1px solid ${theme.borderColor}`,
          }}
        >
          <Camera className="w-4 h-4" style={{ color: theme.accentText }} aria-hidden />
          <span
            className="font-display text-xs font-medium"
            style={{ color: theme.inkText }}
          >
            {displayCount}{" "}
            {displayCount === 1
              ? copy.liveGallery.countSingular
              : copy.liveGallery.countPlural}
          </span>
        </div>
      </div>

      {/* Filtros por Desafio */}
      {memories.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedChallengeFilter(null)}
            className="px-3.5 py-1.5 rounded-full text-xs font-display tracking-wider uppercase shrink-0 transition-all"
            style={
              selectedChallengeFilter === null
                ? {
                    backgroundColor: theme.accentBg,
                    color: theme.ctaText,
                  }
                : {
                    backgroundColor: theme.cardBg,
                    color: theme.mutedText,
                    border: `1px solid ${theme.borderColor}`,
                  }
            }
          >
            Todas ({memories.length})
          </button>

          {challenges.map((ch) => {
            const count = memories.filter((m) => m.challengeId === ch.id).length;
            if (count === 0) return null;

            const isActive = selectedChallengeFilter === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setSelectedChallengeFilter(ch.id)}
                className="px-3.5 py-1.5 rounded-full text-xs font-display tracking-wider uppercase shrink-0 transition-all flex items-center gap-1.5"
                style={
                  isActive
                    ? {
                        backgroundColor: theme.accentBg,
                        color: theme.ctaText,
                      }
                    : {
                        backgroundColor: theme.cardBg,
                        color: theme.mutedText,
                        border: `1px solid ${theme.borderColor}`,
                      }
                }
              >
                <span>#{ch.number}</span>
                <span className="opacity-70">({count})</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Conteúdo da Galeria */}
      {loading ? (
        <div className="columns-2 sm:columns-3 md:columns-4 gap-3.5 space-y-3.5">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div
              key={i}
              className={`w-full rounded-xl animate-pulse border ${
                i % 3 === 0 ? "aspect-[3/4]" : i % 2 === 0 ? "aspect-[4/3]" : "aspect-square"
              }`}
              style={{
                backgroundColor: theme.accentSoftBg,
                borderColor: theme.borderColor,
              }}
            />
          ))}
        </div>
      ) : filteredMemories.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="py-14 px-6 text-center rounded-xl"
          style={{
            backgroundColor: theme.cardBg,
            border: `1px solid ${theme.borderColor}`,
          }}
        >
          <div
            className="w-11 h-11 rounded-full flex items-center justify-center mx-auto mb-3"
            style={{ backgroundColor: theme.accentSoftBg }}
          >
            <Camera
              className="w-5 h-5 opacity-75"
              style={{ color: theme.accentText }}
              aria-hidden
            />
          </div>
          <p
            className="font-display text-base font-medium mb-1 tracking-wide"
            style={{ color: theme.inkText }}
          >
            {copy.liveGallery.emptyTitle}
          </p>
          <p className="font-body text-xs max-w-sm mx-auto" style={{ color: theme.mutedText }}>
            {copy.liveGallery.emptySubtitle}
          </p>
        </motion.div>
      ) : (
        <>
          <div className="columns-2 sm:columns-3 md:columns-4 gap-3.5 space-y-3.5">
            {filteredMemories.map((item, idx) => {
              const challenge = challenges.find((c) => c.id === item.challengeId);
              const tableLbl = item.tableId
                ? tableLabels[item.tableId] ?? `Mesa ${item.tableId}`
                : null;

              const aspectClass =
                idx % 5 === 0 || idx % 5 === 3
                  ? "aspect-[3/4]"
                  : idx % 5 === 1
                    ? "aspect-[4/3]"
                    : "aspect-square";

              return (
                <motion.button
                  key={item.id}
                  type="button"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.35,
                    delay: Math.min(idx * 0.02, 0.2),
                    ease: "easeOut",
                  }}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveLightboxItem(item)}
                  aria-label={
                    item.caption ||
                    (challenge ? `Ver momento ${challenge.title}` : "Ver memória do álbum")
                  }
                  className={`block text-left break-inside-avoid group relative w-full ${aspectClass} rounded-xl overflow-hidden cursor-pointer border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2`}
                  style={{
                    backgroundColor: "rgba(15, 13, 13, 0.06)",
                    borderColor: theme.borderColor,
                  }}
                >
                  {item.kind === "image" ? (
                    <img
                      src={item.signedUrl}
                      alt={item.caption || "Memória da Celebração"}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-103"
                      loading="lazy"
                    />
                  ) : (
                    <div className="relative w-full h-full bg-black flex items-center justify-center">
                      <video
                        src={item.signedUrl}
                        preload="metadata"
                        className="w-full h-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-103"
                        muted
                        playsInline
                      />
                      <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                        <div
                          className="w-10 h-10 rounded-full bg-white/95 flex items-center justify-center shadow-md"
                          style={{ color: theme.accentText }}
                        >
                          <Play className="w-4 h-4 ml-0.5 fill-current" aria-hidden />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent opacity-85 group-hover:opacity-95 transition-opacity duration-200 p-3 flex flex-col justify-between">
                    <div className="flex justify-end">
                      {tableLbl && (
                        <span className="text-[9px] font-display font-medium tracking-wider text-white bg-black/65 px-2 py-0.5 rounded-md backdrop-blur-xs">
                          {tableLbl}
                        </span>
                      )}
                    </div>

                    <div className="space-y-0.5">
                      {challenge && (
                        <p
                          className="text-[9px] font-display uppercase tracking-widest font-medium truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
                          style={{ color: "#F2E5C6" }}
                        >
                          #{challenge.number} {challenge.title}
                        </p>
                      )}
                      {item.guestName && (
                        <p className="text-[10px] font-body text-white/95 truncate flex items-center gap-1 font-light drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                          <User className="w-2.5 h-2.5 shrink-0 opacity-85" aria-hidden />
                          {item.guestName}
                        </p>
                      )}
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>

          {hasMore && (
            <div className="mt-8 text-center">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => void loadPage(memories.length, true)}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-sm font-display text-[11px] tracking-[0.22em] uppercase plus-memories-btn-outline disabled:opacity-50"
              >
                {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden />}
                <span>{copy.liveGallery.loadMoreLabel}</span>
              </button>
            </div>
          )}
        </>
      )}

      {/* Lightbox Editorial */}
      <AnimatePresence>
        {activeLightboxItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#0A100D]/95 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="relative max-w-4xl w-full max-h-[92vh] flex flex-col items-center justify-center"
            >
              <button
                type="button"
                onClick={() => setActiveLightboxItem(null)}
                className="absolute -top-11 right-0 p-2 text-white/85 hover:text-white bg-white/10 rounded-full transition-colors"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="w-full rounded-2xl overflow-hidden bg-black flex items-center justify-center max-h-[72vh] border border-white/15">
                {activeLightboxItem.kind === "image" ? (
                  <img
                    src={activeLightboxItem.signedUrl}
                    alt={activeLightboxItem.caption || "Fotografia da Celebração"}
                    className="max-h-[72vh] w-auto max-w-full object-contain select-none"
                  />
                ) : (
                  <video
                    src={activeLightboxItem.signedUrl}
                    controls
                    autoPlay
                    playsInline
                    preload="auto"
                    className="max-h-[72vh] w-full object-contain"
                  />
                )}
              </div>

              <div className="w-full mt-3 p-4 rounded-xl bg-white/10 text-white text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-4 border border-white/15">
                <div className="space-y-1 max-w-lg">
                  {activeLightboxItem.challengeId && (
                    <p
                      className="text-[10px] font-display uppercase tracking-[0.2em] font-medium"
                      style={{ color: "#F2E5C6" }}
                    >
                      Desafio #{activeLightboxItem.challengeId}
                    </p>
                  )}
                  {activeLightboxItem.caption && (
                    <p className="font-display italic text-sm text-white/95 leading-snug">
                      &ldquo;{activeLightboxItem.caption}&rdquo;
                    </p>
                  )}
                  {activeLightboxItem.guestName && (
                    <p className="font-body text-xs text-white/80 flex items-center justify-center sm:justify-start gap-1 font-light">
                      <User className="w-3 h-3" style={{ color: "#F2E5C6" }} aria-hidden />
                      Partilhado por:{" "}
                      <span className="font-medium text-white">
                        {activeLightboxItem.guestName}
                      </span>
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2.5 shrink-0 pt-1 sm:pt-0">
                  {activeLightboxItem.tableId && tableLabels[activeLightboxItem.tableId] && (
                    <span
                      className="text-xs font-display tracking-widest uppercase px-3 py-1.5 rounded-full font-medium shadow-xs"
                      style={{
                        backgroundColor: theme.accentBg,
                        color: theme.ctaText,
                      }}
                    >
                      {tableLabels[activeLightboxItem.tableId]}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleDownload(activeLightboxItem)}
                    disabled={downloading}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white text-xs font-display tracking-wider uppercase transition-all disabled:opacity-50 border border-white/20"
                    title="Guardar"
                  >
                    <Download
                      className="w-3.5 h-3.5"
                      style={{ color: "#F2E5C6" }}
                      aria-hidden
                    />
                    <span>{downloading ? "A guardar..." : "Guardar"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleShare(activeLightboxItem)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-display tracking-wider uppercase transition-all shadow-xs plus-memories-btn-primary"
                    title="Partilhar"
                  >
                    <Share2 className="w-3.5 h-3.5" aria-hidden />
                    <span>Partilhar</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
