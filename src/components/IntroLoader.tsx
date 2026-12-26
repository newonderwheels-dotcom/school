"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

interface IntroLoaderProps {
  ready: boolean;
  onComplete: () => void;
}

const PREVIEW_NAV = [
  "HOME",
  "GALLERY",
  "HERITAGE",
  "CULTURAL",
  "AWARDS",
  "REUNION",
  "ADMIN",
];

/**
 * Matches the opening dark editorial loader screen from the reference video (00:02):
 * Wide uppercase wordmark, subtitle, numbered menu list with outlined pill on `1 HOME`,
 * and terracotta loading percentage bottom-left.
 */
export function IntroLoader({ ready, onComplete }: IntroLoaderProps) {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const start = performance.now();
    const minDurationMs = 950;
    const hardCapMs = 2400;
    let rafId = 0;
    let dismissed = false;

    const tick = () => {
      if (dismissed) return;
      const elapsed = performance.now() - start;
      const timePct = Math.min(100, (elapsed / minDurationMs) * 100);
      const nextPct =
        ready || elapsed >= hardCapMs
          ? Math.round(timePct)
          : Math.min(92, Math.round(timePct));

      setProgress(nextPct);

      if (nextPct >= 100 && (ready || elapsed >= hardCapMs)) {
        dismissed = true;
        window.setTimeout(() => {
          setVisible(false);
          onComplete();
        }, 180);
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      dismissed = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [ready, onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="intro-loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[80] flex flex-col justify-between bg-[#131214] px-6 py-8 sm:px-14 sm:py-12"
        >
          <div>
            <h1 className="font-wordmark text-[26px] sm:text-[36px] text-[#f2eee7] mb-3">
              HSLC 1990
            </h1>
            <p className="text-[11px] sm:text-[12px] tracking-[0.2em] uppercase text-[#a39d94] leading-relaxed mb-8">
              HSLC Alumni Association
              <br />
              Batch 1990 &nbsp;|&nbsp; Sapatgram College
            </p>

            <ul className="space-y-1.5 text-[13px] sm:text-[14px] tracking-[0.16em] uppercase">
              {PREVIEW_NAV.map((item, i) => (
                <li
                  key={item}
                  className={
                    i === 0
                      ? "inline-flex items-center gap-2.5 rounded-full border border-[#f2eee7]/55 px-3.5 py-1 text-[#f2eee7]"
                      : "flex items-center gap-2.5 px-3.5 py-0.5 text-[#a6a096]"
                  }
                >
                  <span className="text-[10px] text-[#be6854] font-medium">
                    {i + 1}
                  </span>
                  <span className="font-editorial text-[15px]">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <div className="text-[11px] sm:text-[12px] tracking-[0.2em] uppercase">
              <span className="text-[#be6854] font-semibold tabular-nums">
                {progress}%
              </span>
              <span className="text-[#a39d94]">
                {" "}
                / {progress >= 100 ? "READY TO USE" : "PREPARING GALLERY"}
              </span>
            </div>
            <div className="h-[1px] w-full max-w-xs bg-[#f2eee7]/12 overflow-hidden">
              <div
                className="h-full bg-[#be6854] transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
