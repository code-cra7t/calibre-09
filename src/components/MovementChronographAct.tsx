"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  ChevronsUpDown,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Volume2,
  VolumeX,
} from "lucide-react";
import { EscapementAudioEngine } from "@/lib/escapementAudio";

type ChamberMode = "night" | "daylight";
type TempoMode = "slow" | "standard" | "hibeat";

const TEMPO_SPECS: Record<TempoMode, { label: string; short: string; rateMult: number; beatMs: number }> = {
  slow: { label: "0.25× Slow-Mo", short: "0.25×", rateMult: 0.25, beatMs: 500 },
  standard: { label: "28,800 VPH", short: "4 Hz", rateMult: 1, beatMs: 125 },
  hibeat: { label: "36,000 VPH", short: "5 Hz", rateMult: 1.25, beatMs: 100 },
};

const DIAL_CX = 688;
const DIAL_CY = 372;
const TOURBILLON_CX = 688;
const TOURBILLON_CY = 552;
const BARREL_CX = 688;
const BARREL_CY = 238;

const MINUTE_TRACK_TICKS = Array.from({ length: 60 }, (_, idx) => idx);
const HOUR_INDICES = Array.from({ length: 12 }, (_, idx) => idx);
const BEAT_MS = 125; // 8 beats/sec = 28,800 vph (4 Hz)
const RATCHET_STEP_PX = 11;

function formatChronoTime(ms: number): string {
  const safe = Math.max(0, ms);
  const minutes = Math.floor(safe / 60000);
  const seconds = Math.floor((safe % 60000) / 1000);
  const eighthSteps = Math.floor((safe % 1000) / BEAT_MS);
  const millis = Math.floor(eighthSteps * BEAT_MS);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(
    2,
    "0"
  )}.${String(millis).padStart(3, "0")}`;
}

export function MovementChronographAct() {
  const audioRef = useRef<EscapementAudioEngine | null>(null);

  const [mode, setMode] = useState<ChamberMode>("night");
  const [tempo, setTempo] = useState<TempoMode>("standard");
  const [isRunning, setIsRunning] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [isWinding, setIsWinding] = useState(false);
  const [mainspringPct, setMainspringPct] = useState(64);
  const [pusherFlash, setPusherFlash] = useState<"start" | "flyback" | null>(
    null
  );

  // Direct DOM refs for 60fps mechanical animation (zero React re-renders per tick)
  const chronoHandRef = useRef<SVGGElement | null>(null);
  const chronoTrailRef = useRef<SVGPathElement | null>(null);
  const tourbillonCageRef = useRef<SVGGElement | null>(null);
  const balanceWheelRef = useRef<SVGGElement | null>(null);
  const barrelWheelRef = useRef<SVGGElement | null>(null);
  const digitalReadoutRef = useRef<HTMLSpanElement | null>(null);
  const beatPulseDotRef = useRef<HTMLSpanElement | null>(null);
  const knurledStripRef = useRef<HTMLDivElement | null>(null);
  const crownGlowRef = useRef<HTMLDivElement | null>(null);

  // Mutable horological & crown-winding state
  const clockRef = useRef({
    running: true,
    elapsedMs: 0,
    lastFrameTime: 0,
    lastBeatIndex: -1,
    displayAngleDeg: 0,
    flybackActive: false,
    flybackFromDeg: 0,
    flybackStartTime: 0,
    winding: false,
    barrelExtraDeg: 0,
    mainspring: 64,
    crownGrooveOffset: 0,
    rateMult: 1,
    beatMs: 125,
    simWallMs: 0,
  });

  const dragRef = useRef({
    active: false,
    pointerId: -1,
    lastY: 0,
    ratchetAccum: 0,
  });

  useEffect(() => {
    clockRef.current.running = isRunning;
  }, [isRunning]);

  useEffect(() => {
    clockRef.current.rateMult = TEMPO_SPECS[tempo].rateMult;
    clockRef.current.beatMs = TEMPO_SPECS[tempo].beatMs;
  }, [tempo]);

  // Initialize & dispose WebAudio mechanical escapement synthesizer
  useEffect(() => {
    const engine = new EscapementAudioEngine();
    audioRef.current = engine;
    return () => {
      engine.dispose();
      audioRef.current = null;
    };
  }, []);

  // Real-time 28,800 vph (8 beats/sec) mechanical kinematics loop
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let rafId = 0;
    const startWall = performance.now();
    clockRef.current.lastFrameTime = startWall;

    const buildTrailArc = (angleDeg: number): string => {
      const normalized = ((angleDeg % 360) + 360) % 360;
      const sweep = Math.min(normalized, 26);
      if (sweep < 0.8) return "";
      const radius = 266;
      const endRad = ((normalized - 90) * Math.PI) / 180;
      const startRad = ((normalized - sweep - 90) * Math.PI) / 180;
      const x1 = DIAL_CX + Math.cos(startRad) * radius;
      const y1 = DIAL_CY + Math.sin(startRad) * radius;
      const x2 = DIAL_CX + Math.cos(endRad) * radius;
      const y2 = DIAL_CY + Math.sin(endRad) * radius;
      return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${radius} ${radius} 0 0 1 ${x2.toFixed(
        1
      )} ${y2.toFixed(1)}`;
    };

    const tick = (now: number) => {
      const state = clockRef.current;
      const dt = Math.min(80, Math.max(0, now - state.lastFrameTime));
      state.lastFrameTime = now;

      if (state.running && !state.winding) {
        state.elapsedMs += dt * state.rateMult;
      }

      // Continuous master escapement beat counter (adapts live to 0.25x Slow-Mo / 4 Hz / 5 Hz High-Beat)
      state.simWallMs += dt * state.rateMult;
      const totalElapsedWall = state.simWallMs;
      const activeBeatMs = state.beatMs;
      const currentBeat = Math.floor(totalElapsedWall / BEAT_MS);
      if (currentBeat !== state.lastBeatIndex) {
        state.lastBeatIndex = currentBeat;
        audioRef.current?.triggerEscapementBeat();

        if (beatPulseDotRef.current) {
          beatPulseDotRef.current.style.opacity = "1";
          beatPulseDotRef.current.style.transform = "scale(1.35)";
        }
      } else if (beatPulseDotRef.current) {
        const beatPhase = (totalElapsedWall % BEAT_MS) / BEAT_MS;
        const fade = Math.max(0.32, 1 - beatPhase * 0.85);
        const scale = 1 + (1 - beatPhase) * 0.25;
        beatPulseDotRef.current.style.opacity = fade.toFixed(2);
        beatPulseDotRef.current.style.transform = `scale(${scale.toFixed(2)})`;
      }
      void activeBeatMs;

      // 1. Flying Tourbillon 60-second carriage (stepped 1/8s mechanical ticks)
      if (!prefersReducedMotion) {
        const quantizedTourbSeconds =
          (Math.floor(totalElapsedWall / BEAT_MS) * BEAT_MS) / 1000;
        const microFrac = (totalElapsedWall % BEAT_MS) / BEAT_MS;
        const stepEase =
          microFrac < 0.26 ? Math.sin((microFrac / 0.26) * (Math.PI / 2)) : 1;
        const tourbDeg =
          ((quantizedTourbSeconds + (stepEase - 1) * 0.125) * 6) % 360;

        if (tourbillonCageRef.current) {
          tourbillonCageRef.current.setAttribute(
            "transform",
            `rotate(${tourbDeg.toFixed(2)} ${TOURBILLON_CX} ${TOURBILLON_CY})`
          );
        }

        // 2. Oscillating 4 Hz Balance Wheel inside Tourbillon Cage
        const balanceAngle =
          Math.sin((totalElapsedWall / 1000) * Math.PI * 2 * 4) * 26;
        if (balanceWheelRef.current) {
          balanceWheelRef.current.setAttribute(
            "transform",
            `rotate(${balanceAngle.toFixed(1)} ${TOURBILLON_CX} ${TOURBILLON_CY})`
          );
        }

        // 3. Openworked Mainspring Barrel (spins faster when physically winding crown)
        if (barrelWheelRef.current) {
          const barrelDeg =
            ((state.elapsedMs / 1000) * 1.8 + state.barrelExtraDeg) % 360;
          barrelWheelRef.current.setAttribute(
            "transform",
            `rotate(${barrelDeg.toFixed(2)} ${BARREL_CX} ${BARREL_CY})`
          );
        }
      }

      // 4. Central Flyback Chronograph Hand (smooth when manually winding crown, 8 Hz stepped when running)
      const targetAngle = state.winding
        ? (((state.elapsedMs % 60000) + 60000) % 60000) / 60000 * 360
        : (((Math.floor(state.elapsedMs / BEAT_MS) * BEAT_MS) % 60000) / 60000) *
          360;

      let renderAngle = targetAngle;
      if (state.flybackActive) {
        const flyElapsed = now - state.flybackStartTime;
        const flyDuration = 220;
        if (flyElapsed >= flyDuration) {
          state.flybackActive = false;
          renderAngle = targetAngle;
        } else {
          const t = flyElapsed / flyDuration;
          const start =
            state.flybackFromDeg > 180
              ? state.flybackFromDeg - 360
              : state.flybackFromDeg;
          const eased = 1 - Math.pow(1 - t, 3) * Math.cos(t * Math.PI * 1.4);
          renderAngle = start * (1 - eased) + targetAngle * eased;
        }
      }

      state.displayAngleDeg = renderAngle;

      if (chronoHandRef.current) {
        chronoHandRef.current.setAttribute(
          "transform",
          `rotate(${renderAngle.toFixed(2)} ${DIAL_CX} ${DIAL_CY})`
        );
      }

      if (chronoTrailRef.current) {
        chronoTrailRef.current.setAttribute(
          "d",
          (state.running || state.winding) && !state.flybackActive
            ? buildTrailArc(renderAngle)
            : ""
        );
      }

      if (digitalReadoutRef.current) {
        digitalReadoutRef.current.textContent = formatChronoTime(
          state.elapsedMs
        );
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const flashPusher = useCallback((which: "start" | "flyback") => {
    setPusherFlash(which);
    window.setTimeout(() => {
      setPusherFlash((prev) => (prev === which ? null : prev));
    }, 180);
  }, []);

  const handleToggleRun = () => {
    audioRef.current?.playPusherClick("engage");
    flashPusher("start");
    setIsRunning((prev) => !prev);
  };

  const handleFlybackReset = () => {
    audioRef.current?.playPusherClick("flyback");
    flashPusher("flyback");
    const state = clockRef.current;
    state.flybackActive = true;
    state.flybackFromDeg = ((state.displayAngleDeg % 360) + 360) % 360;
    state.flybackStartTime = performance.now();
    state.elapsedMs = 0;
  };

  const handleToggleMode = (nextMode: ChamberMode) => {
    if (nextMode === mode) return;
    audioRef.current?.playPusherClick("switch");
    setMode(nextMode);
  };

  const handleToggleAudio = () => {
    const engine = audioRef.current;
    if (!engine) return;
    const nextState = engine.setEnabled(!audioEnabled);
    setAudioEnabled(nextState);
  };

  // Apply physical crown rotation delta (positive upward = wind mainspring & sweep forward)
  const applyCrownDelta = useCallback((deltaUpPx: number) => {
    const state = clockRef.current;
    state.flybackActive = false;

    // 1. Scroll machined knurled grooves visually
    state.crownGrooveOffset -= deltaUpPx;
    if (knurledStripRef.current) {
      knurledStripRef.current.style.backgroundPositionY = `${state.crownGrooveOffset.toFixed(
        1
      )}px`;
    }

    // 2. Wind mainspring tension (0% -> 100%)
    const nextMainspring = Math.max(
      0,
      Math.min(100, state.mainspring + deltaUpPx * 0.24)
    );
    state.mainspring = nextMainspring;
    const roundedPct = Math.round(nextMainspring);
    setMainspringPct((prev) => (prev === roundedPct ? prev : roundedPct));

    // 3. Mechanically spin openworked barrel & smoothly sweep chronograph hand
    state.barrelExtraDeg += deltaUpPx * 1.45;
    state.elapsedMs = Math.max(0, state.elapsedMs + deltaUpPx * 58);

    // 4. Fire crisp WebAudio mechanical ratchet clicks every ~11px of travel
    dragRef.current.ratchetAccum += deltaUpPx;
    if (Math.abs(dragRef.current.ratchetAccum) >= RATCHET_STEP_PX) {
      const dir: 1 | -1 = dragRef.current.ratchetAccum > 0 ? 1 : -1;
      dragRef.current.ratchetAccum %= RATCHET_STEP_PX;
      audioRef.current?.playCrownRatchet(dir, nextMainspring / 100);

      if (crownGlowRef.current) {
        crownGlowRef.current.style.opacity = "1";
        window.setTimeout(() => {
          if (crownGlowRef.current && !dragRef.current.active) {
            crownGlowRef.current.style.opacity = "0";
          }
        }, 120);
      }
    }
  }, []);

  const handleCrownPointerDown = (
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current.active = true;
    dragRef.current.pointerId = event.pointerId;
    dragRef.current.lastY = event.clientY;
    dragRef.current.ratchetAccum = 0;
    clockRef.current.winding = true;
    setIsWinding(true);
    if (crownGlowRef.current) {
      crownGlowRef.current.style.opacity = "0.9";
    }
  };

  const handleCrownPointerMove = (
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    if (!dragRef.current.active) return;
    const deltaUpPx = dragRef.current.lastY - event.clientY;
    dragRef.current.lastY = event.clientY;
    if (Math.abs(deltaUpPx) > 0.1) {
      applyCrownDelta(deltaUpPx);
    }
  };

  const handleCrownPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragRef.current.active = false;
    clockRef.current.winding = false;
    setIsWinding(false);
    if (crownGlowRef.current) {
      crownGlowRef.current.style.opacity = "0";
    }
  };

  const handleCrownKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowUp" || event.key === "ArrowRight") {
      event.preventDefault();
      applyCrownDelta(18);
    } else if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
      event.preventDefault();
      applyCrownDelta(-18);
    }
  };

  const isNight = mode === "night";
  const reserveHours = Math.round((mainspringPct / 100) * 72);

  return (
    <section
      id="movement"
      aria-label="Act III — Full-Bleed Super-LumiNova Chamber and Mechanical Crown"
      className="relative z-20 flex min-h-screen w-full flex-col items-center justify-center overflow-hidden border-t border-ivory/8 transition-colors duration-900 select-none"
      style={{
        backgroundColor: isNight ? "#050607" : "#09080A",
      }}
    >
      {/* Dynamic Ambient Chamber Illumination Halo behind Watch */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-900"
        style={{
          opacity: isNight ? 1 : 0,
          background:
            "radial-gradient(circle at 50% 50%, rgba(61, 245, 212, 0.14) 0%, rgba(16, 48, 44, 0.08) 28%, rgba(5, 6, 7, 0) 60%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-900"
        style={{
          opacity: isNight ? 0 : 1,
          background:
            "radial-gradient(circle at 50% 48%, rgba(228, 203, 152, 0.14) 0%, rgba(160, 140, 112, 0.05) 32%, rgba(9, 8, 10, 0) 62%)",
        }}
      />

      {/* Quiet Top-Left Chapter Whisper */}
      <div className="pointer-events-none absolute top-20 left-5 z-20 sm:top-24 sm:left-10">
        <span
          className={`block font-mono text-[10px] tracking-[0.28em] uppercase transition-colors duration-700 ${
            isNight ? "text-lume/90" : "text-champagne-light"
          }`}
        >
          03 · Super-LumiNova Chamber
        </span>
        <h2 className="mt-1.5 font-display text-2xl font-light tracking-[0.02em] text-ivory/90 sm:text-3xl">
          Eight beats per second
        </h2>
      </div>

      {/* SEAMLESS CENTERED MACRO SKELETON WATCH STAGE (ZERO Box Borders — Melts into #050607 Void) */}
      <div
        className="relative z-10 aspect-[1376/768] shrink-0"
        style={{
          width: "min(112vw, calc(82vh * 1376 / 768))",
        }}
      >
        {/* Soft Breathing Phosphor Aura */}
        <div
          aria-hidden="true"
          className={`animate-lume-breathe pointer-events-none absolute top-1/2 left-1/2 h-[74%] w-[44%] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-opacity duration-900 ${
            isNight ? "bg-lume/16 opacity-100" : "bg-champagne/14 opacity-55"
          }`}
        />

        {/* Front-Facing Macro Skeleton Tourbillon Photograph */}
        <Image
          src="/art/watch-lume.jpg"
          alt="Calibre 09 front-facing openworked flying tourbillon glowing in Super-LumiNova pitch darkness"
          fill
          sizes="(max-width: 1440px) 100vw, 1360px"
          className="object-cover transition-all duration-900 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            filter: isNight
              ? "saturate(1.18) contrast(1.06) brightness(1.02)"
              : "saturate(0.22) hue-rotate(-14deg) brightness(1.22) contrast(1.02) sepia(0.18)",
          }}
        />

        {/* Daylight Softbox Sapphire Specular Reflection */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-900"
          style={{
            opacity: isNight ? 0 : 0.65,
            background:
              "radial-gradient(circle at 46% 36%, rgba(255,248,236,0.16) 0%, rgba(255,248,236,0.03) 34%, transparent 58%)",
          }}
        />

        {/* Seamless Radial & Peripheral Vignette Feather (Zero Visible Edges!) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-900"
          style={{
            background: isNight
              ? "radial-gradient(ellipse 46% 58% at 52% 50%, rgba(5,6,7,0) 56%, rgba(5,6,7,0.72) 82%, #050607 100%)"
              : "radial-gradient(ellipse 46% 58% at 52% 50%, rgba(9,8,10,0) 56%, rgba(9,8,10,0.74) 82%, #09080A 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: isNight
              ? "linear-gradient(to bottom, #050607 0%, transparent 11%, transparent 89%, #050607 100%)"
              : "linear-gradient(to bottom, #09080A 0%, transparent 11%, transparent 89%, #09080A 100%)",
          }}
        />

        {/* PIXEL-LOCKED WORKING MECHANICAL TOURBILLON & FLYBACK CHRONOGRAPH SVG */}
        <svg
          viewBox="0 0 1376 768"
          aria-label="Live 28,800 vph flying tourbillon carriage, 4 Hz balance wheel, and flyback chronograph sweep hand"
          className="pointer-events-none absolute inset-0 z-10 h-full w-full"
        >
          <defs>
            <filter
              id="lumeGlowFilter"
              x="-40%"
              y="-40%"
              width="180%"
              height="180%"
            >
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <linearGradient
              id="chronoHandGradNight"
              x1="0%"
              y1="100%"
              x2="0%"
              y2="0%"
            >
              <stop offset="0%" stopColor="#A6FFEE" />
              <stop offset="55%" stopColor="#3DF5D4" />
              <stop offset="100%" stopColor="#E6FFF9" />
            </linearGradient>

            <linearGradient
              id="chronoHandGradDay"
              x1="0%"
              y1="100%"
              x2="0%"
              y2="0%"
            >
              <stop offset="0%" stopColor="#A07D42" />
              <stop offset="55%" stopColor="#E4CB98" />
              <stop offset="100%" stopColor="#FFF6E5" />
            </linearGradient>
          </defs>

          {/* 1. Chapter Ring 1/8th-Second Scale */}
          <g opacity={isNight ? 0.85 : 0.48}>
            {MINUTE_TRACK_TICKS.map((idx) => {
              const deg = idx * 6 - 90;
              const rad = (deg * Math.PI) / 180;
              const isFive = idx % 5 === 0;
              const r1 = isFive ? 276 : 284;
              const r2 = 294;
              const x1 = DIAL_CX + Math.cos(rad) * r1;
              const y1 = DIAL_CY + Math.sin(rad) * r1;
              const x2 = DIAL_CX + Math.cos(rad) * r2;
              const y2 = DIAL_CY + Math.sin(rad) * r2;
              return (
                <line
                  key={idx}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={
                    isNight
                      ? isFive
                        ? "#3DF5D4"
                        : "rgba(61, 245, 212, 0.36)"
                      : isFive
                        ? "#E4CB98"
                        : "rgba(244, 239, 230, 0.28)"
                  }
                  strokeWidth={isFive ? 2.4 : 1.1}
                  strokeLinecap="round"
                />
              );
            })}
          </g>

          {/* Super-LumiNova Phosphor Hour Indices Aura */}
          {isNight && (
            <g filter="url(#lumeGlowFilter)" opacity="0.42">
              {HOUR_INDICES.map((idx) => {
                const rad = ((idx * 30 - 90) * Math.PI) / 180;
                const cx = DIAL_CX + Math.cos(rad) * 268;
                const cy = DIAL_CY + Math.sin(rad) * 268;
                return (
                  <circle
                    key={idx}
                    cx={cx}
                    cy={cy}
                    r={idx === 0 ? 11 : 7}
                    fill="#3DF5D4"
                    opacity="0.3"
                  />
                );
              })}
            </g>
          )}

          {/* 2. Openworked Mainspring Barrel Wheel (12 o'clock — coupled to physical crown winding) */}
          <g ref={barrelWheelRef} opacity={isWinding ? 0.92 : isNight ? 0.56 : 0.44}>
            <circle
              cx={BARREL_CX}
              cy={BARREL_CY}
              r="66"
              fill="none"
              stroke={
                isWinding
                  ? isNight
                    ? "#3DF5D4"
                    : "#E4CB98"
                  : isNight
                    ? "rgba(61,245,212,0.45)"
                    : "rgba(228,203,152,0.5)"
              }
              strokeWidth={isWinding ? "2" : "1.2"}
              strokeDasharray="6 6"
            />
            {[0, 72, 144, 216, 288].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <line
                  key={deg}
                  x1={BARREL_CX + Math.cos(rad) * 22}
                  y1={BARREL_CY + Math.sin(rad) * 22}
                  x2={BARREL_CX + Math.cos(rad) * 64}
                  y2={BARREL_CY + Math.sin(rad) * 64}
                  stroke={
                    isNight
                      ? "rgba(61, 245, 212, 0.38)"
                      : "rgba(228, 203, 152, 0.42)"
                  }
                  strokeWidth="1.8"
                />
              );
            })}
          </g>

          {/* 3. Flying Tourbillon 60-Second Carriage & 4 Hz Balance Wheel (6 o'clock) */}
          <g>
            <circle
              cx={TOURBILLON_CX}
              cy={TOURBILLON_CY}
              r="102"
              fill="none"
              stroke={
                isNight
                  ? "rgba(61, 245, 212, 0.35)"
                  : "rgba(200, 168, 107, 0.42)"
              }
              strokeWidth="1.5"
            />

            <g ref={balanceWheelRef}>
              <circle
                cx={TOURBILLON_CX}
                cy={TOURBILLON_CY}
                r="74"
                fill="none"
                stroke={
                  isNight
                    ? "rgba(228, 203, 152, 0.62)"
                    : "rgba(228, 203, 152, 0.78)"
                }
                strokeWidth="2.4"
                strokeDasharray="16 8"
              />
              <line
                x1={TOURBILLON_CX - 72}
                y1={TOURBILLON_CY}
                x2={TOURBILLON_CX + 72}
                y2={TOURBILLON_CY}
                stroke="rgba(228, 203, 152, 0.48)"
                strokeWidth="1.6"
              />
            </g>

            <g ref={tourbillonCageRef}>
              <circle
                cx={TOURBILLON_CX}
                cy={TOURBILLON_CY}
                r="92"
                fill="none"
                stroke={
                  isNight
                    ? "rgba(244, 239, 230, 0.48)"
                    : "rgba(244, 239, 230, 0.65)"
                }
                strokeWidth="1.6"
              />
              {[0, 120, 240].map((deg) => {
                const rad = ((deg - 90) * Math.PI) / 180;
                const x2 = TOURBILLON_CX + Math.cos(rad) * 92;
                const y2 = TOURBILLON_CY + Math.sin(rad) * 92;
                return (
                  <g key={deg}>
                    <line
                      x1={TOURBILLON_CX}
                      y1={TOURBILLON_CY}
                      x2={x2}
                      y2={y2}
                      stroke="rgba(244, 239, 230, 0.72)"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <circle
                      cx={x2}
                      cy={y2}
                      r="4"
                      fill={
                        deg === 0
                          ? isNight
                            ? "#3DF5D4"
                            : "#E4CB98"
                          : "#C8A86B"
                      }
                      filter={
                        deg === 0 && isNight ? "url(#lumeGlowFilter)" : undefined
                      }
                    />
                  </g>
                );
              })}
              <circle
                cx={TOURBILLON_CX}
                cy={TOURBILLON_CY}
                r="7.5"
                fill="#C92A56"
                stroke="#E4CB98"
                strokeWidth="1.8"
              />
            </g>
          </g>

          {/* 4. Luminous Sweep Trail Arc */}
          <path
            ref={chronoTrailRef}
            d=""
            fill="none"
            stroke={isNight ? "#3DF5D4" : "#C8A86B"}
            strokeWidth="3"
            strokeLinecap="round"
            opacity={isNight ? 0.4 : 0.24}
            filter={isNight ? "url(#lumeGlowFilter)" : undefined}
          />

          {/* 5. Working Flyback Chronograph Central Seconds Sweep Hand */}
          <g
            ref={chronoHandRef}
            filter={isNight ? "url(#lumeGlowFilter)" : undefined}
          >
            <line
              x1={DIAL_CX}
              y1={DIAL_CY + 72}
              x2={DIAL_CX}
              y2={DIAL_CY}
              stroke={isNight ? "#3DF5D4" : "#C8A86B"}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <circle
              cx={DIAL_CX}
              cy={DIAL_CY + 58}
              r="9"
              fill="none"
              stroke={isNight ? "#3DF5D4" : "#E4CB98"}
              strokeWidth="2.4"
            />
            <polygon
              points={`${DIAL_CX - 3.2},${DIAL_CY} ${DIAL_CX + 3.2},${DIAL_CY} ${DIAL_CX + 1.1},${DIAL_CY - 274} ${DIAL_CX},${DIAL_CY - 288} ${DIAL_CX - 1.1},${DIAL_CY - 274}`}
              fill={
                isNight
                  ? "url(#chronoHandGradNight)"
                  : "url(#chronoHandGradDay)"
              }
            />
            <polygon
              points={`${DIAL_CX},${DIAL_CY - 292} ${DIAL_CX - 6},${DIAL_CY - 266} ${DIAL_CX + 6},${DIAL_CY - 266}`}
              fill={isNight ? "#3DF5D4" : "#F4EFE6"}
            />
            <circle
              cx={DIAL_CX}
              cy={DIAL_CY}
              r="11"
              fill="#151418"
              stroke={isNight ? "#3DF5D4" : "#E4CB98"}
              strokeWidth="2.4"
            />
            <circle
              cx={DIAL_CX}
              cy={DIAL_CY}
              r="3.8"
              fill={isNight ? "#E6FFF9" : "#C8A86B"}
            />
          </g>
        </svg>

        {/* PHYSICAL ON-CASE 2 O'CLOCK PUSHER (START / STOP) */}
        <button
          type="button"
          onClick={handleToggleRun}
          title="2 o'clock Pusher — Start / Stop Chronograph"
          className={`group absolute top-[19.5%] left-[74.2%] z-20 hidden cursor-pointer items-center gap-2.5 transition-transform duration-200 sm:flex ${
            pusherFlash === "start"
              ? "-translate-x-1 translate-y-1 scale-95"
              : "hover:scale-[1.03]"
          }`}
        >
          <span
            aria-hidden="true"
            className={`h-px w-6 transition-colors duration-300 ${
              isNight
                ? "bg-lume/45 group-hover:bg-lume"
                : "bg-champagne/50 group-hover:bg-champagne-light"
            }`}
          />
          <span
            className={`flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[9.5px] tracking-[0.22em] uppercase backdrop-blur-md transition-all duration-300 ${
              isNight
                ? "border-lume/35 bg-[#050607]/75 text-lume group-hover:border-lume"
                : "border-champagne/40 bg-[#09080A]/75 text-champagne-light group-hover:border-champagne"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isRunning
                  ? isNight
                    ? "bg-lume shadow-[0_0_8px_rgba(61,245,212,0.9)]"
                    : "bg-champagne shadow-[0_0_8px_rgba(200,168,107,0.9)]"
                  : "bg-ivory/35"
              }`}
            />
            <span>{isRunning ? "Stop" : "Start"}</span>
          </span>
        </button>

        {/* PHYSICAL ON-CASE 4 O'CLOCK PUSHER (FLYBACK RESET) */}
        <button
          type="button"
          onClick={handleFlybackReset}
          title="4 o'clock Pusher — Instant Flyback Reset"
          className={`group absolute bottom-[19.5%] left-[74.2%] z-20 hidden cursor-pointer items-center gap-2.5 transition-transform duration-200 sm:flex ${
            pusherFlash === "flyback"
              ? "-translate-x-1 -translate-y-1 scale-95"
              : "hover:scale-[1.03]"
          }`}
        >
          <span
            aria-hidden="true"
            className="h-px w-6 bg-ivory/25 transition-colors duration-300 group-hover:bg-champagne-light"
          />
          <span className="flex items-center gap-2 rounded-full border border-ivory/18 bg-[#050607]/75 px-3 py-1.5 font-mono text-[9.5px] tracking-[0.22em] text-ivory/90 uppercase backdrop-blur-md transition-all duration-300 group-hover:border-champagne/60 group-hover:text-champagne-light">
            <RotateCcw className="h-2.5 w-2.5 text-champagne" />
            <span>Flyback</span>
          </span>
        </button>

        {/* TACTILE DRAGGABLE 3 O'CLOCK KNURLED MECHANICAL CROWN */}
        <div
          role="slider"
          tabIndex={0}
          aria-label="Mechanical winding crown — drag vertically to wind mainspring and sweep chronograph"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={mainspringPct}
          aria-valuetext={`${mainspringPct}% mainspring reserve (${reserveHours} hours)`}
          onPointerDown={handleCrownPointerDown}
          onPointerMove={handleCrownPointerMove}
          onPointerUp={handleCrownPointerUp}
          onPointerCancel={handleCrownPointerUp}
          onKeyDown={handleCrownKeyDown}
          className={`group absolute top-[51.4%] left-[77.2%] z-20 flex -translate-y-1/2 touch-none items-center gap-3 outline-none ${
            isWinding ? "cursor-grabbing" : "cursor-ns-resize"
          }`}
        >
          {/* Direct Hit-Zone Over the Physical Watch Crown */}
          <div className="relative h-24 w-12 sm:h-28 sm:w-14">
            <div
              ref={crownGlowRef}
              aria-hidden="true"
              style={{ opacity: 0 }}
              className={`pointer-events-none absolute -inset-1.5 rounded-xl border transition-opacity duration-200 ${
                isNight
                  ? "border-lume/60 bg-lume/10 shadow-[0_0_24px_rgba(61,245,212,0.35)]"
                  : "border-champagne/65 bg-champagne/10 shadow-[0_0_24px_rgba(200,168,107,0.35)]"
              }`}
            />
          </div>

          {/* Adjacent Tactile Knurled Crown Wheel Strip */}
          <div className="flex items-center gap-3">
            <div
              className={`relative h-24 w-4 overflow-hidden rounded-full border transition-all duration-300 sm:h-28 sm:w-5 ${
                isWinding
                  ? isNight
                    ? "border-lume/70 shadow-[0_0_22px_rgba(61,245,212,0.35)]"
                    : "border-champagne/75 shadow-[0_0_22px_rgba(200,168,107,0.35)]"
                  : "border-ivory/22 group-hover:border-ivory/45"
              }`}
            >
              {/* Live Vertically-Scrolling Machined Titanium Flutes */}
              <div
                ref={knurledStripRef}
                aria-hidden="true"
                className="h-full w-full"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(to bottom, #1A1B1E 0px, #1A1B1E 2px, #8E939D 3.5px, #E4E6EA 4.5px, #474A52 6px, #111215 8px)",
                  backgroundSize: "100% 8px",
                }}
              />
              {/* Cylindrical Depth Vignette Top/Bottom */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/75 via-transparent to-black/75"
              />
            </div>

            {/* Whisper-Minimal Mainspring Tension Column */}
            <div className="hidden items-center gap-2.5 sm:flex">
              {/* Hairline 2px Mainspring Tension Bar (0% -> 100%) */}
              <div className="relative h-20 w-[2px] overflow-hidden rounded-full bg-ivory/14">
                <div
                  className={`absolute inset-x-0 bottom-0 transition-all duration-150 ${
                    isNight
                      ? "bg-gradient-to-t from-champagne via-lume to-ivory shadow-[0_0_10px_rgba(61,245,212,0.7)]"
                      : "bg-gradient-to-t from-champagne via-champagne-light to-ivory"
                  }`}
                  style={{ height: `${mainspringPct}%` }}
                />
              </div>

              <div className="flex flex-col">
                <div className="flex items-center gap-1 font-mono text-[9px] tracking-[0.22em] text-stone uppercase">
                  <ChevronsUpDown
                    className={`h-2.5 w-2.5 transition-colors ${
                      isWinding
                        ? isNight
                          ? "text-lume"
                          : "text-champagne-light"
                        : "text-champagne/80"
                    }`}
                  />
                  <span>{isWinding ? "Winding" : "Crown"}</span>
                </div>
                <span
                  className={`mt-1 font-mono text-xs tabular-nums transition-colors ${
                    isNight ? "text-lume" : "text-champagne-light"
                  }`}
                >
                  {mainspringPct}%{" "}
                  <span className="text-[10px] text-ash">· {reserveHours}h</span>
                </span>
                <span className="mt-0.5 font-mono text-[8.5px] tracking-[0.18em] text-ash uppercase">
                  Drag to Wind
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ONE ULTRA-MINIMAL FLOATING GLASS BOTTOM BAR */}
      <div className="absolute inset-x-0 bottom-5 z-30 flex justify-center px-3 sm:bottom-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-center gap-2 rounded-full border border-ivory/12 bg-[#0B0C0E]/76 px-2.5 py-1.5 shadow-[0_22px_60px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(244,239,230,0.07)] backdrop-blur-xl sm:flex-nowrap sm:gap-4 sm:px-4 sm:py-2">
          {/* Daylight / Super-LumiNova Pill Switch */}
          <div
            role="group"
            aria-label="Chamber Illumination Mode"
            className="relative inline-grid grid-cols-2 rounded-full border border-ivory/10 bg-obsidian/70 p-0.5"
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isNight
                  ? "translate-x-full border border-lume/40 bg-lume/15"
                  : "translate-x-0 border border-champagne/45 bg-champagne/18"
              }`}
            />
            <button
              type="button"
              onClick={() => handleToggleMode("daylight")}
              className={`relative z-10 flex cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[9.5px] tracking-[0.18em] uppercase transition-colors ${
                !isNight ? "text-ivory" : "text-stone hover:text-ivory"
              }`}
            >
              <Sun className="h-3 w-3 text-champagne-light" />
              <span>Daylight</span>
            </button>
            <button
              type="button"
              onClick={() => handleToggleMode("night")}
              className={`relative z-10 flex cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[9.5px] tracking-[0.18em] uppercase transition-colors ${
                isNight ? "text-lume" : "text-stone hover:text-ivory"
              }`}
            >
              <Moon className="h-3 w-3 text-lume" />
              <span>Super-LumiNova</span>
            </button>
          </div>

          <span
            aria-hidden="true"
            className="hidden h-4 w-px bg-ivory/12 sm:block"
          />

          {/* Live Tabular Chronograph Counter */}
          <div className="flex items-center gap-2">
            <span
              ref={digitalReadoutRef}
              className={`font-mono text-xs tracking-[0.08em] tabular-nums transition-colors duration-700 sm:text-sm ${
                isNight ? "text-lume" : "text-ivory"
              }`}
            >
              00:00.000
            </span>

            {/* Mobile-only compact Start/Stop & Flyback buttons */}
            <div className="flex items-center gap-1 sm:hidden">
              <button
                type="button"
                onClick={handleToggleRun}
                aria-label={isRunning ? "Stop chronograph" : "Start chronograph"}
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-ivory/15 text-ivory"
              >
                {isRunning ? (
                  <Pause className="h-2.5 w-2.5" />
                ) : (
                  <Play className="h-2.5 w-2.5" />
                )}
              </button>
              <button
                type="button"
                onClick={handleFlybackReset}
                aria-label="Flyback reset"
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-ivory/15 text-champagne-light"
              >
                <RotateCcw className="h-2.5 w-2.5" />
              </button>
            </div>
          </div>

          <span
            aria-hidden="true"
            className="hidden h-4 w-px bg-ivory/12 sm:block"
          />

          {/* Interactive Mechanical Beat-Rate / Slow-Mo Selector */}
          <div className="hidden items-center gap-1.5 md:flex" role="group" aria-label="Mechanical beat rate">
            <span
              ref={beatPulseDotRef}
              className={`h-1.5 w-1.5 rounded-full transition-colors duration-700 ${
                isNight
                  ? "bg-lume shadow-[0_0_10px_rgba(61,245,212,0.95)]"
                  : "bg-champagne shadow-[0_0_8px_rgba(200,168,107,0.85)]"
              }`}
            />
            {(["slow", "standard", "hibeat"] as const).map((tKey) => (
              <button
                key={tKey}
                type="button"
                onClick={() => {
                  audioRef.current?.playPusherClick("switch");
                  setTempo(tKey);
                }}
                className={`cursor-pointer rounded-full px-2 py-0.5 font-mono text-[9px] tracking-[0.16em] uppercase transition-all ${
                  tempo === tKey
                    ? isNight
                      ? "bg-lume/18 text-lume border border-lume/40"
                      : "bg-champagne/22 text-champagne-light border border-champagne/45"
                    : "text-stone hover:text-ivory"
                }`}
              >
                {TEMPO_SPECS[tKey].short}
              </button>
            ))}
          </div>

          <span
            aria-hidden="true"
            className="hidden h-4 w-px bg-ivory/12 md:block"
          />

          {/* Sound On/Off Toggle */}
          <button
            type="button"
            onClick={handleToggleAudio}
            aria-pressed={audioEnabled}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1.5 font-mono text-[9.5px] tracking-[0.2em] uppercase transition-colors duration-300 ${
              audioEnabled
                ? isNight
                  ? "text-lume"
                  : "text-champagne-light"
                : "text-stone hover:text-ivory"
            }`}
          >
            {audioEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            <span>{audioEnabled ? "Sound On" : "Sound Off"}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
