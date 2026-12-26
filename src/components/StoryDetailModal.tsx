"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { PhotoItem } from "@/types/photo";

interface StoryDetailModalProps {
  photo: PhotoItem | null;
  allPhotos: PhotoItem[];
  onClose: () => void;
  onSelectPhoto: (photo: PhotoItem) => void;
}

/**
 * Exact editorial detail/case-study view from the reference video (00:20–00:31 & 00:54–01:00):
 * - Top-left `← BACK` pill
 * - Large featured hero photograph
 * - Centered Cormorant Garamond uppercase display serif headline
 * - Metadata row with terracotta pill button
 * - Terracotta uppercase section headings (`THE MOMENT`, `THE HERITAGE`)
 * - Staggered editorial photo collage of related school photographs
 * - Sticky top scroll progress hairline
 * - Full-bleed `NEXT STORY` card at the bottom
 */
export function StoryDetailModal({
  photo,
  allPhotos,
  onClose,
  onSelectPhoto,
}: StoryDetailModalProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [scrollPct, setScrollPct] = useState(0);

  useEffect(() => {
    if (!photo) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
    setScrollPct(0);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [photo, onClose]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    setScrollPct(max > 0 ? Math.min(100, (el.scrollTop / max) * 100) : 0);
  };

  const currentIdx = photo
    ? allPhotos.findIndex((p) => p.id === photo.id)
    : -1;
  const nextPhoto =
    currentIdx >= 0 && allPhotos.length > 1
      ? allPhotos[(currentIdx + 1) % allPhotos.length]
      : null;

  const relatedPhotos = photo
    ? allPhotos
        .filter((p) => p.id !== photo.id && p.category === photo.category)
        .slice(0, 6)
    : [];

  return (
    <AnimatePresence>
      {photo && (
        <motion.div
          key="story-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[70] bg-[#121113]"
        >
          {/* Sticky thin top progress bar matching reference */}
          <div className="fixed inset-x-0 top-0 z-[75] h-[2px] bg-[#f2eee7]/10">
            <div
              className="h-full bg-[#f2eee7] transition-all duration-100"
              style={{ width: `${scrollPct}%` }}
            />
          </div>

          {/* Sticky top-left ← BACK pill */}
          <div className="fixed left-5 top-5 z-[75] sm:left-8 sm:top-6">
            <button
              type="button"
              onClick={onClose}
              className="pill-btn"
              aria-label="Back to gallery"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>
          </div>

          {/* Scrollable Editorial Article */}
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="h-full w-full overflow-y-auto px-5 pt-20 pb-12 sm:px-10"
          >
            <motion.article
              key={photo.id}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto max-w-4xl"
            >
              {/* Framed Hero Photograph */}
              <div className="relative overflow-hidden bg-[#181614] border border-[#f2eee7]/10">
                <img
                  src={photo.image_url}
                  alt={photo.title}
                  className="max-h-[70vh] w-full object-contain mx-auto bg-[#0f0e0d]"
                />
                <div className="monolith-amber-trim" />
              </div>

              {/* Centered Editorial Serif Display Title matching reference */}
              <div className="pt-12 pb-10 text-center">
                <p className="text-[11px] tracking-[0.24em] uppercase text-[#be6854] mb-4">
                  {photo.category} &nbsp;/&nbsp; {photo.year || "2026"}
                </p>
                <h1 className="font-editorial text-[40px] sm:text-[62px] leading-[1.03] text-[#f2eee7]">
                  {photo.title}
                </h1>
              </div>

              {/* Metadata & Action Row matching `Source / BRANDING / LIVE SITE` */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 border-y border-[#f2eee7]/12 py-8 mb-14">
                <div>
                  <p className="font-wordmark text-[13px] tracking-[0.18em] text-[#f2eee7]">
                    HSLC 1990
                  </p>
                  <div className="mt-3 space-y-0.5 text-[11px] tracking-[0.16em] uppercase text-[#a39d94]">
                    <p>{photo.subtitle}</p>
                    <p>Sapatgram College Archive</p>
                    <p>{photo.category} Collection</p>
                  </div>
                </div>

                {nextPhoto && (
                  <button
                    type="button"
                    onClick={() => onSelectPhoto(nextPhoto)}
                    className="pill-btn pill-btn-terracotta self-start sm:self-center px-6 py-2.5"
                  >
                    <span>Next Moment</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Editorial Narrative Block with Terracotta Section Label */}
              <div className="mx-auto max-w-2xl mb-16">
                <p className="text-[11px] font-medium tracking-[0.22em] uppercase text-[#be6854] mb-4">
                  The Moment
                </p>
                <p className="text-[19px] sm:text-[24px] font-light leading-[1.52] text-[#ede8df]">
                  {photo.description}
                </p>
              </div>

              {/* Related Staggered Collage matching reference case-study collage */}
              {relatedPhotos.length > 0 && (
                <div className="mb-20">
                  <p className="text-[11px] font-medium tracking-[0.22em] uppercase text-[#be6854] mb-6">
                    From The Same Collection
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {relatedPhotos.map((rel) => (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => onSelectPhoto(rel)}
                        className="group relative overflow-hidden bg-[#181614] border border-[#f2eee7]/10 text-left cursor-pointer"
                      >
                        <img
                          src={rel.image_url}
                          alt={rel.title}
                          loading="lazy"
                          className="aspect-[4/3] w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="monolith-amber-trim opacity-60 group-hover:opacity-100" />
                        <div className="p-3">
                          <p className="font-editorial text-lg text-[#f2eee7] leading-tight">
                            {rel.title}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Bottom `NEXT CASE` Full-Bleed Card matching reference (00:30 / 00:59) */}
              {nextPhoto && (
                <button
                  type="button"
                  onClick={() => onSelectPhoto(nextPhoto)}
                  className="group relative block w-full overflow-hidden border border-[#f2eee7]/15 bg-[#191714] text-center cursor-pointer"
                >
                  <div className="relative aspect-[16/9] sm:aspect-[21/9] w-full overflow-hidden">
                    <img
                      src={nextPhoto.image_url}
                      alt={nextPhoto.title}
                      className="h-full w-full object-cover opacity-50 transition-all duration-700 group-hover:scale-105 group-hover:opacity-65"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#121113]/92 via-[#121113]/45 to-[#121113]/65" />
                    <div className="absolute inset-0 flex flex-col items-center justify-center px-6">
                      <p className="text-[11px] font-medium tracking-[0.26em] uppercase text-[#be6854] mb-3">
                        Next Story
                      </p>
                      <h2 className="font-editorial text-[34px] sm:text-[56px] leading-none text-[#f2eee7]">
                        {nextPhoto.title}
                      </h2>
                    </div>
                  </div>
                  <div className="monolith-amber-trim" />
                </button>
              )}
            </motion.article>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
