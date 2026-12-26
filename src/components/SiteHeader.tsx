"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X, ArrowLeft, ArrowUpRight } from "lucide-react";

interface SiteHeaderProps {
  menuOpen: boolean;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
  onNavigateSection: (target: string) => void;
  backMode?: boolean;
  onBack?: () => void;
  photoCount?: number;
}

const NAV_ITEMS = [
  { num: "1", label: "HOME", target: "home" },
  { num: "2", label: "GALLERY", target: "gallery" },
  { num: "3", label: "HERITAGE", target: "Heritage" },
  { num: "4", label: "CULTURAL", target: "Cultural" },
  { num: "5", label: "AWARDS", target: "Awards" },
  { num: "6", label: "REUNION", target: "Reunion" },
  { num: "7", label: "FELLOWSHIP", target: "Fellowship" },
];

export function SiteHeader({
  menuOpen,
  onToggleMenu,
  onCloseMenu,
  onNavigateSection,
  backMode = false,
  onBack,
  photoCount = 36,
}: SiteHeaderProps) {
  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 flex items-center justify-between px-5 py-4 sm:px-8 sm:py-5 pointer-events-none">
        {backMode ? (
          <button
            type="button"
            onClick={onBack}
            className="pill-btn pointer-events-auto"
            aria-label="Back to gallery"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigateSection("home")}
            className="pointer-events-auto text-left group focus:outline-none"
            aria-label="Return to top"
          >
            <span className="font-wordmark block text-[15px] sm:text-[18px] text-[#f2eee7] transition-opacity group-hover:opacity-80">
              HSLC 1990
            </span>
          </button>
        )}

        {!backMode && (
          <button
            type="button"
            onClick={onToggleMenu}
            className="pill-btn pointer-events-auto"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
          >
            {menuOpen ? (
              <>
                <X className="h-3.5 w-3.5" />
                <span>Close</span>
              </>
            ) : (
              <>
                <Menu className="h-3.5 w-3.5" />
                <span>Menu</span>
              </>
            )}
          </button>
        )}
      </header>

      <AnimatePresence>
        {menuOpen && !backMode && (
          <motion.div
            key="nav-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-40 flex flex-col justify-between bg-[#131214]/98 px-6 pt-24 pb-10 sm:px-14 sm:pt-28"
          >
            <div>
              <p className="font-wordmark text-[26px] sm:text-[40px] text-[#f2eee7] mb-3">
                SAPATGRAM
              </p>
              <p className="text-[11px] sm:text-[12px] tracking-[0.2em] uppercase text-[#a69f95] leading-relaxed mb-10">
                HSLC Alumni Association
                <br />
                Est. 1990 &nbsp;|&nbsp; Sapatgram College
              </p>

              <nav className="flex flex-col items-start gap-2.5 sm:gap-3" aria-label="Main Navigation">
                {NAV_ITEMS.map((item, idx) => (
                  <motion.button
                    key={item.num}
                    type="button"
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.04 * idx, duration: 0.32 }}
                    onClick={() => {
                      onNavigateSection(item.target);
                      onCloseMenu();
                    }}
                    className={`group flex items-center gap-3 text-left transition-all cursor-pointer ${
                      idx === 0
                        ? "rounded-full border border-[#f2eee7]/55 px-4 py-1.5 text-[#f2eee7]"
                        : "px-4 py-1 text-[#c6c0b6] hover:text-[#f2eee7]"
                    }`}
                  >
                    <span className="text-[10px] font-medium tracking-[0.12em] text-[#be6854]">
                      {item.num}
                    </span>
                    <span className="text-[15px] sm:text-[18px] font-light tracking-[0.18em] uppercase font-editorial">
                      {item.label}
                    </span>
                  </motion.button>
                ))}

                <motion.div
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.32, duration: 0.32 }}
                  className="pt-3"
                >
                  <Link
                    href="/admin"
                    onClick={onCloseMenu}
                    className="inline-flex items-center gap-3 rounded-full border border-[#be6854]/60 bg-[#be6854]/12 px-4 py-1.5 text-[#f2eee7] hover:bg-[#be6854] transition-colors"
                  >
                    <span className="text-[10px] font-medium tracking-[0.12em] text-[#ffbe2e]">
                      8
                    </span>
                    <span className="text-[13px] tracking-[0.18em] uppercase">
                      Admin Panel
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </motion.div>
              </nav>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-t border-[#f2eee7]/12 pt-5">
              <div className="text-[11px] tracking-[0.18em] uppercase">
                <span className="text-[#be6854] font-semibold">100%</span>
                <span className="text-[#989288]">
                  {" "}
                  / {photoCount} Archive Photographs Ready
                </span>
              </div>
              <p className="text-[11px] tracking-[0.15em] uppercase text-[#6f6a63]">
                Sapatgram College · HSLC Reunion 1990 Batch
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
