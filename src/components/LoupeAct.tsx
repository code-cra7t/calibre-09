"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Orbit } from "lucide-react";
import { LOUPE_HOTSPOTS, type LoupeHotspot } from "@/lib/horologyData";

const LOUPE_SIZE = 230;
const LOUPE_RADIUS = LOUPE_SIZE / 2;
const NATURAL_W = 1376;
const NATURAL_H = 768;

type OpticalZoom = 2.4 | 3.8 | 5.0;
type LensFilterMode = "natural" | "gold" | "uv";

const ZOOM_STEPS: readonly OpticalZoom[] = [2.4, 3.8, 5.0];
const LENS_FILTERS: readonly { id: LensFilterMode; label: string }[] = [
  { id: "natural", label: "Macro" },
  { id: "gold", label: "Polarized" },
  { id: "uv", label: "UV Lume" },
];

interface CoverMetrics {
  cw: number;
  ch: number;
  coverScale: number;
  ox: number;
  oy: number;
  rw: number;
  rh: number;
}

function computeCoverMetrics(cw: number, ch: number): CoverMetrics {
  const coverScale = Math.max(cw / NATURAL_W, ch / NATURAL_H);
  const rw = NATURAL_W * coverScale;
  const rh = NATURAL_H * coverScale;
  const ox = (cw - rw) / 2;
  const oy = (ch - rh) / 2;
  return { cw, ch, coverScale, ox, oy, rw, rh };
}

export function LoupeAct() {
  const stageRef = useRef<HTMLElement | null>(null);
  const loupeHousingRef = useRef<HTMLDivElement | null>(null);
  const lensCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const bevelRingRef = useRef<HTMLDivElement | null>(null);
  const sourceImageRef = useRef<HTMLImageElement | null>(null);

  const [autoOrbit, setAutoOrbit] = useState(true);
  const [zoomFactor, setZoomFactor] = useState<OpticalZoom>(2.4);
  const [lensFilter, setLensFilter] = useState<LensFilterMode>("natural");
  const [activeHotspot, setActiveHotspot] = useState<LoupeHotspot>(
    LOUPE_HOTSPOTS[0]
  );
  const [hotspotPositions, setHotspotPositions] = useState<
    Record<string, { x: number; y: number }>
  >({});

  // Mutable animation state for 60fps spring physics without React re-renders
  const animStateRef = useRef({
    x: 480,
    y: 340,
    vx: 0,
    vy: 0,
    tx: 480,
    ty: 340,
    autoOrbit: true,
    zoom: 2.4,
    targetZoom: 2.4,
    lensFilter: "natural" as LensFilterMode,
    orbitPhase: 0,
    activeId: LOUPE_HOTSPOTS[0].id,
    imageReady: false,
    metrics: computeCoverMetrics(1440, 820),
  });

  useEffect(() => {
    animStateRef.current.autoOrbit = autoOrbit;
  }, [autoOrbit]);

  useEffect(() => {
    animStateRef.current.targetZoom = zoomFactor;
  }, [zoomFactor]);

  useEffect(() => {
    animStateRef.current.lensFilter = lensFilter;
  }, [lensFilter]);

  const syncStageMetrics = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const metrics = computeCoverMetrics(rect.width, rect.height);
    animStateRef.current.metrics = metrics;

    const nextPositions: Record<string, { x: number; y: number }> = {};
    for (const spot of LOUPE_HOTSPOTS) {
      nextPositions[spot.id] = {
        x: metrics.ox + spot.u * metrics.rw,
        y: metrics.oy + spot.v * metrics.rh,
      };
    }
    setHotspotPositions(nextPositions);
  }, []);

  // Load high-resolution macro movement image for Canvas optical sampling
  useEffect(() => {
    const img = new window.Image();
    img.src = "/art/watch-gears.jpg";
    img.decoding = "async";
    img.onload = () => {
      sourceImageRef.current = img;
      animStateRef.current.imageReady = true;
    };
  }, []);

  // Measure full-bleed viewport stage & lock image-to-viewport coordinate mapping
  useEffect(() => {
    syncStageMetrics();

    const { ox, oy, rw, rh } = animStateRef.current.metrics;
    const startX = ox + LOUPE_HOTSPOTS[0].u * rw;
    const startY = oy + LOUPE_HOTSPOTS[0].v * rh;
    animStateRef.current.x = startX;
    animStateRef.current.y = startY;
    animStateRef.current.tx = startX;
    animStateRef.current.ty = startY;

    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(() => syncStageMetrics());
    observer.observe(stage);
    window.addEventListener("resize", syncStageMetrics);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", syncStageMetrics);
    };
  }, [syncStageMetrics]);

  // 60fps spring-damped physics + 230px 2.4x Sapphire Optical Lens Canvas loop
  useEffect(() => {
    const canvas = lensCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(LOUPE_SIZE * dpr);
    canvas.height = Math.floor(LOUPE_SIZE * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let rafId = 0;
    let lastTime = performance.now();

    const drawOpticalLens = (
      lx: number,
      ly: number,
      velX: number,
      velY: number,
      metrics: CoverMetrics
    ) => {
      ctx.clearRect(0, 0, LOUPE_SIZE, LOUPE_SIZE);
      const img = sourceImageRef.current;

      const sNow = animStateRef.current;
      sNow.zoom += (sNow.targetZoom - sNow.zoom) * 0.14;
      const activeZoom = sNow.zoom;
      const imgX = (lx - metrics.ox) / metrics.coverScale;
      const imgY = (ly - metrics.oy) / metrics.coverScale;
      const srcSpan = LOUPE_SIZE / activeZoom / metrics.coverScale;

      ctx.save();
      ctx.beginPath();
      ctx.arc(LOUPE_RADIUS, LOUPE_RADIUS, LOUPE_RADIUS - 2, 0, Math.PI * 2);
      ctx.clip();

      ctx.fillStyle = "#080709";
      ctx.fillRect(0, 0, LOUPE_SIZE, LOUPE_SIZE);

      if (img && animStateRef.current.imageReady) {
        // 1. Crisp variable optical magnification core (2.4x -> 5.0x) with live optical filter!
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        if (sNow.lensFilter === "gold") {
          ctx.filter = "contrast(1.32) saturate(1.65) sepia(0.28) brightness(1.06)";
        } else if (sNow.lensFilter === "uv") {
          ctx.filter = "contrast(1.42) saturate(1.85) hue-rotate(152deg) brightness(0.92)";
        } else {
          ctx.filter = "none";
        }
        ctx.drawImage(
          img,
          imgX - srcSpan / 2,
          imgY - srcSpan / 2,
          srcSpan,
          srcSpan,
          0,
          0,
          LOUPE_SIZE,
          LOUPE_SIZE
        );
        ctx.filter = "none";

        // 2. Outer curved sapphire barrel refraction annulus
        ctx.save();
        ctx.beginPath();
        ctx.arc(LOUPE_RADIUS, LOUPE_RADIUS, LOUPE_RADIUS - 2, 0, Math.PI * 2);
        ctx.arc(
          LOUPE_RADIUS,
          LOUPE_RADIUS,
          LOUPE_RADIUS - 16,
          0,
          Math.PI * 2,
          true
        );
        ctx.clip("evenodd");

        const rimSpan = LOUPE_SIZE / (activeZoom * 1.08) / metrics.coverScale;
        ctx.globalAlpha = 0.74;
        ctx.drawImage(
          img,
          imgX - rimSpan / 2,
          imgY - rimSpan / 2,
          rimSpan,
          rimSpan,
          0,
          0,
          LOUPE_SIZE,
          LOUPE_SIZE
        );

        // Subtle dual-tone AR chromatic rim dispersion (champagne-amber & sapphire-cyan)
        ctx.globalCompositeOperation = "screen";
        const chromaticGrad = ctx.createLinearGradient(
          0,
          0,
          LOUPE_SIZE,
          LOUPE_SIZE
        );
        chromaticGrad.addColorStop(0, "rgba(228, 178, 118, 0.34)");
        chromaticGrad.addColorStop(0.32, "rgba(201, 42, 86, 0.14)");
        chromaticGrad.addColorStop(0.68, "rgba(61, 245, 212, 0.24)");
        chromaticGrad.addColorStop(1, "rgba(86, 175, 255, 0.28)");
        ctx.fillStyle = chromaticGrad;
        ctx.fillRect(0, 0, LOUPE_SIZE, LOUPE_SIZE);
        ctx.restore();
      }

      // 3. Internal brushed-titanium housing barrel vignette
      const innerShadow = ctx.createRadialGradient(
        LOUPE_RADIUS,
        LOUPE_RADIUS,
        LOUPE_RADIUS * 0.65,
        LOUPE_RADIUS,
        LOUPE_RADIUS,
        LOUPE_RADIUS - 1
      );
      innerShadow.addColorStop(0, "rgba(8, 7, 9, 0)");
      innerShadow.addColorStop(0.84, "rgba(8, 7, 9, 0.18)");
      innerShadow.addColorStop(1, "rgba(8, 7, 9, 0.8)");
      ctx.fillStyle = innerShadow;
      ctx.fillRect(0, 0, LOUPE_SIZE, LOUPE_SIZE);

      // 4. Curved sapphire anti-reflective specular crescent (shifts softly with velocity)
      const glintShiftX = Math.max(-12, Math.min(12, velX * 0.45));
      const glintShiftY = Math.max(-12, Math.min(12, velY * 0.45));
      const specular = ctx.createRadialGradient(
        LOUPE_RADIUS * 0.56 + glintShiftX,
        LOUPE_RADIUS * 0.4 + glintShiftY,
        4,
        LOUPE_RADIUS * 0.65 + glintShiftX,
        LOUPE_RADIUS * 0.52 + glintShiftY,
        LOUPE_RADIUS * 0.92
      );
      specular.addColorStop(0, "rgba(244, 239, 230, 0.22)");
      specular.addColorStop(0.28, "rgba(244, 239, 230, 0.055)");
      specular.addColorStop(0.62, "rgba(61, 245, 212, 0.025)");
      specular.addColorStop(1, "rgba(244, 239, 230, 0)");
      ctx.fillStyle = specular;
      ctx.fillRect(0, 0, LOUPE_SIZE, LOUPE_SIZE);

      // 5. Engraved micrometer perimeter ticks & minimal open crosshair
      ctx.strokeStyle = "rgba(244, 239, 230, 0.34)";
      ctx.lineWidth = 0.85;
      for (let deg = 0; deg < 360; deg += 15) {
        const rad = (deg * Math.PI) / 180;
        const major = deg % 45 === 0;
        const r1 = major ? LOUPE_RADIUS - 17 : LOUPE_RADIUS - 11;
        const r2 = LOUPE_RADIUS - 6;
        ctx.beginPath();
        ctx.moveTo(
          LOUPE_RADIUS + Math.cos(rad) * r1,
          LOUPE_RADIUS + Math.sin(rad) * r1
        );
        ctx.lineTo(
          LOUPE_RADIUS + Math.cos(rad) * r2,
          LOUPE_RADIUS + Math.sin(rad) * r2
        );
        ctx.stroke();
      }

      ctx.strokeStyle = "rgba(228, 203, 152, 0.45)";
      ctx.lineWidth = 0.75;
      const gap = 18;
      const arm = 38;
      ctx.beginPath();
      ctx.moveTo(LOUPE_RADIUS - arm, LOUPE_RADIUS);
      ctx.lineTo(LOUPE_RADIUS - gap, LOUPE_RADIUS);
      ctx.moveTo(LOUPE_RADIUS + gap, LOUPE_RADIUS);
      ctx.lineTo(LOUPE_RADIUS + arm, LOUPE_RADIUS);
      ctx.moveTo(LOUPE_RADIUS, LOUPE_RADIUS - arm);
      ctx.lineTo(LOUPE_RADIUS, LOUPE_RADIUS - gap);
      ctx.moveTo(LOUPE_RADIUS, LOUPE_RADIUS + gap);
      ctx.lineTo(LOUPE_RADIUS, LOUPE_RADIUS + arm);
      ctx.stroke();

      ctx.beginPath();
      ctx.strokeStyle = "rgba(61, 245, 212, 0.28)";
      ctx.arc(LOUPE_RADIUS, LOUPE_RADIUS, gap, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(34, now - lastTime) / 16.666;
      lastTime = now;

      const s = animStateRef.current;
      const m = s.metrics;

      if (s.autoOrbit && !prefersReducedMotion) {
        s.orbitPhase += 0.004 * dt;
        const total = LOUPE_HOTSPOTS.length;
        const scaled = ((s.orbitPhase % total) + total) % total;
        const idx = Math.floor(scaled);
        const frac = scaled - idx;
        const glide = frac < 0.54 ? 0 : (frac - 0.54) / 0.46;
        const eased =
          glide < 0.5
            ? 4 * glide * glide * glide
            : 1 - Math.pow(-2 * glide + 2, 3) / 2;

        const cur = LOUPE_HOTSPOTS[idx];
        const next = LOUPE_HOTSPOTS[(idx + 1) % total];
        const u = cur.u + (next.u - cur.u) * eased;
        const v = cur.v + (next.v - cur.v) * eased;

        const microX = Math.cos(now * 0.0015) * 9;
        const microY = Math.sin(now * 0.002) * 7;

        s.tx = m.ox + u * m.rw + microX;
        s.ty = m.oy + v * m.rh + microY;
      }

      const pad = 28;
      const clampedTx = Math.max(pad, Math.min(m.cw - pad, s.tx));
      const clampedTy = Math.max(pad, Math.min(m.ch - pad, s.ty));

      // Tactile spring-damped tracking
      const stiffness = 0.155 * dt;
      const damping = Math.pow(0.73, dt);
      s.vx = (s.vx + (clampedTx - s.x) * stiffness) * damping;
      s.vy = (s.vy + (clampedTy - s.y) * stiffness) * damping;
      s.x += s.vx;
      s.y += s.vy;

      if (loupeHousingRef.current) {
        loupeHousingRef.current.style.transform = `translate3d(${(
          s.x - LOUPE_RADIUS
        ).toFixed(2)}px, ${(s.y - LOUPE_RADIUS).toFixed(2)}px, 0)`;
      }

      if (bevelRingRef.current) {
        const angle = (s.x * 0.22 + s.y * 0.14) % 360;
        bevelRingRef.current.style.transform = `rotate(${angle.toFixed(1)}deg)`;
      }

      // Snap bottom-left specimen HUD to nearest movement zone
      let closest: LoupeHotspot = LOUPE_HOTSPOTS[0];
      let minDistSq = Infinity;
      for (const spot of LOUPE_HOTSPOTS) {
        const sx = m.ox + spot.u * m.rw;
        const sy = m.oy + spot.v * m.rh;
        const dx = s.x - sx;
        const dy = s.y - sy;
        const distSq = dx * dx + dy * dy;
        if (distSq < minDistSq) {
          minDistSq = distSq;
          closest = spot;
        }
      }

      if (closest.id !== s.activeId) {
        s.activeId = closest.id;
        setActiveHotspot(closest);
      }

      drawOpticalLens(s.x, s.y, s.vx, s.vy, m);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handlePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    if (animStateRef.current.autoOrbit) {
      setAutoOrbit(false);
      animStateRef.current.autoOrbit = false;
    }
    animStateRef.current.tx = x;
    animStateRef.current.ty = y;
  };

  const focusLandmark = (spot: LoupeHotspot) => {
    const m = animStateRef.current.metrics;
    setAutoOrbit(false);
    animStateRef.current.autoOrbit = false;
    animStateRef.current.tx = m.ox + spot.u * m.rw;
    animStateRef.current.ty = m.oy + spot.v * m.rh;
    animStateRef.current.activeId = spot.id;
    setActiveHotspot(spot);
  };

  const accentDotClass =
    activeHotspot.accent === "ruby"
      ? "bg-ruby shadow-[0_0_10px_rgba(201,42,86,0.9)]"
      : activeHotspot.accent === "lume"
        ? "bg-lume shadow-[0_0_10px_rgba(61,245,212,0.9)]"
        : "bg-champagne shadow-[0_0_10px_rgba(200,168,107,0.9)]";

  return (
    <section
      id="loupe"
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerMove}
      aria-label="Act II — Full-Bleed 2.4x Sapphire Optical Loupe Inspection"
      className="relative z-20 h-screen min-h-[680px] w-full touch-pan-y overflow-hidden border-t border-ivory/8 bg-obsidian select-none lg:cursor-none"
    >
      {/* FULL-BLEED 100vw Edge-to-Edge Macro Movement Plate */}
      <Image
        src="/art/watch-gears.jpg"
        alt="Edge-to-edge macro view of Calibre 09 golden gear train, flying tourbillon balance wheel, synthetic crimson ruby bearings, and Côtes de Genève bridges"
        fill
        sizes="100vw"
        className="object-cover"
        priority={false}
      />

      {/* Quiet Museum Peripheral Scrim so floating glass HUD reads effortlessly */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-obsidian/58 via-transparent via-[24%] to-obsidian/78"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 shadow-[inset_0_0_120px_rgba(8,7,9,0.58)]"
      />

      {/* Clickable Reticle Landmarks on the 4 Horological Zones */}
      {LOUPE_HOTSPOTS.map((spot) => {
        const pos = hotspotPositions[spot.id];
        if (!pos) return null;
        const isSelected = activeHotspot.id === spot.id;
        return (
          <button
            key={spot.id}
            type="button"
            aria-label={`Inspect ${spot.name}`}
            onPointerMove={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              focusLandmark(spot);
            }}
            style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
            className="group absolute z-10 -translate-x-1/2 -translate-y-1/2 cursor-pointer p-3.5"
          >
            <span
              className={`relative flex h-3.5 w-3.5 items-center justify-center rounded-full border transition-all duration-300 ${
                isSelected
                  ? "scale-110 border-lume bg-lume/30 shadow-[0_0_18px_rgba(61,245,212,0.85)]"
                  : "border-ivory/75 bg-obsidian/65 group-hover:border-champagne"
              }`}
            >
              <span
                className={`animate-beacon absolute inset-0 rounded-full border ${
                  isSelected ? "border-lume" : "border-champagne/70"
                }`}
              />
              <span className="h-1.5 w-1.5 rounded-full bg-ivory" />
            </span>
          </button>
        );
      })}

      {/* 230px Brushed-Titanium 2.4x Sapphire Optical Loupe */}
      <div
        ref={loupeHousingRef}
        aria-hidden="true"
        style={{ width: `${LOUPE_SIZE}px`, height: `${LOUPE_SIZE}px` }}
        className="pointer-events-none absolute top-0 left-0 z-20 will-change-transform"
      >
        <div className="absolute -inset-2.5 rounded-full bg-black/60 blur-xl" />

        <div className="relative h-full w-full rounded-full p-[7px] shadow-[0_22px_52px_rgba(0,0,0,0.84),inset_0_1px_1px_rgba(255,255,255,0.28)]">
          {/* Rotating Brushed-Titanium Specular Bezel */}
          <div
            ref={bevelRingRef}
            style={{
              background:
                "conic-gradient(from 0deg, #27262B 0deg, #A3A7B0 54deg, #3A3940 112deg, #E4CB98 174deg, #232227 232deg, #8E929D 300deg, #27262B 360deg)",
            }}
            className="absolute inset-0 rounded-full"
          />

          {/* Inner Sapphire Chamfer Collar */}
          <div className="relative h-full w-full overflow-hidden rounded-full border border-ivory/25 bg-obsidian shadow-[inset_0_0_14px_rgba(0,0,0,0.92)]">
            <canvas ref={lensCanvasRef} className="h-full w-full rounded-full" />
          </div>

          <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-ivory/18 bg-obsidian/92 px-2.5 py-0.5 font-mono text-[9px] tracking-[0.22em] whitespace-nowrap text-champagne-light uppercase shadow-lg">
            {zoomFactor.toFixed(1)}× · {lensFilter === "uv" ? "UV LUME" : lensFilter === "gold" ? "POLARIZED" : "SAPPHIRE"}
          </div>
        </div>
      </div>

      {/* TOP-LEFT FLOATING GLASS HUD: Chapter Label + Interactive Zoom & Lens Filter Bench */}
      <div
        onPointerMove={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className="pointer-events-auto absolute top-20 left-5 z-30 flex flex-wrap items-center gap-2 sm:top-24 sm:left-10"
      >
        <div className="inline-flex items-center gap-2.5 rounded-full border border-ivory/12 bg-obsidian/65 px-4 py-2 backdrop-blur-xl">
          <span className="font-mono text-[10px] tracking-[0.26em] text-champagne-light uppercase">
            02 · Optical Bench
          </span>
          <span aria-hidden="true" className="h-3 w-px bg-ivory/15" />
          <div className="flex items-center gap-1" role="group" aria-label="Optical magnification">
            {ZOOM_STEPS.map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setZoomFactor(z)}
                className={`cursor-pointer rounded-full px-2 py-0.5 font-mono text-[9.5px] tracking-[0.14em] transition-all ${
                  zoomFactor === z
                    ? "bg-champagne text-obsidian font-semibold"
                    : "text-stone hover:text-ivory"
                }`}
              >
                {z.toFixed(1)}×
              </button>
            ))}
          </div>
          <span aria-hidden="true" className="hidden h-3 w-px bg-ivory/15 sm:block" />
          <div className="hidden items-center gap-1 sm:flex" role="group" aria-label="Optical lens filter">
            {LENS_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setLensFilter(f.id)}
                className={`cursor-pointer rounded-full px-2 py-0.5 font-mono text-[9.5px] tracking-[0.16em] uppercase transition-all ${
                  lensFilter === f.id
                    ? f.id === "uv"
                      ? "bg-lume/20 text-lume border border-lume/40"
                      : "bg-ivory/14 text-ivory"
                    : "text-stone hover:text-ivory"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* BOTTOM-LEFT FLOATING HUD: Whisper-Clean Auto-Snapping Specimen Info & Zone Selectors */}
      <div
        onPointerMove={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className="pointer-events-auto absolute bottom-6 left-5 z-30 max-w-[460px] pr-24 sm:bottom-9 sm:left-10 sm:pr-0"
      >
        {/* Clickable Zone Index Rail */}
        <div className="mb-3 flex items-center gap-2">
          {LOUPE_HOTSPOTS.map((spot) => {
            const isSelected = activeHotspot.id === spot.id;
            return (
              <button
                key={spot.id}
                type="button"
                onClick={() => focusLandmark(spot)}
                className={`cursor-pointer rounded-full border px-2.5 py-1 font-mono text-[9.5px] tracking-[0.18em] backdrop-blur-md transition-all duration-300 ${
                  isSelected
                    ? "border-champagne/60 bg-obsidian/80 text-ivory"
                    : "border-ivory/12 bg-obsidian/42 text-stone/80 hover:border-ivory/35 hover:text-ivory"
                }`}
              >
                {spot.index}
              </button>
            );
          })}
          <span className="ml-1.5 hidden font-mono text-[9.5px] tracking-[0.18em] text-ivory/70 tabular-nums sm:inline">
            {activeHotspot.metricValue}
          </span>
        </div>

        {/* Whisper-Clean Specimen Title & Single-Line Craft Note */}
        <div className="flex items-center gap-2.5">
          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${accentDotClass}`} />
          <h2 className="font-display text-2xl leading-tight font-light tracking-[0.02em] text-ivory drop-shadow-[0_2px_14px_rgba(0,0,0,0.85)] sm:text-3xl">
            {activeHotspot.name}
          </h2>
        </div>

        <p className="mt-1.5 text-xs leading-relaxed font-light text-ivory/82 drop-shadow-[0_2px_12px_rgba(0,0,0,0.92)] sm:text-[13px]">
          {activeHotspot.craftNote}
        </p>
      </div>

      {/* BOTTOM-RIGHT FLOATING PILL: Auto-Orbit / Manual Toggle */}
      <button
        type="button"
        onPointerMove={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => setAutoOrbit((prev) => !prev)}
        className={`pointer-events-auto absolute right-5 bottom-6 z-30 inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 font-mono text-[10px] tracking-[0.2em] uppercase backdrop-blur-xl transition-all duration-300 sm:right-10 sm:bottom-9 ${
          autoOrbit
            ? "border-lume/45 bg-obsidian/68 text-lume"
            : "border-ivory/16 bg-obsidian/62 text-stone hover:border-ivory/35 hover:text-ivory"
        }`}
      >
        <Orbit
          className={`h-3 w-3 ${autoOrbit ? "animate-spin" : ""}`}
          style={{ animationDuration: "8s" }}
        />
        <span>{autoOrbit ? "Auto-Orbit" : "Manual"}</span>
      </button>
    </section>
  );
}
