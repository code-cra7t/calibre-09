"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ArrowRight } from "lucide-react";
import {
  CASE_FINISHES,
  MONOGRAPH_SPECS,
  STRAP_OPTIONS,
  type CaseFinish,
  type CaseFinishId,
  type StrapId,
  type StrapOption,
} from "@/lib/horologyData";

interface AtelierConfiguratorActProps {
  selectedFinishId: CaseFinishId;
  selectedStrapId: StrapId;
  onSelectFinish: (id: CaseFinishId) => void;
  onSelectStrap: (id: StrapId) => void;
  onOpenAllocation: () => void;
}

export function AtelierConfiguratorAct({
  selectedFinishId,
  selectedStrapId,
  onSelectFinish,
  onSelectStrap,
  onOpenAllocation,
}: AtelierConfiguratorActProps) {
  const [baseFinishId, setBaseFinishId] =
    useState<CaseFinishId>(selectedFinishId);
  const [activeSpecCode, setActiveSpecCode] = useState<string | null>(null);
  const [displayWeight, setDisplayWeight] = useState<number>(() => {
    const initial = CASE_FINISHES.find((f) => f.id === selectedFinishId);
    return initial ? initial.weightGrams : 42;
  });

  const layerRefs = useRef<Record<CaseFinishId, HTMLDivElement | null>>({
    titanium: null,
    rosegold: null,
    carbon: null,
  });
  const beamRef = useRef<HTMLDivElement | null>(null);
  const curtainTlRef = useRef<gsap.core.Timeline | null>(null);
  const prevFinishRef = useRef<CaseFinishId>(selectedFinishId);
  const weightFromRef = useRef(displayWeight);

  const activeFinish: CaseFinish =
    CASE_FINISHES.find((f) => f.id === selectedFinishId) ?? CASE_FINISHES[0];
  const activeStrap: StrapOption =
    STRAP_OPTIONS.find((s) => s.id === selectedStrapId) ?? STRAP_OPTIONS[0];

  // Smooth numerical mass interpolation (42g / 68g / 34g)
  useEffect(() => {
    const startWeight = weightFromRef.current;
    const targetWeight = activeFinish.weightGrams;
    if (startWeight === targetWeight) return;

    let rafId = 0;
    const startTime = performance.now();
    const duration = 560;

    const animate = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = Math.round(
        startWeight + (targetWeight - startWeight) * eased
      );
      weightFromRef.current = current;
      setDisplayWeight(current);
      if (t < 1) {
        rafId = window.requestAnimationFrame(animate);
      }
    };

    rafId = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeFinish.weightGrams]);

  // GSAP Horizontal Clip-Path Metallurgy Curtain Wipe + Luminous Champagne Edge Beam
  useEffect(() => {
    if (prevFinishRef.current === selectedFinishId) return;
    prevFinishRef.current = selectedFinishId;

    const incomingEl = layerRefs.current[selectedFinishId];
    const beamEl = beamRef.current;
    if (!incomingEl) return;

    curtainTlRef.current?.kill();

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      gsap.set(incomingEl, { clipPath: "inset(0 0% 0 0)" });
      if (beamEl) gsap.set(beamEl, { opacity: 0 });
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        setBaseFinishId(selectedFinishId);
      },
    });

    tl.fromTo(
      incomingEl,
      { clipPath: "inset(0 100% 0 0)" },
      {
        clipPath: "inset(0 0% 0 0)",
        duration: 1.05,
        ease: "power3.inOut",
      },
      0
    );

    if (beamEl) {
      tl.fromTo(
        beamEl,
        { left: "0%", opacity: 0 },
        {
          left: "100%",
          duration: 1.05,
          ease: "power3.inOut",
        },
        0
      );
      tl.to(
        beamEl,
        {
          opacity: 1,
          duration: 0.2,
          ease: "power2.out",
        },
        0.02
      );
      tl.to(
        beamEl,
        {
          opacity: 0,
          duration: 0.28,
          ease: "power2.in",
        },
        0.78
      );
    }

    curtainTlRef.current = tl;
  }, [selectedFinishId]);

  useEffect(() => {
    return () => {
      curtainTlRef.current?.kill();
    };
  }, []);

  const handleFinishSelect = (nextId: CaseFinishId) => {
    if (nextId === selectedFinishId) return;
    curtainTlRef.current?.kill();

    // Ensure outgoing layer stays completely revealed underneath
    const currentVisibleEl = layerRefs.current[selectedFinishId];
    if (currentVisibleEl) {
      currentVisibleEl.style.clipPath = "inset(0 0% 0 0)";
    }

    // Pre-clip incoming layer synchronously before React mounts z-10 so zero flash occurs
    const nextEl = layerRefs.current[nextId];
    if (nextEl) {
      nextEl.style.clipPath = "inset(0 100% 0 0)";
    }

    setBaseFinishId(selectedFinishId);
    onSelectFinish(nextId);
  };

  return (
    <section
      id="atelier"
      aria-label="Act IV — Bespoke Case Metallurgy & Swiss Horological Certificate"
      className="relative w-full border-t border-ivory/8 bg-transparent"
    >
      {/* PART A — FULL-BLEED CLIP-PATH METALLURGY STAGE */}
      <div className="relative z-20 flex min-h-[92vh] w-full flex-col justify-between overflow-hidden bg-[#070608]">
        {/* Pixel-Aligned Full-Bleed Metallurgy Layers (Permanent DOM Mount for Zero-Flicker Curtain Wipe) */}
        <div className="pointer-events-none absolute inset-0 z-0">
          {CASE_FINISHES.map((finish) => {
            const isIncoming = finish.id === selectedFinishId;
            const isBase = finish.id === baseFinishId && !isIncoming;

            return (
              <div
                key={finish.id}
                ref={(el) => {
                  layerRefs.current[finish.id] = el;
                }}
                aria-hidden={!isIncoming}
                className={`absolute inset-0 will-change-[clip-path] ${
                  isIncoming
                    ? "z-10 opacity-100"
                    : isBase
                      ? "z-0 opacity-100"
                      : "z-0 opacity-0"
                }`}
              >
                <Image
                  src={finish.image}
                  alt={`Calibre 09 sculpted in ${finish.name} — ${finish.alloy}`}
                  fill
                  sizes="100vw"
                  className="object-cover object-[76%_48%] md:object-[68%_50%] lg:object-center"
                  style={
                    finish.id === "carbon"
                      ? {
                          filter:
                            "brightness(0.84) contrast(1.16) saturate(0.72)",
                        }
                      : undefined
                  }
                />
              </div>
            );
          })}

          {/* Synchronized Luminous Champagne Curtain Leading Edge */}
          <div
            ref={beamRef}
            aria-hidden="true"
            style={{ opacity: 0, left: "0%" }}
            className="pointer-events-none absolute inset-y-0 z-20 -ml-[1px] w-[2px]"
          >
            <div className="h-full w-full bg-gradient-to-b from-transparent via-champagne-light to-transparent shadow-[0_0_24px_rgba(228,203,152,0.95)]" />
            <div className="absolute inset-y-0 -left-16 w-32 bg-gradient-to-r from-transparent via-champagne/28 to-transparent blur-xl" />
          </div>

          {/* Quiet Obsidian Editorial Vignettes for Left & Bottom Negative Space */}
          <div
            aria-hidden="true"
            className="absolute inset-0 z-20 bg-gradient-to-r from-[#070608]/92 via-[#070608]/58 via-[36%] to-transparent lg:via-[#070608]/32 lg:via-[42%]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 z-20 bg-gradient-to-t from-[#070608] via-[#070608]/30 via-[24%] to-[#070608]/35"
          />
        </div>

        {/* TOP / LEFT NEGATIVE-SPACE IDENTITY (Zero Boxed Cards) */}
        <div className="relative z-30 mx-auto w-full max-w-[1480px] px-6 pt-24 sm:px-12 lg:px-16 lg:pt-28">
          <div className="max-w-[440px]">
            <p className="font-mono text-[10px] tracking-[0.3em] text-champagne-light uppercase">
              04 · Bespoke Metallurgy
            </p>

            <h2 className="mt-3 font-display text-4xl leading-[1.02] font-light tracking-[0.02em] text-ivory sm:text-5xl lg:text-[3.75rem]">
              {activeFinish.name}
            </h2>

            <p className="mt-3 font-mono text-[10px] tracking-[0.22em] text-stone uppercase tabular-nums">
              {activeFinish.referenceCode} · {activeFinish.editionNumber}
            </p>

            <p className="mt-4 max-w-[360px] text-xs leading-relaxed font-light text-stone/90 sm:text-[13.5px]">
              {activeFinish.description}
            </p>
          </div>
        </div>

        {/* BOTTOM FLOATING ARCHITECTURAL BAR OVER DARK NEGATIVE SPACE (ZERO Cards) */}
        <div className="relative z-30 mx-auto w-full max-w-[1480px] px-6 pt-12 pb-10 sm:px-12 sm:pb-12 lg:px-16">
          <div className="flex flex-col gap-7 border-t border-ivory/12 pt-6 lg:flex-row lg:items-end lg:justify-between">
            {/* Left: 3 Sculptural Metallic Swatch Discs + Subtle Strap Selector Pills */}
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
              {/* 3 Sculptural Metallic Swatch Discs */}
              <div
                role="radiogroup"
                aria-label="Case Metallurgy Selection"
                className="flex items-center gap-4"
              >
                {CASE_FINISHES.map((finish) => {
                  const isSelected = finish.id === activeFinish.id;
                  return (
                    <button
                      key={finish.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-label={`${finish.name} (${finish.weightGrams}g)`}
                      onClick={() => handleFinishSelect(finish.id)}
                      className="group flex cursor-pointer flex-col items-center gap-2 focus:outline-none"
                    >
                      <span
                        className={`relative flex h-11 w-11 items-center justify-center rounded-full p-[3px] transition-all duration-400 ${
                          isSelected
                            ? "scale-105 ring-1 ring-champagne ring-offset-2 ring-offset-[#070608]"
                            : "opacity-75 hover:scale-105 hover:opacity-100"
                        }`}
                      >
                        <span
                          className="h-full w-full rounded-full border border-ivory/25 shadow-[inset_0_1px_3px_rgba(255,255,255,0.42),0_8px_20px_rgba(0,0,0,0.75)]"
                          style={{ background: finish.swatchGradient }}
                        />
                      </span>
                      <span
                        className={`font-mono text-[9px] tracking-[0.2em] uppercase transition-colors ${
                          isSelected
                            ? "text-ivory"
                            : "text-ash group-hover:text-stone"
                        }`}
                      >
                        {finish.shortName}
                      </span>
                    </button>
                  );
                })}
              </div>

              <span
                aria-hidden="true"
                className="hidden h-10 w-px bg-ivory/12 sm:block"
              />

              {/* Subtle Strap Selector Pills */}
              <div className="flex flex-col gap-2">
                <span className="font-mono text-[9px] tracking-[0.24em] text-ash uppercase">
                  Strap · {activeStrap.claspNote}
                </span>
                <div
                  role="radiogroup"
                  aria-label="Strap Pairing Selection"
                  className="flex flex-wrap items-center gap-2"
                >
                  {STRAP_OPTIONS.map((strap) => {
                    const isSelected = strap.id === activeStrap.id;
                    return (
                      <button
                        key={strap.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => onSelectStrap(strap.id)}
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[9.5px] tracking-[0.16em] uppercase backdrop-blur-md transition-all duration-300 ${
                          isSelected
                            ? "border-champagne/55 bg-ivory/[0.08] text-ivory"
                            : "border-ivory/12 bg-obsidian/40 text-stone hover:border-ivory/30 hover:text-ivory"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: strap.stitchColor }}
                        />
                        <span>{strap.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right: Monumental Live Mass / Size / Tariff + Refined Hairline Reserve Trigger */}
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between lg:flex-col lg:items-end">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-display text-2xl font-light tracking-[0.03em] text-ivory tabular-nums sm:text-[1.9rem]">
                <span className="text-champagne-light">{displayWeight}g</span>
                <span aria-hidden="true" className="text-ivory/25">
                  ·
                </span>
                <span>{activeFinish.diameterMm}</span>
                <span aria-hidden="true" className="text-ivory/25">
                  ·
                </span>
                <span>{activeFinish.priceChf}</span>
              </div>

              <button
                type="button"
                onClick={onOpenAllocation}
                className="group inline-flex cursor-pointer items-center gap-3 border-b border-champagne/70 pb-1.5 font-mono text-[10.5px] tracking-[0.26em] text-champagne-light uppercase transition-colors duration-300 hover:border-ivory hover:text-ivory"
              >
                <span>Reserve Allocation</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* PART B — SWISS ARCHITECTURAL HAIRLINE CERTIFICATE (Translucent so exploded watch floats behind in Lenis depth!) */}
      <div
        id="certificate"
        className="relative z-20 w-full border-t border-ivory/10 bg-[#070608]/58 backdrop-blur-[1px]"
      >
        <div className="mx-auto max-w-5xl px-6 py-24 sm:px-10 sm:py-32">
          {/* Minimal Archival Header */}
          <div className="mb-14 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[10px] tracking-[0.3em] text-champagne uppercase">
                Poinçon de Genève · Calibre C09-M
              </p>
              <h3 className="mt-2 font-display text-3xl font-light tracking-[0.02em] text-ivory sm:text-4xl">
                Horological Certificate
              </h3>
            </div>
            <p className="font-mono text-[10px] tracking-[0.22em] text-ash uppercase">
              Hallmarked &amp; Regulated in 6 Positions · Genève
            </p>
          </div>

          {/* 6 Interactive 1px Hairline Specification Rows */}
          <ol className="border-t border-ivory/10">
            {MONOGRAPH_SPECS.map((spec) => {
              const isExpanded = activeSpecCode === spec.code;
              return (
                <li
                  key={spec.code}
                  onMouseEnter={() => setActiveSpecCode(spec.code)}
                  onMouseLeave={() => setActiveSpecCode(null)}
                  onClick={() =>
                    setActiveSpecCode((prev) =>
                      prev === spec.code ? null : spec.code
                    )
                  }
                  className="group relative cursor-default border-b border-ivory/10 py-7 transition-colors duration-300 sm:py-8"
                >
                  {/* Sweeping Champagne 1px Hairline Accent on Hover / Active */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 -bottom-px h-px origin-left bg-gradient-to-r from-champagne via-champagne-light to-transparent transition-transform duration-600 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isExpanded
                        ? "scale-x-100"
                        : "scale-x-0 group-hover:scale-x-100"
                    }`}
                  />

                  <div className="grid items-baseline gap-3 md:grid-cols-12 md:gap-6">
                    {/* Code */}
                    <span
                      className={`font-mono text-[10px] tracking-[0.22em] transition-colors duration-300 md:col-span-1 ${
                        isExpanded
                          ? "text-champagne-light"
                          : "text-ash group-hover:text-champagne-light"
                      }`}
                    >
                      {spec.code}
                    </span>

                    {/* Label */}
                    <span
                      className={`font-mono text-[10.5px] tracking-[0.22em] uppercase transition-colors duration-300 md:col-span-3 ${
                        isExpanded
                          ? "text-ivory"
                          : "text-stone group-hover:text-ivory"
                      }`}
                    >
                      {spec.label}
                    </span>

                    {/* Primary Measurement */}
                    <span className="font-display text-2xl font-light tracking-[0.02em] text-ivory sm:text-[1.75rem] md:col-span-4">
                      {spec.value}
                    </span>

                    {/* Right-Aligned Technical Detail Reveal */}
                    <span
                      className={`text-xs leading-relaxed font-light transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] md:col-span-4 md:text-right ${
                        isExpanded
                          ? "translate-x-0 text-ivory/90 opacity-100"
                          : "text-stone/75 md:translate-x-2 md:opacity-45 md:group-hover:translate-x-0 md:group-hover:text-ivory/90 md:group-hover:opacity-100"
                      }`}
                    >
                      {spec.detail}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
