"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, ArrowUp, Move } from "lucide-react";
import { CASE_FINISHES, type CaseFinishId } from "@/lib/horologyData";
import { scrollStore } from "@/lib/scrollState";

gsap.registerPlugin(ScrollTrigger);

interface AtelierFooterProps {
  selectedFinishId: CaseFinishId;
  manualDisintegration: number;
  onChangeDisintegration: (val: number) => void;
  onOpenAllocation: () => void;
}

export function AtelierFooter({
  selectedFinishId,
  manualDisintegration,
  onChangeDisintegration,
  onOpenAllocation,
}: AtelierFooterProps) {
  const footerRef = useRef<HTMLElement | null>(null);
  const watermarkRef = useRef<HTMLDivElement | null>(null);
  const assemblyPctRef = useRef<HTMLSpanElement | null>(null);
  const assemblyStatusRef = useRef<HTMLSpanElement | null>(null);
  const assemblyDotRef = useRef<HTMLSpanElement | null>(null);

  const activeFinish =
    CASE_FINISHES.find((f) => f.id === selectedFinishId) ?? CASE_FINISHES[0];

  useEffect(() => {
    let rafId = 0;
    const syncReadout = () => {
      const raw = getComputedStyle(document.documentElement)
        .getPropertyValue("--calibre-assembly-pct")
        .trim();
      const pct = Math.max(0, Math.min(100, Number(raw) || 0));

      if (assemblyPctRef.current) {
        assemblyPctRef.current.textContent = `${String(pct).padStart(3, "0")}%`;
      }
      if (assemblyStatusRef.current) {
        assemblyStatusRef.current.textContent =
          pct >= 96
            ? "REINTEGRATED · SEALED"
            : pct > 45
              ? "CONVERGING · 6 PLANES"
              : "SWARMING · 24 PARTS";
      }
      if (assemblyDotRef.current) {
        assemblyDotRef.current.style.backgroundColor =
          pct >= 96 ? "#3DF5D4" : "#C8A86B";
      }
      rafId = window.requestAnimationFrame(syncReadout);
    };

    rafId = window.requestAnimationFrame(syncReadout);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    const footer = footerRef.current;
    const watermark = watermarkRef.current;
    if (!footer || !watermark) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        watermark,
        { yPercent: 22, opacity: 0.35 },
        {
          yPercent: 0,
          opacity: 1,
          ease: "none",
          scrollTrigger: {
            trigger: footer,
            start: "top 95%",
            end: "bottom bottom",
            scrub: 0.7,
          },
        }
      );
    }, footer);

    return () => ctx.revert();
  }, []);

  const disintPct = Math.round(manualDisintegration * 100);

  return (
    <footer ref={footerRef} className="relative z-20 w-full bg-transparent">
      {/* ================================================================= */}
      {/* MIRRORED REINTEGRATION FINALE STAGE                               */}
      {/* Watch swarms back on LEFT (-20.5vw), facing OPPOSITE (+27deg RIGHT) */}
      {/* ================================================================= */}
      <div
        id="finale-stage"
        className="relative min-h-[175vh] w-full cursor-grab border-t border-ivory/8 bg-transparent select-none active:cursor-grabbing"
      >
        <div className="sticky top-0 flex h-screen w-full items-center overflow-hidden">
          <div className="mx-auto grid w-full max-w-[1480px] items-center px-7 sm:px-12 lg:grid-cols-12 lg:px-16 xl:px-20">
            {/* Left 6 Cols: Open showcase for the bold reintegrating watch facing RIGHT */}
            <div className="hidden lg:col-span-6 lg:block" aria-hidden="true" />

            {/* Right 6 Cols: Mirrored Editorial Finale + Live Re-Burst Control */}
            <div className="relative z-20 lg:col-span-6 lg:pl-12 xl:pl-20">
              <div className="flex items-center gap-3 font-mono text-[10px] tracking-[0.28em] uppercase">
                <span
                  ref={assemblyDotRef}
                  className="h-1.5 w-1.5 rounded-full bg-champagne transition-colors duration-300"
                />
                <span ref={assemblyStatusRef} className="text-champagne-light">
                  SWARMING · 24 PARTS
                </span>
                <span className="text-ivory/25">·</span>
                <span ref={assemblyPctRef} className="text-ivory tabular-nums">
                  000%
                </span>
              </div>

              <h2 className="mt-5 font-display text-[clamp(2.6rem,4.8vw,4.6rem)] leading-[1.0] font-light tracking-[0.02em] text-ivory">
                Three hundred and twelve parts.{" "}
                <span className="italic text-champagne-light">
                  One unbroken pulse.
                </span>
              </h2>

              <p className="mt-5 max-w-md text-xs leading-relaxed font-light text-stone/90 sm:text-sm">
                Reintegrated on the opposing axis in your chosen{" "}
                <span className="text-ivory">{activeFinish.name}</span> finish—
                drag the timepiece in 3D or scrub the vernier rail to inspect
                the reassembly by hand.
              </p>

              {/* Interactive Finale Vernier Rail */}
              <div
                data-no-orbit
                className="mt-6 max-w-sm border-t border-ivory/10 pt-4"
              >
                <div className="mb-2 flex items-center justify-between font-mono text-[9px] tracking-[0.22em] text-ash uppercase">
                  <span>Manual Burst / Seal</span>
                  <span className="inline-flex items-center gap-1.5 text-champagne-light">
                    <Move className="h-2.5 w-2.5" />
                    <span>Drag Watch to Orbit</span>
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={disintPct}
                  aria-label="Finale watch disintegration scrubber"
                  onChange={(e) =>
                    onChangeDisintegration(Number(e.target.value) / 100)
                  }
                  className="h-[2px] w-full cursor-pointer appearance-none bg-ivory/20 accent-champagne-light"
                />
              </div>

              {/* Hairline Configured Specification Whisper */}
              <div className="mt-6 flex flex-wrap items-baseline gap-x-4 gap-y-1 border-y border-ivory/10 py-4 font-mono text-[10.5px] tracking-[0.2em] uppercase tabular-nums">
                <span className="text-champagne-light">
                  {activeFinish.referenceCode}
                </span>
                <span className="text-ivory/20">·</span>
                <span className="text-ivory">{activeFinish.weightGrams}G</span>
                <span className="text-ivory/20">·</span>
                <span className="text-stone">{activeFinish.editionNumber}</span>
                <span className="text-ivory/20">·</span>
                <span className="text-ivory">{activeFinish.priceChf}</span>
              </div>

              {/* Dual Actions */}
              <div className="mt-7 flex flex-wrap items-center gap-8">
                <button
                  type="button"
                  onClick={onOpenAllocation}
                  className="group inline-flex cursor-pointer items-center gap-3 border-b border-champagne/75 pb-1.5 font-mono text-[10.5px] tracking-[0.26em] text-champagne-light uppercase transition-colors duration-300 hover:border-ivory hover:text-ivory"
                >
                  <span>Reserve Private Allocation</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onChangeDisintegration(0);
                    scrollStore.scrollTo(0);
                  }}
                  className="group inline-flex cursor-pointer items-center gap-2 border-b border-ivory/18 pb-1.5 font-mono text-[10px] tracking-[0.22em] text-stone uppercase transition-colors hover:border-champagne hover:text-ivory"
                >
                  <span>Unwind to Top</span>
                  <ArrowUp className="h-3.5 w-3.5 text-champagne transition-transform duration-300 group-hover:-translate-y-0.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ARCHITECTURAL COLOPHON & MONUMENTAL WATERMARK */}
      <div className="relative z-20 overflow-hidden border-t border-ivory/10 bg-[#070608] pt-16 sm:pt-20">
        <div className="mx-auto max-w-5xl px-6 sm:px-10">
          <div className="grid gap-10 pb-14 sm:grid-cols-2 lg:grid-cols-4 lg:pb-16">
            <div>
              <p className="font-mono text-[10px] tracking-[0.28em] text-champagne uppercase">
                Maison &amp; Manufacture
              </p>
              <p className="mt-3 font-display text-2xl font-light text-ivory">
                Calibre 09 Atelier
              </p>
              <p className="mt-2 font-mono text-[11px] leading-relaxed text-ash">
                Rue du Rhône 42, 1204 Genève
                <br />
                46°12′09″N · 6°08′58″E
              </p>
            </div>

            <div>
              <p className="font-mono text-[10px] tracking-[0.28em] text-ash uppercase">
                Exhibition Chapters
              </p>
              <ul className="mt-3 space-y-2 font-mono text-xs text-stone">
                <li>
                  <button
                    type="button"
                    onClick={() => scrollStore.scrollTo("#hero", 0)}
                    className="cursor-pointer transition-colors hover:text-ivory"
                  >
                    01 · Assembled Opening
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollStore.scrollTo("#loupe", 0)}
                    className="cursor-pointer transition-colors hover:text-ivory"
                  >
                    02 · 5× Sapphire Loupe
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollStore.scrollTo("#movement", 0)}
                    className="cursor-pointer transition-colors hover:text-ivory"
                  >
                    03 · High-Beat Chamber
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollStore.scrollTo("#atelier", 0)}
                    className="cursor-pointer transition-colors hover:text-ivory"
                  >
                    04 · Metallurgy &amp; Reintegration
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-mono text-[10px] tracking-[0.28em] text-ash uppercase">
                Chronometric Guarantee
              </p>
              <p className="mt-3 text-xs leading-relaxed font-light text-stone">
                Individually regulated across six positions and three
                temperatures, delivered with an archival monograph and lifetime
                Geneva atelier servicing.
              </p>
            </div>

            <div className="flex flex-col justify-between sm:items-end">
              <button
                type="button"
                onClick={() => {
                  onChangeDisintegration(0);
                  scrollStore.scrollTo(0);
                }}
                className="group inline-flex w-fit cursor-pointer items-center gap-2.5 border-b border-ivory/20 pb-1.5 font-mono text-[10px] tracking-[0.22em] text-stone uppercase transition-colors hover:border-champagne hover:text-ivory"
              >
                <span>Back to Hero</span>
                <ArrowUp className="h-3.5 w-3.5 text-champagne transition-transform duration-300 group-hover:-translate-y-0.5" />
              </button>

              <div className="mt-8 text-left sm:text-right">
                <p className="font-mono text-[10px] tracking-[0.24em] text-stone uppercase">
                  Crafted by{" "}
                  <span className="text-champagne-light">Arceun</span>
                </p>
                <p className="mt-1 font-mono text-[9px] tracking-[0.2em] text-ash uppercase">
                  © {new Date().getFullYear()} Calibre 09 · Haute Horlogerie
                </p>
              </div>
            </div>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none relative w-full overflow-hidden border-t border-ivory/8 pt-4 select-none"
        >
          <div
            ref={watermarkRef}
            className="mx-auto flex w-full justify-center overflow-hidden"
          >
            <span className="block translate-y-[21%] font-display text-[clamp(4.8rem,17.2vw,19.5rem)] leading-[0.82] font-light tracking-[0.06em] whitespace-nowrap text-ivory/[0.095]">
              CALIBRE 09
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
