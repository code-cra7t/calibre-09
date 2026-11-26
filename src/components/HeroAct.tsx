"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ArrowDown, ArrowDownRight, Move } from "lucide-react";
import { EscapementAudioEngine } from "@/lib/escapementAudio";
import { scrollStore } from "@/lib/scrollState";

interface HeroActProps {
  manualDisintegration: number;
  onChangeDisintegration: (val: number) => void;
}

export function HeroAct({
  manualDisintegration,
  onChangeDisintegration,
}: HeroActProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const editorialRef = useRef<HTMLDivElement | null>(null);
  const scrollCueRef = useRef<HTMLButtonElement | null>(null);
  const phaseLabelRef = useRef<HTMLSpanElement | null>(null);
  const audioRef = useRef<EscapementAudioEngine | null>(null);
  const lastDetentRef = useRef(0);

  useEffect(() => {
    const engine = new EscapementAudioEngine();
    audioRef.current = engine;
    return () => {
      engine.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const ctx = gsap.context(() => {
      if (!prefersReducedMotion) {
        gsap.fromTo(
          ".hero-enter",
          { y: 16, opacity: 0.01 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            stagger: 0.09,
            ease: "power3.out",
            clearProps: "transform",
          }
        );
      }
    }, section);

    const unsubscribe = scrollStore.subscribe(({ scrollY }) => {
      const vh = window.innerHeight || 900;
      const span = Math.max(260, section.offsetHeight - vh);
      const p = Math.max(0, Math.min(1, scrollY / span));

      if (editorialRef.current) {
        const fade = Math.max(0, 1 - p * 2.15);
        const lift = -p * 70;
        editorialRef.current.style.opacity = fade.toFixed(3);
        editorialRef.current.style.transform = `translate3d(0, ${lift.toFixed(1)}px, 0)`;
      }

      if (scrollCueRef.current) {
        const cueFade = Math.max(0, 1 - p * 3.4);
        scrollCueRef.current.style.opacity = cueFade.toFixed(3);
      }

      if (phaseLabelRef.current) {
        if (p < 0.08) {
          phaseLabelRef.current.textContent = "01 · ASSEMBLED · GENÈVE";
        } else if (p < 0.42) {
          phaseLabelRef.current.textContent = "01 · SPLITTING 6 PLANES";
        } else {
          phaseLabelRef.current.textContent = "01 · DISINTEGRATING · 24 PARTS";
        }
      }
    });

    return () => {
      unsubscribe();
      ctx.revert();
    };
  }, []);

  const handleSliderChange = (rawVal: number) => {
    const next = Math.max(0, Math.min(1, rawVal));
    const detent = Math.floor(next * 10);
    if (detent !== lastDetentRef.current) {
      const dir: 1 | -1 = detent > lastDetentRef.current ? 1 : -1;
      lastDetentRef.current = detent;
      audioRef.current?.setEnabled(true);
      audioRef.current?.playCrownRatchet(dir, next);
    }
    onChangeDisintegration(next);
  };

  const handleMagneticMove = (event: React.MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const dx = ((event.clientX - rect.left) / rect.width - 0.5) * 14;
    const dy = ((event.clientY - rect.top) / rect.height - 0.5) * 9;
    event.currentTarget.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  };

  const handleMagneticLeave = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.currentTarget.style.transform = "translate3d(0px, 0px, 0)";
  };

  const disintPct = Math.round(manualDisintegration * 100);

  return (
    <section
      id="hero"
      ref={sectionRef}
      aria-label="Act I — Calibre 09 Bold Assembled Hero & Disintegration Stage"
      className="relative z-20 min-h-[195vh] w-full cursor-grab bg-transparent select-none active:cursor-grabbing"
    >
      <div className="sticky top-0 flex h-screen w-full items-center overflow-hidden">
        {/* Left Third — Monumental Museum Typography + Tactile Vernier Disintegration Scrubber */}
        <div
          ref={editorialRef}
          className="relative z-20 mx-auto w-full max-w-[1480px] px-7 sm:px-12 lg:px-16 xl:px-20 will-change-[transform,opacity]"
        >
          <div className="max-w-[460px]">
            <p className="hero-enter mb-4 flex items-center gap-3 font-mono text-[10px] tracking-[0.28em] text-champagne-light uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-champagne" />
              <span ref={phaseLabelRef}>01 · ASSEMBLED · GENÈVE</span>
            </p>

            <h1 className="hero-enter font-display text-[clamp(3.4rem,6.5vw,6.3rem)] leading-[0.94] font-light tracking-[0.07em] text-ivory">
              CALIBRE 09
            </h1>

            <p className="hero-enter mt-4 font-sans text-[11px] font-light tracking-[0.44em] text-stone/90 uppercase sm:text-xs">
              HAUTE HOROLOGY
            </p>

            <p className="hero-enter mt-5 max-w-[360px] text-xs leading-relaxed font-light text-stone/80 sm:text-[13.5px]">
              Grab and orbit the watch directly in 3D, tear all twenty-four
              components apart on the vernier rail, or scroll to disintegrate
              into the movement.
            </p>

            {/* Tactile Mechanical Vernier Disintegration Scrubber (0% Sealed <-> 100% Disintegrated) */}
            <div
              data-no-orbit
              className="hero-enter mt-8 max-w-[340px] border-t border-ivory/12 pt-5"
            >
              <div className="mb-2.5 flex items-center justify-between font-mono text-[9.5px] tracking-[0.24em] uppercase">
                <span className="text-ash">Vernier Disintegration</span>
                <span className="text-champagne-light tabular-nums">
                  {disintPct === 0
                    ? "SEALED · 0%"
                    : disintPct < 55
                      ? `SPLIT · ${disintPct}%`
                      : `DISINTEGRATED · ${disintPct}%`}
                </span>
              </div>

              <div className="relative flex items-center">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={disintPct}
                  aria-label="Manual watch disintegration scrubber"
                  onChange={(e) => handleSliderChange(Number(e.target.value) / 100)}
                  className="h-[2px] w-full cursor-pointer appearance-none bg-ivory/20 accent-champagne-light"
                />
              </div>

              <div className="mt-2 flex items-center justify-between font-mono text-[8.5px] tracking-[0.2em] text-ash/85 uppercase">
                <button
                  type="button"
                  onClick={() => handleSliderChange(0)}
                  className="cursor-pointer transition-colors hover:text-ivory"
                >
                  Sealed
                </button>
                <button
                  type="button"
                  onClick={() => handleSliderChange(0.45)}
                  className="cursor-pointer transition-colors hover:text-ivory"
                >
                  Split Planes
                </button>
                <button
                  type="button"
                  onClick={() => handleSliderChange(1)}
                  className="cursor-pointer transition-colors hover:text-champagne-light"
                >
                  Full Burst
                </button>
              </div>
            </div>

            {/* Magnetic Action + Direct 3D Orbit Cue */}
            <div className="hero-enter mt-7 flex flex-wrap items-center gap-6">
              <button
                type="button"
                onMouseMove={handleMagneticMove}
                onMouseLeave={handleMagneticLeave}
                onClick={() => scrollStore.scrollTo("#loupe", 0)}
                className="group inline-flex cursor-pointer items-center gap-3.5 py-2 font-mono text-[10.5px] tracking-[0.26em] text-champagne-light uppercase transition-[color,transform] duration-300 ease-out hover:text-ivory"
              >
                <span className="h-px w-8 bg-champagne/65 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:w-12 group-hover:bg-ivory" />
                <span>Explore Movement</span>
                <ArrowDownRight className="h-3.5 w-3.5 text-champagne transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5 group-hover:text-ivory" />
              </button>

              <span className="inline-flex items-center gap-2 font-mono text-[9.5px] tracking-[0.2em] text-ash uppercase">
                <Move className="h-3 w-3 text-champagne/75" />
                <span>Drag Watch to Orbit 3D</span>
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Center — Quiet Hairline Scroll Cue */}
        <button
          ref={scrollCueRef}
          type="button"
          aria-label="Scroll to disintegrate watch into Scene 2"
          onClick={() => scrollStore.scrollTo("#loupe", 0)}
          className="group absolute bottom-7 left-1/2 z-20 flex -translate-x-1/2 cursor-pointer flex-col items-center gap-2 text-stone/75 transition-colors duration-300 hover:text-champagne-light"
        >
          <span className="font-mono text-[8.5px] tracking-[0.28em] text-ash uppercase">
            Scroll to Disintegrate
          </span>
          <span className="relative h-8 w-px overflow-hidden bg-ivory/15">
            <span className="animate-scroll-line absolute inset-x-0 top-0 h-4 bg-gradient-to-b from-transparent via-champagne to-ivory/80" />
          </span>
          <ArrowDown className="h-3.5 w-3.5 stroke-[1.25] transition-transform duration-300 group-hover:translate-y-0.5" />
        </button>
      </div>
    </section>
  );
}
