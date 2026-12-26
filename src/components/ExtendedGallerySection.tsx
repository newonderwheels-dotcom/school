"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "lucide-react";
import type { PhotoItem } from "@/types/photo";
import { PHOTO_CATEGORIES } from "@/types/photo";

gsap.registerPlugin(ScrollTrigger);

interface ExtendedGallerySectionProps {
  photos: PhotoItem[];
  activeCategory: string;
  onCategoryChange: (cat: string) => void;
  onSelectPhoto: (photo: PhotoItem) => void;
}

interface TiltMonolithProps {
  photo: PhotoItem;
  index: number;
  onSelect: (photo: PhotoItem) => void;
}

function TiltMonolithCard({ photo, index, onSelect }: TiltMonolithProps) {
  const cardRef = useRef<HTMLButtonElement>(null);

  const handleMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.transform = `perspective(1000px) rotateY(${px * 9}deg) rotateX(${-py * 8}deg) translateZ(10px)`;
  };

  const handleLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.transform =
      "perspective(1000px) rotateY(0deg) rotateX(0deg) translateZ(0px)";
  };

  const isPortrait = photo.aspect_ratio < 0.9;
  const isWide = photo.aspect_ratio > 1.95;

  return (
    <div className={`gallery-monolith-item h-full ${isWide ? "md:col-span-2" : ""}`}>
      <button
        ref={cardRef}
        type="button"
        onClick={() => onSelect(photo)}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        className="group relative flex flex-col h-full w-full text-left bg-[#161411] border border-[#f2eee7]/12 overflow-hidden transition-[border-color,box-shadow] duration-300 ease-out hover:border-[#ffbe2e]/55 hover:shadow-[0_24px_60px_rgba(0,0,0,0.65)] cursor-pointer"
        style={{ transformStyle: "preserve-3d", willChange: "transform" }}
      >
        <div
          className={`relative w-full overflow-hidden bg-[#0e0d0b] ${
            isPortrait
              ? "aspect-[3/4]"
              : isWide
              ? "aspect-[21/9]"
              : "aspect-[4/3]"
          }`}
        >
          <img
            src={photo.image_url}
            alt={photo.title}
            loading="lazy"
            className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.045]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0d0c09]/92 via-[#0d0c09]/18 to-[#0d0c09]/38" />

          {/* Top index + category label matching 3D hall monoliths */}
          <div className="absolute inset-x-0 top-0 flex items-center justify-between px-4 py-3.5 text-[10px] tracking-[0.2em] uppercase text-[#f2eee7]/82">
            <span>
              {String(index + 1).padStart(2, "0")} &nbsp;/&nbsp; {photo.category}
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#ffbe2e] shadow-[0_0_10px_#ffbe2e]" />
          </div>

          {/* Bottom title & hover cue */}
          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex items-end justify-between gap-3">
            <div>
              <p className="text-[10px] tracking-[0.2em] uppercase text-[#d07863]">
                {photo.subtitle}
              </p>
              <h3 className="mt-1 font-editorial text-[22px] sm:text-[26px] leading-[1.08] text-[#f2eee7]">
                {photo.title}
              </h3>
            </div>
            <span className="shrink-0 flex h-8 w-8 items-center justify-center rounded-full border border-[#f2eee7]/30 text-[#f2eee7] transition-all duration-300 group-hover:border-[#ffbe2e] group-hover:bg-[#ffbe2e] group-hover:text-[#121113]">
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>

        {/* Signature warm-amber bottom pedestal light rail */}
        <div className="monolith-amber-trim opacity-80 group-hover:opacity-100 transition-opacity" />

        {/* Subtle architectural reflective base caption */}
        <div className="mt-auto flex items-center justify-between px-4 py-3 text-[11px] text-[#8f897f] bg-[#13110f]">
          <span className="line-clamp-1 pr-4">{photo.description}</span>
          <span className="shrink-0 text-[10px] tracking-[0.16em] uppercase text-[#b8b0a3]">
            {photo.year || "2026"}
          </span>
        </div>
      </button>
    </div>
  );
}

/**
 * Extended dark-hall gallery placed seamlessly BELOW the original 3D corridor.
 * Preserves the exact visual identity, amber pedestal trims, and 3D monolith feel
 * so additional admin-uploaded photos appear naturally as one continuous experience.
 */
export function ExtendedGallerySection({
  photos,
  activeCategory,
  onCategoryChange,
  onSelectPhoto,
}: ExtendedGallerySectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [visibleCount, setVisibleCount] = useState(18);

  const filtered =
    activeCategory === "All"
      ? photos
      : photos.filter(
          (p) => p.category.toLowerCase() === activeCategory.toLowerCase()
        );

  const displayed = filtered.slice(0, visibleCount);

  useEffect(() => {
    setVisibleCount(18);
  }, [activeCategory]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>(".gallery-monolith-item");
      gsap.fromTo(
        cards,
        { opacity: 0, y: 42, scale: 0.98 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.72,
          ease: "power3.out",
          stagger: { amount: 0.35, from: "start" },
          scrollTrigger: {
            trigger: el,
            start: "top 82%",
            once: true,
          },
        }
      );
    }, el);
    return () => ctx.revert();
  }, [activeCategory, displayed.length]);

  return (
    <section
      id="extended-gallery"
      ref={sectionRef}
      className="relative z-10 bg-gradient-to-b from-[#0d0b08] via-[#121113] to-[#0f0e0d] border-t border-[#ffbe2e]/15"
    >
      {/* Subtle architectural vertical ceiling-light echoes */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#ffbe2e]/55 to-transparent" />
      <div className="pointer-events-none hall-grain absolute inset-0 opacity-55" />

      <div className="relative mx-auto max-w-[1440px] px-5 pt-24 pb-28 sm:px-10 lg:px-16">
        {/* Section Header in exact reference editorial style */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8 mb-14 pb-10 border-b border-[#f2eee7]/10">
          <div className="max-w-2xl">
            <p className="text-[11px] font-medium tracking-[0.22em] uppercase text-[#be6854] mb-4">
              Extended Exhibition Archive &nbsp;/&nbsp; {filtered.length}{" "}
              Photographs
            </p>
            <h2 className="font-editorial text-[38px] sm:text-[54px] lg:text-[62px] leading-[1.02] text-[#f2eee7]">
              Moments Beyond
              <br />
              The Main Corridor.
            </h2>
          </div>

          <p className="max-w-sm text-[13px] sm:text-[14px] leading-relaxed text-[#9b958b]">
            From the treasured 1990 archival courtyard frames of Sapatgram
            College to cultural Bihu rhythms, awards, and reunion fellowship —
            every additional photograph uploaded in the admin panel appears here
            automatically.
          </p>
        </div>

        {/* Category Filter Pills styled identically to reference header pills */}
        <div
          className="mb-12 flex flex-wrap items-center gap-2.5"
          role="tablist"
          aria-label="Filter photographs by category"
        >
          {PHOTO_CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            const count =
              cat === "All"
                ? photos.length
                : photos.filter(
                    (p) => p.category.toLowerCase() === cat.toLowerCase()
                  ).length;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onCategoryChange(cat)}
                className={`rounded-full px-4 py-1.5 text-[11px] tracking-[0.16em] uppercase transition-all cursor-pointer border ${
                  active
                    ? "border-[#f2eee7] bg-[#f2eee7] text-[#121113] font-medium"
                    : "border-[#f2eee7]/25 bg-transparent text-[#b8b1a6] hover:border-[#f2eee7]/65 hover:text-[#f2eee7]"
                }`}
              >
                {cat}{" "}
                <span
                  className={
                    active ? "text-[#121113]/65" : "text-[#be6854]"
                  }
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Monolith Card Grid */}
        {displayed.length === 0 ? (
          <div className="border border-[#f2eee7]/12 bg-[#171512] py-20 text-center">
            <p className="font-editorial text-3xl text-[#f2eee7]">
              No photographs in this collection yet.
            </p>
            <p className="mt-2 text-sm text-[#989288]">
              Select another filter or upload new photographs via the Admin
              Panel.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-7 lg:gap-8">
            {displayed.map((photo, idx) => (
              <TiltMonolithCard
                key={photo.id}
                photo={photo}
                index={idx}
                onSelect={onSelectPhoto}
              />
            ))}
          </div>
        )}

        {/* Load more button matching reference outlined pill */}
        {filtered.length > visibleCount && (
          <div className="mt-16 flex justify-center">
            <button
              type="button"
              onClick={() => setVisibleCount((c) => c + 12)}
              className="pill-btn px-8 py-3 text-[11px]"
            >
              Load More Photographs ({filtered.length - visibleCount} Remaining)
            </button>
          </div>
        )}
      </div>

      {/* Minimal Architectural Footer */}
      <footer className="border-t border-[#f2eee7]/12 bg-[#0c0b0a] px-5 py-12 sm:px-10 lg:px-16">
        <div className="mx-auto flex max-w-[1440px] flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div>
            <p className="font-wordmark text-[17px] text-[#f2eee7]">
              HSLC 1990
            </p>
            <p className="mt-2 text-[11px] tracking-[0.18em] uppercase text-[#8a847b]">
              Sapatgram College · HSLC Alumni Association 1990 Batch
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px] tracking-[0.16em] uppercase">
            <a
              href="#top-corridor"
              className="text-[#b8b1a6] hover:text-[#f2eee7] transition-colors"
            >
              Return to 3D Corridor
            </a>
            <span className="text-[#3e3932]">|</span>
            <a
              href="/admin"
              className="pill-btn border-[#be6854]/60 text-[#f2eee7] hover:bg-[#be6854] hover:border-[#be6854]"
            >
              Admin Panel
            </a>
          </div>
        </div>
      </footer>
    </section>
  );
}
