"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ChevronDown } from "lucide-react";
import type { PhotoItem } from "@/types/photo";
import { GalleryHall3D } from "./GalleryHall3D";
import { SiteHeader } from "./SiteHeader";
import { IntroLoader } from "./IntroLoader";
import { ExtendedGallerySection } from "./ExtendedGallerySection";
import { StoryDetailModal } from "./StoryDetailModal";

gsap.registerPlugin(ScrollTrigger);

interface GalleryExperienceProps {
  initialPhotos: PhotoItem[];
}

export function GalleryExperience({ initialPhotos }: GalleryExperienceProps) {
  const [photos] = useState<PhotoItem[]>(initialPhotos);
  const [sceneReady, setSceneReady] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activePhoto, setActivePhoto] = useState<PhotoItem | null>(null);
  const [hoveredPhoto, setHoveredPhoto] = useState<PhotoItem | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [scrollPct, setScrollPct] = useState(0);

  const corridorRunwayRef = useRef<HTMLDivElement>(null);
  const scrollProgressRef = useRef(0);

  const featuredPhotos = useMemo(() => {
    const featured = photos.filter((p) => p.is_featured && p.is_published);
    return featured.length >= 4 ? featured : photos.slice(0, 12);
  }, [photos]);

  // Safety timeout so loader always dismisses smoothly even on slow GPUs
  useEffect(() => {
    const timer = window.setTimeout(() => setSceneReady(true), 1600);
    return () => window.clearTimeout(timer);
  }, []);

  // Drive 3D corridor camera Z smoothly from native scroll via GSAP ScrollTrigger
  useEffect(() => {
    const runway = corridorRunwayRef.current;
    if (!runway) return;

    const trigger = ScrollTrigger.create({
      trigger: runway,
      start: "top top",
      end: "bottom bottom",
      scrub: 0.4,
      onUpdate: (self) => {
        scrollProgressRef.current = self.progress;
        setScrollPct(self.progress);
      },
    });

    return () => {
      trigger.kill();
    };
  }, [featuredPhotos.length]);

  const handleReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const handleIntroComplete = useCallback(() => {
    setIntroDone(true);
  }, []);

  const handleNavigateSection = useCallback((target: string) => {
    setActivePhoto(null);
    if (target === "home") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const galleryEl = document.getElementById("extended-gallery");
    if (target === "gallery") {
      galleryEl?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    // Category jump
    setActiveCategory(target);
    window.setTimeout(() => {
      galleryEl?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  }, []);

  const handleJumpToExtended = () => {
    document
      .getElementById("extended-gallery")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  // Runway height proportional to featured monoliths for natural cinematic pacing
  const runwayHeightVh = Math.max(360, featuredPhotos.length * 52);

  return (
    <div id="top-corridor" className="relative bg-[#0d0b08] min-h-screen">
      {/* Opening Loader matching exact reference video frame (00:02) */}
      <IntroLoader ready={sceneReady} onComplete={handleIntroComplete} />

      {/* Persistent Minimal Header matching exact reference (`HSLC 1990` + `≡ MENU`) */}
      <SiteHeader
        menuOpen={menuOpen}
        onToggleMenu={() => setMenuOpen((o) => !o)}
        onCloseMenu={() => setMenuOpen(false)}
        onNavigateSection={handleNavigateSection}
        backMode={false}
        photoCount={photos.length}
      />

      {/* SECTION 1: Exact 3D Subterranean Colonnade Gallery Runway */}
      <div
        ref={corridorRunwayRef}
        className="relative w-full"
        style={{ height: `${runwayHeightVh}vh` }}
      >
        <div className="sticky top-0 h-screen w-full overflow-hidden bg-[#0e0c09]">
          <GalleryHall3D
            photos={featuredPhotos}
            scrollProgressRef={scrollProgressRef}
            onSelectPhoto={(p) => setActivePhoto(p)}
            onHoverPhoto={setHoveredPhoto}
            onReady={handleReady}
            activePhotoId={activePhoto?.id || null}
          />

          {/* Subtle top/bottom vignette blending cleanly with chrome */}
          <div className="pointer-events-none fixed inset-x-0 top-0 h-24 bg-gradient-to-b from-[#0b0907]/70 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0b0907]/85 via-[#0b0907]/30 to-transparent" />

          {/* Hover caption chip for active 3D monolith */}
          {hoveredPhoto && !activePhoto && introDone && (
            <div className="pointer-events-none absolute bottom-20 left-1/2 -translate-x-1/2 text-center px-4">
              <p className="text-[10px] tracking-[0.24em] uppercase text-[#ffbe2e]">
                {hoveredPhoto.category} &nbsp;·&nbsp; Click To Open Story
              </p>
              <p className="mt-0.5 font-editorial text-[22px] sm:text-[26px] text-[#f2eee7] drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]">
                {hoveredPhoto.title}
              </p>
            </div>
          )}

          {/* Bottom-center cue matching reference `SCROLL TO DISCOVER` */}
          <div
            className="absolute inset-x-0 bottom-7 sm:bottom-8 flex flex-col items-center justify-center gap-2 transition-opacity duration-500"
            style={{ opacity: activePhoto || menuOpen ? 0 : 1 }}
          >
            {scrollPct < 0.88 ? (
              <p className="pointer-events-none text-[11px] sm:text-[12px] font-medium tracking-[0.24em] uppercase text-[#d8d3c9]/90">
                Scroll To Discover
              </p>
            ) : (
              <button
                type="button"
                onClick={handleJumpToExtended}
                className="pill-btn gap-2 px-5 py-2 border-[#ffbe2e]/65 text-[#f2eee7]"
              >
                <span>Explore Full Archive</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#ffbe2e]" />
              </button>
            )}

            {/* Ultra-minimal corridor progress hairline */}
            <div className="h-[1px] w-28 sm:w-36 bg-[#f2eee7]/20 overflow-hidden">
              <div
                className="h-full bg-[#ffbe2e] transition-all duration-150"
                style={{ width: `${Math.max(4, Math.round(scrollPct * 100))}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: Seamless Extended Photo Archive BELOW the 3D Corridor */}
      <ExtendedGallerySection
        photos={photos}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        onSelectPhoto={(p) => setActivePhoto(p)}
      />

      {/* Editorial Story Detail Modal matching reference case-study pages */}
      <StoryDetailModal
        photo={activePhoto}
        allPhotos={photos}
        onClose={() => setActivePhoto(null)}
        onSelectPhoto={(p) => setActivePhoto(p)}
      />
    </div>
  );
}
