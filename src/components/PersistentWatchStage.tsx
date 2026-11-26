"use client";

import { useEffect, useRef } from "react";
import type { CaseFinishId } from "@/lib/horologyData";
import { scrollStore } from "@/lib/scrollState";

interface PersistentWatchStageProps {
  selectedFinishId: CaseFinishId;
  manualDisintegration: number; // 0..1 controlled by Hero/Finale Vernier Scrubber
}

interface MicroDebrisItem {
  id: string;
  kind: "gear" | "ruby" | "screw" | "spring";
  size: number;
  // Scatter vector at full disintegration (vw, vh, px Z)
  vx: number;
  vy: number;
  vz: number;
  // Local starting offset inside watch before bursting out (%)
  ox: number;
  oy: number;
  spinSpeed: number;
  tiltX: number;
  tiltY: number;
  teeth?: number;
}

const MICRO_DEBRIS: readonly MicroDebrisItem[] = [
  { id: "g1", kind: "gear", size: 84, vx: -34, vy: -24, vz: 210, ox: -14, oy: 12, spinSpeed: 28, tiltX: 28, tiltY: -36, teeth: 14 },
  { id: "g2", kind: "gear", size: 68, vx: 29, vy: -26, vz: 160, ox: 12, oy: -10, spinSpeed: -36, tiltX: -22, tiltY: 30, teeth: 12 },
  { id: "g3", kind: "gear", size: 96, vx: -28, vy: 28, vz: -120, ox: -6, oy: 18, spinSpeed: 19, tiltX: 35, tiltY: 22, teeth: 16 },
  { id: "g4", kind: "gear", size: 58, vx: 36, vy: 22, vz: 140, ox: 14, oy: 14, spinSpeed: -48, tiltX: -30, tiltY: -24, teeth: 10 },
  { id: "g5", kind: "gear", size: 50, vx: -12, vy: -34, vz: 250, ox: 2, oy: -18, spinSpeed: 54, tiltX: 18, tiltY: -40, teeth: 10 },
  { id: "g6", kind: "gear", size: 74, vx: 18, vy: 32, vz: -190, ox: -10, oy: -6, spinSpeed: -24, tiltX: -40, tiltY: 18, teeth: 14 },
  { id: "r1", kind: "ruby", size: 22, vx: -38, vy: -8, vz: 280, ox: -12, oy: 6, spinSpeed: 40, tiltX: 14, tiltY: -20 },
  { id: "r2", kind: "ruby", size: 18, vx: 24, vy: -14, vz: 230, ox: 10, oy: -14, spinSpeed: -35, tiltX: -18, tiltY: 24 },
  { id: "r3", kind: "ruby", size: 24, vx: -18, vy: 34, vz: 185, ox: 0, oy: 20, spinSpeed: 30, tiltX: 25, tiltY: 15 },
  { id: "r4", kind: "ruby", size: 16, vx: 32, vy: 12, vz: 290, ox: 8, oy: 8, spinSpeed: -44, tiltX: -20, tiltY: -32 },
  { id: "s1", kind: "screw", size: 20, vx: -40, vy: 14, vz: 260, ox: -18, oy: -12, spinSpeed: 65, tiltX: 32, tiltY: -28 },
  { id: "s2", kind: "screw", size: 18, vx: 40, vy: -18, vz: 220, ox: 18, oy: -16, spinSpeed: -60, tiltX: -26, tiltY: 36 },
  { id: "s3", kind: "screw", size: 22, vx: -22, vy: -32, vz: 190, ox: -8, oy: -20, spinSpeed: 52, tiltX: 22, tiltY: 42 },
  { id: "s4", kind: "screw", size: 18, vx: 26, vy: 30, vz: 245, ox: 16, oy: 18, spinSpeed: -55, tiltX: -34, tiltY: -22 },
  { id: "s5", kind: "screw", size: 16, vx: 8, vy: -36, vz: 300, ox: 6, oy: -8, spinSpeed: 72, tiltX: 40, tiltY: -14 },
  { id: "s6", kind: "screw", size: 18, vx: -32, vy: 24, vz: 150, ox: -16, oy: 16, spinSpeed: -48, tiltX: -18, tiltY: 28 },
  { id: "sp1", kind: "spring", size: 72, vx: -16, vy: 20, vz: 270, ox: 0, oy: 16, spinSpeed: 22, tiltX: 24, tiltY: -34 },
  { id: "sp2", kind: "spring", size: 58, vx: 22, vy: -22, vz: 210, ox: 0, oy: -16, spinSpeed: -26, tiltX: -28, tiltY: 26 },
];

function buildGearPath(teeth: number, outerR: number, innerR: number): string {
  const step = (Math.PI * 2) / teeth;
  let d = "";
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.18;
    const a2 = a0 + step * 0.45;
    const a3 = a0 + step * 0.63;
    const pts = [
      [50 + Math.cos(a0) * innerR, 50 + Math.sin(a0) * innerR],
      [50 + Math.cos(a1) * outerR, 50 + Math.sin(a1) * outerR],
      [50 + Math.cos(a2) * outerR, 50 + Math.sin(a2) * outerR],
      [50 + Math.cos(a3) * innerR, 50 + Math.sin(a3) * innerR],
    ];
    d +=
      (i === 0 ? `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}` : ` L ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`) +
      ` L ${pts[1][0].toFixed(1)} ${pts[1][1].toFixed(1)} L ${pts[2][0].toFixed(1)} ${pts[2][1].toFixed(1)} L ${pts[3][0].toFixed(1)} ${pts[3][1].toFixed(1)}`;
  }
  return d + " Z";
}

function buildSpiralPath(): string {
  let d = "";
  const turns = 3.2;
  const steps = 90;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = t * turns * Math.PI * 2;
    const r = 10 + t * 34;
    const x = 50 + Math.cos(a) * r;
    const y = 50 + Math.sin(a) * r;
    d += i === 0 ? `M ${x.toFixed(1)} ${y.toFixed(1)}` : ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}

const SPIRAL_PATH = buildSpiralPath();

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

const FINISH_FILTERS: Record<CaseFinishId, string> = {
  titanium: "contrast(1.06) brightness(1.04)",
  rosegold: "sepia(0.42) saturate(1.36) hue-rotate(-15deg) brightness(1.05)",
  carbon: "saturate(0.28) contrast(1.22) brightness(0.76)",
};

/**
 * Bold 24-Piece Disintegrating, Grab-to-Orbit, Cursor-Magnetic 3D Watch Choreography Engine.
 *
 * - Opens on load assembling cleanly onto the RIGHT side, angled boldly looking LEFT (rotateY -27deg).
 * - Scroll down out of Hero: splits into 6 major structural planes + 18 spinning golden gears,
 *   crimson rubies, blued screws & springs -> violently DISINTEGRATES across the entire viewport
 *   as Scene 2 (#loupe) sweeps in.
 * - Mid-page Lenis background: subtle disintegrated cloud drifts behind the Swiss Certificate.
 * - Finale (OPPOSITE / LEFT side): All 24 pieces swarm back from the void and REINTEGRATE
 *   into the bold sealed watch — now facing the OPPOSITE direction (rotateY +27deg looking RIGHT!).
 * - Direct Interactivity: Drag anywhere on the watch to orbit freely in 3D, scrub the Vernier
 *   Disintegration Slider to tear apart/reassemble all 24 parts by hand, and stir floating parts
 *   with cursor-magnetic spring repulsion!
 */
export function PersistentWatchStage({
  selectedFinishId,
  manualDisintegration,
}: PersistentWatchStageProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<HTMLDivElement | null>(null);
  const auraRef = useRef<HTMLDivElement | null>(null);
  const lockFlashRef = useRef<HTMLDivElement | null>(null);
  const calloutGroupRef = useRef<HTMLDivElement | null>(null);

  const layerCasebackRef = useRef<HTMLDivElement | null>(null);
  const layerMovementRef = useRef<HTMLDivElement | null>(null);
  const layerCrownRef = useRef<HTMLDivElement | null>(null);
  const layerChapterRef = useRef<HTMLDivElement | null>(null);
  const layerBezelRef = useRef<HTMLDivElement | null>(null);
  const layerHandsRef = useRef<HTMLDivElement | null>(null);
  const layerSapphireRef = useRef<HTMLDivElement | null>(null);
  const sapphireGlintRef = useRef<HTMLDivElement | null>(null);

  const debrisRefs = useRef<(HTMLDivElement | null)[]>([]);

  const sweepHandRef = useRef<SVGGElement | null>(null);
  const minuteHandRef = useRef<SVGGElement | null>(null);
  const hourHandRef = useRef<SVGGElement | null>(null);
  const tourbillonRingRef = useRef<SVGGElement | null>(null);

  const manualExpRef = useRef(manualDisintegration);
  useEffect(() => {
    manualExpRef.current = manualDisintegration;
  }, [manualDisintegration]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    // Cursor position + direct Grab-to-Orbit 3D interaction state!
    const pointer = {
      tx: 0,
      ty: 0,
      cx: 0,
      cy: 0,
      px: -9999,
      py: -9999,
      dragging: false,
      lastX: 0,
      lastY: 0,
      orbitYawTarget: 0,
      orbitPitchTarget: 0,
      orbitYaw: 0,
      orbitPitch: 0,
    };

    const isInteractiveElement = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      return Boolean(
        target.closest("button, a, input, textarea, select, [role='slider'], [role='radio'], [data-no-orbit]")
      );
    };

    const onPointerDown = (e: PointerEvent) => {
      if (isInteractiveElement(e.target)) return;
      // Allow direct drag-to-orbit whenever watch is prominently visible (Hero or Finale)
      const rootOpacity = rootRef.current
        ? Number(rootRef.current.style.opacity || "1")
        : 1;
      if (rootOpacity < 0.55) return;
      pointer.dragging = true;
      pointer.lastX = e.clientX;
      pointer.lastY = e.clientY;
      document.body.style.cursor = "grabbing";
    };

    const onPointerMove = (e: PointerEvent) => {
      const vw = window.innerWidth || 1440;
      const vh = window.innerHeight || 900;
      pointer.px = e.clientX;
      pointer.py = e.clientY;
      pointer.tx = (e.clientX / vw - 0.5) * 2;
      pointer.ty = (e.clientY / vh - 0.5) * 2;

      if (pointer.dragging) {
        const dx = e.clientX - pointer.lastX;
        const dy = e.clientY - pointer.lastY;
        pointer.lastX = e.clientX;
        pointer.lastY = e.clientY;
        pointer.orbitYawTarget = clamp(pointer.orbitYawTarget + dx * 0.42, -58, 58);
        pointer.orbitPitchTarget = clamp(pointer.orbitPitchTarget - dy * 0.34, -32, 32);
      }
    };

    const onPointerUp = () => {
      if (!pointer.dragging) return;
      pointer.dragging = false;
      document.body.style.cursor = "";
    };

    const onPointerLeave = () => {
      pointer.tx = 0;
      pointer.ty = 0;
      pointer.px = -9999;
      pointer.py = -9999;
      if (pointer.dragging) {
        pointer.dragging = false;
        document.body.style.cursor = "";
      }
    };

    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointerleave", onPointerLeave, { passive: true });

    // Load-in assembly: pieces start separated (0.95) and lock onto RIGHT side looking LEFT (-27deg)
    const mountTime = performance.now();
    const INTRO_DELAY_MS = 160;
    const INTRO_DURATION_MS = 1520;
    let introLockFlashed = false;
    let finaleLockFlashed = false;

    const smooth = {
      split: prefersReducedMotion ? 0 : 0.95,
      disintegrate: 0,
      posX: 20,
      posY: 0,
      rotY: -27,
      rotX: 6,
      scale: 1,
      opacity: 1,
      lockFlashAlpha: 0,
    };

    let anchors = {
      heroHeight: 1700,
      loupeTop: 1700,
      certTop: 4200,
      finaleTop: 5200,
      finaleStageH: 1500,
    };

    const measureAnchors = () => {
      const vh = window.innerHeight || 900;
      const heroEl = document.getElementById("hero");
      const loupeEl = document.getElementById("loupe");
      const certEl = document.getElementById("certificate");
      const finaleEl = document.getElementById("finale-stage");

      const absTop = (el: HTMLElement | null, fallback: number) =>
        el ? el.getBoundingClientRect().top + window.scrollY : fallback;

      anchors = {
        heroHeight: heroEl ? heroEl.offsetHeight : vh * 1.9,
        loupeTop: absTop(loupeEl, vh * 1.9),
        certTop: absTop(certEl, vh * 4.5),
        finaleTop: absTop(finaleEl, vh * 5.6),
        finaleStageH: finaleEl ? finaleEl.offsetHeight : vh * 1.75,
      };
    };

    measureAnchors();
    const ro = new ResizeObserver(measureAnchors);
    ro.observe(document.body);
    window.addEventListener("resize", measureAnchors);
    const lateMeasure = window.setTimeout(measureAnchors, 650);

    let rafId = 0;
    let lastTime = performance.now();
    const BEAT_MS = 125; // 28,800 vph

    const tick = (now: number) => {
      const dt = Math.min(34, now - lastTime) / 16.666;
      lastTime = now;
      const ease = 1 - Math.pow(0.85, dt);

      const snap = scrollStore.getSnapshot();
      const scrollY = snap.scrollY;
      const velocity = clamp(snap.velocity, -55, 55);
      const vw = window.innerWidth || 1440;
      const vh = window.innerHeight || 900;
      const isDesktop = vw >= 1024;

      // Damped pointer & spring-back drag orbit
      pointer.cx += (pointer.tx - pointer.cx) * (1 - Math.pow(0.89, dt));
      pointer.cy += (pointer.ty - pointer.cy) * (1 - Math.pow(0.89, dt));

      if (!pointer.dragging) {
        // Gentle elastic spring return toward architectural 3/4 angle after user finishes orbiting
        pointer.orbitYawTarget *= Math.pow(0.94, dt);
        pointer.orbitPitchTarget *= Math.pow(0.94, dt);
      }
      pointer.orbitYaw += (pointer.orbitYawTarget - pointer.orbitYaw) * (1 - Math.pow(0.82, dt));
      pointer.orbitPitch += (pointer.orbitPitchTarget - pointer.orbitPitch) * (1 - Math.pow(0.82, dt));

      // 1. Intro assemble-on-load curve (0.95 -> 0.0)
      let introSplit = 0;
      if (!prefersReducedMotion) {
        const elapsed = now - mountTime - INTRO_DELAY_MS;
        if (elapsed <= 0) {
          introSplit = 0.95;
        } else if (elapsed < INTRO_DURATION_MS) {
          const t = elapsed / INTRO_DURATION_MS;
          introSplit = 0.95 * Math.pow(2, -9.2 * t);
        } else {
          introSplit = 0;
          if (!introLockFlashed && scrollY < 40) {
            introLockFlashed = true;
            smooth.lockFlashAlpha = 0.95;
          }
        }
      }

      // 2. Scroll choreography progress
      const heroScrollSpan = Math.max(300, anchors.heroHeight - vh);
      const heroP = clamp(scrollY / heroScrollSpan, 0, 1);

      const finaleRunway = Math.max(320, anchors.finaleStageH - vh);
      const finaleP = clamp((scrollY - anchors.finaleTop) / (finaleRunway * 0.78), 0, 1);
      const finalePastSticky = Math.max(0, scrollY - (anchors.finaleTop + finaleRunway));

      const inHero = scrollY < anchors.heroHeight + vh * 0.15;
      const nearCert =
        scrollY + vh * 0.9 > anchors.certTop &&
        scrollY < anchors.finaleTop + vh * 0.1;
      const inFinale = scrollY + vh * 0.6 >= anchors.finaleTop;

      const rightX = isDesktop ? 20.5 : 0;
      const leftX = isDesktop ? -20.5 : 0;
      const manual = manualExpRef.current;

      // Key visual axes:
      // - Hero assembled: RIGHT (+20.5vw), boldly angled LOOKING LEFT (rotY = -27deg)!
      // - Mid-Hero scroll: splits sharply (0.04..0.44) -> REALLY DISINTEGRATES (0.40..1.0) into Scene 2!
      // - Finale assembled: LEFT (-20.5vw), boldly angled LOOKING OPPOSITE / RIGHT (rotY = +27deg)!
      let targetSplit = 0;
      let targetDisintegrate = 0;
      let targetX = rightX;
      let targetY = 0;
      let targetRotY = -27;
      let targetRotX = 6;
      let targetScale = isDesktop ? 1.0 : 0.72;
      let targetOpacity = 1;

      if (inHero && !inFinale) {
        const scrollSplit = smoothstep(0.03, 0.42, heroP);
        const scrollDisint = smoothstep(0.36, 0.96, heroP);
        const glideLeft = smoothstep(0.14, 0.92, heroP);
        const fadeIntoScene2 = smoothstep(0.74, 1.0, heroP);

        // Manual Vernier scrubber works right in Hero (0..0.55 = clean split, 0.55..1 = dramatic disintegration!)
        const manualSplit = clamp(manual * 1.55, 0, 1);
        const manualDisint = smoothstep(0.38, 1.0, manual);

        targetSplit = Math.max(introSplit, scrollSplit, manualSplit);
        targetDisintegrate = Math.max(scrollDisint, manualDisint);
        targetX = lerp(rightX, leftX, glideLeft);
        targetY = lerp(0, isDesktop ? -22 : -12, scrollDisint);
        // Starts boldly looking LEFT (-27deg), intensifies tilt as it splits, twists dramatically as it disintegrates
        targetRotY =
          lerp(-27, -44, targetSplit) +
          lerp(0, 62, glideLeft) * scrollDisint +
          velocity * 0.35;
        targetRotX = lerp(6, 18, targetSplit) + targetDisintegrate * 8 - velocity * 0.12;
        targetScale = lerp(isDesktop ? 1.0 : 0.72, isDesktop ? 1.08 : 0.78, scrollSplit) *
          lerp(1, 0.86, fadeIntoScene2);
        targetOpacity = lerp(1, 0.14, fadeIntoScene2);
      } else if (inFinale) {
        const enterOpacity = smoothstep(
          anchors.finaleTop - vh * 0.55,
          anchors.finaleTop + vh * 0.08,
          scrollY
        );
        // Reverse disintegration -> clean split -> completely sealed!
        const scrollRemainingDisint = 1 - smoothstep(0.0, 0.54, finaleP);
        const scrollRemainingSplit = 1 - smoothstep(0.36, 0.92, finaleP);

        const manualSplit = clamp(manual * 1.55, 0, 1);
        const manualDisint = smoothstep(0.38, 1.0, manual);

        targetDisintegrate = Math.max(scrollRemainingDisint, manualDisint);
        targetSplit = Math.max(scrollRemainingSplit, targetDisintegrate, manualSplit);

        if (targetSplit < 0.04 && !finaleLockFlashed) {
          finaleLockFlashed = true;
          smooth.lockFlashAlpha = 0.98;
        } else if (targetSplit > 0.25) {
          finaleLockFlashed = false;
        }

        targetX = leftX;
        targetY = -finalePastSticky;
        // OPPOSITE ORIENTATION: Faces BOLDLY TOWARD THE RIGHT (+27deg) when reintegrated on the left!
        targetRotY =
          lerp(27, 46, targetSplit) +
          targetDisintegrate * 18 +
          velocity * 0.28;
        targetRotX = lerp(6, 16, targetSplit);
        targetScale = lerp(isDesktop ? 0.92 : 0.66, isDesktop ? 1.0 : 0.72, 1 - targetSplit);
        targetOpacity = lerp(0.38, 1, enterOpacity);
      } else {
        // Mid-page Lenis depth field: pieces stay disintegrated in the dark void, emerging gently behind #certificate
        targetSplit = 1;
        targetDisintegrate = 0.88;
        targetX = leftX;
        targetY = Math.sin(now * 0.00075) * 14 - velocity * 1.3;
        targetRotY = 34 + velocity * 0.45;
        targetRotX = 14 + Math.cos(now * 0.00055) * 4;
        targetScale = isDesktop ? 0.88 : 0.64;
        targetOpacity = nearCert ? 0.42 : 0.08;
      }

      // Add cursor hover micro-tilt + user's direct Grab-to-Orbit rotation!
      const pointerWeight = targetOpacity > 0.55 && !prefersReducedMotion ? 1 : 0.25;
      const finalRotY = targetRotY + pointer.cx * 9.5 * pointerWeight + pointer.orbitYaw;
      const finalRotX = targetRotX - pointer.cy * 7.0 * pointerWeight + pointer.orbitPitch;

      smooth.split += (targetSplit - smooth.split) * ease;
      smooth.disintegrate += (targetDisintegrate - smooth.disintegrate) * ease;
      smooth.posX += (targetX - smooth.posX) * ease;
      smooth.posY += (targetY - smooth.posY) * ease;
      smooth.rotY += (finalRotY - smooth.rotY) * ease;
      smooth.rotX += (finalRotX - smooth.rotX) * ease;
      smooth.scale += (targetScale - smooth.scale) * ease;
      smooth.opacity += (targetOpacity - smooth.opacity) * ease;
      smooth.lockFlashAlpha = Math.max(0, smooth.lockFlashAlpha - 0.024 * dt);

      const sp = prefersReducedMotion ? 0 : smooth.split;
      const dis = prefersReducedMotion ? 0 : smooth.disintegrate;

      // Explosion axis mirrors automatically with watch gaze direction:
      // Looking LEFT (Hero, rotY < 0): sapphire separates LEFT-forward (-1), caseback pushes RIGHT-back (+1)
      // Looking RIGHT (Finale, rotY > 0): sapphire separates RIGHT-forward (+1), caseback pushes LEFT-back (-1)
      const axisSign = smooth.rotY <= 0 ? -1 : 1;

      // Cursor-magnetic repulsion helper for floating disintegrated planes!
      const rigCenterX = vw * 0.5 + (smooth.posX / 100) * vw;
      const rigCenterY = vh * 0.5 + smooth.posY;
      const cursorRepel = (baseX: number, baseY: number, strength: number) => {
        if (sp < 0.15 || pointer.px < 0 || pointer.dragging) return { rx: 0, ry: 0 };
        const worldX = rigCenterX + baseX;
        const worldY = rigCenterY + baseY;
        const ddx = worldX - pointer.px;
        const ddy = worldY - pointer.py;
        const d = Math.hypot(ddx, ddy);
        const radius = 250;
        if (d > radius || d < 1) return { rx: 0, ry: 0 };
        const push = Math.pow(1 - d / radius, 2) * strength * sp;
        return { rx: (ddx / d) * push, ry: (ddy / d) * push };
      };

      if (rootRef.current) {
        rootRef.current.style.opacity = smooth.opacity.toFixed(3);
      }

      if (rigRef.current) {
        rigRef.current.style.transform = `translate3d(${smooth.posX.toFixed(
          2
        )}vw, ${smooth.posY.toFixed(1)}px, 0) scale(${smooth.scale.toFixed(
          3
        )}) perspective(1450px) rotateY(${smooth.rotY.toFixed(
          2
        )}deg) rotateX(${smooth.rotX.toFixed(2)}deg)`;
      }

      // Layer separation scales dramatically from clean Horological Split (sp) -> Full Viewport Disintegration (dis)!
      const splitX = isDesktop ? 148 : 80;
      const splitY = isDesktop ? 32 : 18;
      const splitZ = isDesktop ? 175 : 95;

      // 1. Exhibition Titanium Caseback (deepest rear -> scatters down-right/back on disintegration)
      if (layerCasebackRef.current) {
        const bx = axisSign * -0.95 * sp * splitX - axisSign * dis * vw * 0.18;
        const by = 0.85 * sp * splitY + dis * vh * 0.22;
        const bz = -0.95 * sp * splitZ - dis * 240;
        const { rx, ry } = cursorRepel(bx, by, 52);
        layerCasebackRef.current.style.transform = `translate3d(${(bx + rx).toFixed(1)}px, ${(
          by + ry
        ).toFixed(1)}px, ${bz.toFixed(1)}px) rotateZ(${(-sp * 16 - dis * 36).toFixed(
          1
        )}deg) rotateY(${(dis * 32).toFixed(1)}deg)`;
        layerCasebackRef.current.style.opacity = (0.35 + sp * 0.65 - dis * 0.28).toFixed(3);
      }

      // 2. Calibre C09-M Golden Skeleton Movement Core
      if (layerMovementRef.current) {
        const bx = axisSign * -0.32 * sp * splitX + axisSign * dis * vw * 0.08;
        const by = 0.25 * sp * splitY + dis * vh * 0.11;
        const bz = -0.35 * sp * splitZ - dis * 110;
        const { rx, ry } = cursorRepel(bx, by, 44);
        layerMovementRef.current.style.transform = `translate3d(${(bx + rx).toFixed(1)}px, ${(
          by + ry
        ).toFixed(1)}px, ${bz.toFixed(1)}px) rotateZ(${(dis * 28).toFixed(1)}deg)`;
      }

      // 3. Independent Lateral Knurled Crown & Machined Winding Stem (shoots out right + tumbles!)
      if (layerCrownRef.current) {
        const bx = (isDesktop ? 120 : 62) * sp + dis * vw * 0.24;
        const by = -dis * vh * 0.14;
        const bz = 0.1 * sp * splitZ + dis * 90;
        const { rx, ry } = cursorRepel(bx, by, 68);
        layerCrownRef.current.style.transform = `translate3d(${(bx + rx).toFixed(1)}px, ${(
          by + ry
        ).toFixed(1)}px, ${bz.toFixed(1)}px) rotateZ(${(dis * 44).toFixed(1)}deg)`;
      }

      // 4. Suspended Minute Chapter Ring & 12 Polished Indices
      if (layerChapterRef.current) {
        const bx = axisSign * 0.28 * sp * splitX - axisSign * dis * vw * 0.14;
        const by = -0.22 * sp * splitY - dis * vh * 0.24;
        const bz = 0.28 * sp * splitZ + dis * 130;
        const { rx, ry } = cursorRepel(bx, by, 58);
        layerChapterRef.current.style.transform = `translate3d(${(bx + rx).toFixed(1)}px, ${(
          by + ry
        ).toFixed(1)}px, ${bz.toFixed(1)}px) rotateZ(${(-dis * 48).toFixed(
          1
        )}deg) rotateX(${(dis * 26).toFixed(1)}deg)`;
      }

      // 5. Bold Hollow Brushed Grade-5 Titanium Bezel, Stacked 3D Flank & Alligator Strap
      if (layerBezelRef.current) {
        const bx = axisSign * 0.72 * sp * splitX + axisSign * dis * vw * 0.22;
        const by = -0.58 * sp * splitY + dis * vh * 0.16;
        const bz = 0.68 * sp * splitZ + dis * 175;
        const { rx, ry } = cursorRepel(bx, by, 52);
        layerBezelRef.current.style.transform = `translate3d(${(bx + rx).toFixed(1)}px, ${(
          by + ry
        ).toFixed(1)}px, ${bz.toFixed(1)}px) rotateZ(${(dis * 22).toFixed(
          1
        )}deg) rotateY(${(-dis * 28).toFixed(1)}deg)`;
      }

      // 6. Live Heat-Blued Steel Mechanical Hands Plane
      if (layerHandsRef.current) {
        const bx = axisSign * 1.02 * sp * splitX + axisSign * dis * vw * 0.12;
        const by = -0.78 * sp * splitY - dis * vh * 0.18;
        const bz = 0.96 * sp * splitZ + dis * 220;
        const { rx, ry } = cursorRepel(bx, by, 65);
        layerHandsRef.current.style.transform = `translate3d(${(bx + rx).toFixed(1)}px, ${(
          by + ry
        ).toFixed(1)}px, ${bz.toFixed(1)}px) rotateZ(${(dis * 35).toFixed(1)}deg)`;
      }

      // 7. Domed Prismatic Optical Sapphire Crystal (rockets dramatically forward & upper-side!)
      if (layerSapphireRef.current) {
        const bx = axisSign * 1.44 * sp * splitX + axisSign * dis * vw * 0.30;
        const by = -1.0 * sp * splitY - dis * vh * 0.20;
        const bz = 1.38 * sp * splitZ + dis * 310;
        const { rx, ry } = cursorRepel(bx, by, 72);
        layerSapphireRef.current.style.transform = `translate3d(${(bx + rx).toFixed(1)}px, ${(
          by + ry
        ).toFixed(1)}px, ${bz.toFixed(1)}px) scale(${(1 + sp * 0.05 + dis * 0.08).toFixed(
          3
        )}) rotateZ(${(-dis * 34).toFixed(1)}deg)`;
      }

      // 8. 18 INDIVIDUAL HOROLOGICAL MICRO-DEBRIS PIECES (Golden Spur Gears, Crimson Rubies, Blued Screws, Springs!)
      const debrisPower = clamp(sp * 0.45 + dis * 0.85, 0, 1.15);
      const debrisVis = smoothstep(0.08, 0.34, sp + dis * 0.6);
      const secNow = now * 0.001;

      for (let i = 0; i < MICRO_DEBRIS.length; i++) {
        const el = debrisRefs.current[i];
        if (!el) continue;
        const item = MICRO_DEBRIS[i];

        if (debrisVis < 0.01) {
          el.style.opacity = "0";
          continue;
        }

        const scatterX = (item.vx / 100) * vw * debrisPower * (axisSign * -1);
        const scatterY = (item.vy / 100) * vh * debrisPower;
        const scatterZ = item.vz * debrisPower;
        const { rx, ry } = cursorRepel(scatterX, scatterY, 85);
        const spin = secNow * item.spinSpeed + dis * item.spinSpeed * 2.4;

        el.style.opacity = (debrisVis * (1 - dis * 0.18)).toFixed(3);
        el.style.transform = `translate3d(${(scatterX + rx).toFixed(1)}px, ${(
          scatterY + ry
        ).toFixed(1)}px, ${scatterZ.toFixed(1)}px) rotateX(${(
          item.tiltX * debrisPower
        ).toFixed(1)}deg) rotateY(${(item.tiltY * debrisPower).toFixed(
          1
        )}deg) rotateZ(${spin.toFixed(1)}deg) scale(${(
          0.35 + debrisVis * 0.72
        ).toFixed(3)})`;
      }

      // Show clean hairline part callouts when mid-split (0.28..0.85) so user sees exact craftsmanship
      if (calloutGroupRef.current) {
        const calloutAlpha =
          smoothstep(0.24, 0.46, sp) * (1 - smoothstep(0.45, 0.82, dis));
        calloutGroupRef.current.style.opacity = calloutAlpha.toFixed(3);
      }

      // Cursor-reactive sapphire dome crescent sheen
      if (sapphireGlintRef.current) {
        const gx = 32 + pointer.cx * 22 + pointer.orbitYaw * 0.35;
        const gy = 26 + pointer.cy * 16 - pointer.orbitPitch * 0.35;
        sapphireGlintRef.current.style.background = `radial-gradient(64% 52% at ${gx.toFixed(
          1
        )}% ${gy.toFixed(
          1
        )}%, rgba(255,250,242,0.28) 0%, rgba(168,245,235,0.08) 38%, rgba(255,255,255,0) 72%)`;
      }

      if (auraRef.current) {
        auraRef.current.style.transform = `translate3d(${smooth.posX.toFixed(
          2
        )}vw, ${smooth.posY.toFixed(1)}px, 0) scale(${(1 + sp * 0.25 + dis * 0.35).toFixed(
          3
        )})`;
      }

      if (lockFlashRef.current) {
        lockFlashRef.current.style.opacity = smooth.lockFlashAlpha.toFixed(3);
        const s = 0.92 + (1 - smooth.lockFlashAlpha) * 0.28;
        lockFlashRef.current.style.transform = `scale(${s.toFixed(3)})`;
      }

      // Live real-time 28,800 vph ticking blued steel hands & 6-o'clock flying tourbillon
      const date = new Date();
      const wallMs = date.getSeconds() * 1000 + date.getMilliseconds();
      const quantizedMs = Math.floor(wallMs / BEAT_MS) * BEAT_MS;
      const secDeg = (quantizedMs / 60000) * 360;
      const minDeg = (date.getMinutes() + date.getSeconds() / 60) * 6;
      const hourDeg = ((date.getHours() % 12) + date.getMinutes() / 60) * 30;

      if (sweepHandRef.current) {
        sweepHandRef.current.setAttribute("transform", `rotate(${secDeg.toFixed(2)} 460 460)`);
      }
      if (minuteHandRef.current) {
        minuteHandRef.current.setAttribute("transform", `rotate(${minDeg.toFixed(2)} 460 460)`);
      }
      if (hourHandRef.current) {
        hourHandRef.current.setAttribute("transform", `rotate(${hourDeg.toFixed(2)} 460 460)`);
      }
      if (tourbillonRingRef.current) {
        const tourbDeg = ((now % 60000) / 60000) * 360;
        tourbillonRingRef.current.setAttribute("transform", `rotate(${tourbDeg.toFixed(1)} 460 638)`);
      }

      // Broadcast live assembly integrity % for Finale & Hero HUD
      const integrity = Math.round((1 - clamp(Math.max(sp, dis), 0, 1)) * 100);
      document.documentElement.style.setProperty("--calibre-assembly-pct", String(integrity));

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.clearTimeout(lateMeasure);
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.body.style.cursor = "";
      window.removeEventListener("resize", measureAnchors);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  const metalFilter = FINISH_FILTERS[selectedFinishId];

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center overflow-hidden select-none will-change-[opacity]"
    >
      {/* Warm Architectural Rim-Light Aura Tracking the Watch */}
      <div
        ref={auraRef}
        className="absolute h-[580px] w-[580px] rounded-full blur-[125px] will-change-transform lg:h-[760px] lg:w-[760px]"
        style={{
          background:
            selectedFinishId === "rosegold"
              ? "radial-gradient(circle, rgba(224,168,112,0.22) 0%, rgba(20,16,14,0) 70%)"
              : selectedFinishId === "carbon"
                ? "radial-gradient(circle, rgba(112,162,196,0.16) 0%, rgba(12,14,18,0) 70%)"
                : "radial-gradient(circle, rgba(226,202,158,0.19) 0%, rgba(76,128,214,0.06) 42%, rgba(9,8,10,0) 72%)",
        }}
      />

      {/* Bold Oversized 3D Perspective Multi-Layer Horological Rig */}
      <div
        ref={rigRef}
        className="relative h-[470px] w-[470px] sm:h-[590px] sm:w-[590px] lg:h-[700px] lg:w-[700px] xl:h-[760px] xl:w-[760px] will-change-transform"
        style={{
          transformStyle: "preserve-3d",
          filter: metalFilter,
          transition: "filter 700ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {/* 18 INDIVIDUAL HOROLOGICAL MICRO-DEBRIS PIECES (Erupt radially on disintegration!) */}
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ transformStyle: "preserve-3d" }}
        >
          {MICRO_DEBRIS.map((item, idx) => (
            <div
              key={item.id}
              ref={(el) => {
                debrisRefs.current[idx] = el;
              }}
              style={{
                width: `${item.size}px`,
                height: `${item.size}px`,
                opacity: 0,
                left: `calc(50% + ${item.ox}% - ${item.size / 2}px)`,
                top: `calc(50% + ${item.oy}% - ${item.size / 2}px)`,
              }}
              className="absolute will-change-transform"
            >
              {item.kind === "gear" && (
                <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow-[0_12px_22px_rgba(0,0,0,0.78)]">
                  <defs>
                    <linearGradient id={`gg-${item.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#F5DC9F" />
                      <stop offset="48%" stopColor="#C89B4C" />
                      <stop offset="100%" stopColor="#7C5A22" />
                    </linearGradient>
                  </defs>
                  <path
                    d={buildGearPath(item.teeth ?? 12, 46, 37)}
                    fill={`url(#gg-${item.id})`}
                    stroke="rgba(255,244,214,0.45)"
                    strokeWidth="0.9"
                  />
                  {/* Openworked wheel spokes */}
                  <circle cx="50" cy="50" r="28" fill="#09080A" opacity="0.88" />
                  {[0, 72, 144, 216, 288].map((deg) => {
                    const rad = (deg * Math.PI) / 180;
                    return (
                      <line
                        key={deg}
                        x1={50 + Math.cos(rad) * 10}
                        y1={50 + Math.sin(rad) * 10}
                        x2={50 + Math.cos(rad) * 32}
                        y2={50 + Math.sin(rad) * 32}
                        stroke={`url(#gg-${item.id})`}
                        strokeWidth="4.2"
                      />
                    );
                  })}
                  <circle cx="50" cy="50" r="11" fill={`url(#gg-${item.id})`} />
                  <circle cx="50" cy="50" r="5.5" fill="#C92A56" />
                  <circle cx="48.5" cy="48.5" r="1.8" fill="#FF9EB8" />
                </svg>
              )}

              {item.kind === "ruby" && (
                <svg viewBox="0 0 40 40" className="h-full w-full drop-shadow-[0_6px_14px_rgba(201,42,86,0.55)]">
                  <circle cx="20" cy="20" r="16" fill="#C89B4C" />
                  <circle cx="20" cy="20" r="12" fill="#B81D4E" />
                  <circle cx="20" cy="20" r="7" fill="#E8467A" opacity="0.7" />
                  <circle cx="16" cy="15" r="3" fill="#FFD1E0" />
                </svg>
              )}

              {item.kind === "screw" && (
                <svg viewBox="0 0 40 40" className="h-full w-full drop-shadow-[0_8px_14px_rgba(0,0,0,0.8)]">
                  <defs>
                    <radialGradient id={`sc-${item.id}`} cx="35%" cy="32%" r="65%">
                      <stop offset="0%" stopColor="#7CB8FF" />
                      <stop offset="55%" stopColor="#1D56B8" />
                      <stop offset="100%" stopColor="#0D2659" />
                    </radialGradient>
                  </defs>
                  <circle cx="20" cy="20" r="15" fill={`url(#sc-${item.id})`} stroke="#A8D0FF" strokeWidth="1.2" />
                  <line x1="7" y1="20" x2="33" y2="20" stroke="#08132B" strokeWidth="3.2" />
                </svg>
              )}

              {item.kind === "spring" && (
                <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow-[0_10px_18px_rgba(0,0,0,0.7)]">
                  <path
                    d={SPIRAL_PATH}
                    fill="none"
                    stroke="#E4CB98"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                </svg>
              )}
            </div>
          ))}
        </div>

        {/* LAYER 1: Bold Machined Exhibition Titanium Caseback & 6 Heat-Blued Screws */}
        <div
          ref={layerCasebackRef}
          className="absolute inset-0 will-change-transform"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/art/layers/layer-caseback.png"
            alt=""
            className="h-full w-full object-contain drop-shadow-[0_32px_54px_rgba(0,0,0,0.85)]"
          />
        </div>

        {/* LAYER 2: Calibre C09-M Golden Skeleton Mainplate & Tourbillon */}
        <div
          ref={layerMovementRef}
          className="absolute inset-0 will-change-transform"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/art/layers/layer-movement.png"
            alt=""
            className="h-full w-full object-contain drop-shadow-[0_24px_46px_rgba(0,0,0,0.85)]"
          />
          <svg viewBox="0 0 920 920" className="absolute inset-0 h-full w-full">
            <g ref={tourbillonRingRef} opacity="0.9">
              <circle
                cx="460"
                cy="638"
                r="76"
                fill="none"
                stroke="rgba(236,204,142,0.7)"
                strokeWidth="1.4"
                strokeDasharray="10 12"
              />
              <line
                x1="460"
                y1="566"
                x2="460"
                y2="710"
                stroke="rgba(236,204,142,0.58)"
                strokeWidth="1.5"
              />
              <circle cx="460" cy="638" r="8" fill="#C92A56" />
            </g>
          </svg>
        </div>

        {/* LAYER 3: Independent Lateral Knurled Crown & Machined Steel Winding Stem */}
        <div
          ref={layerCrownRef}
          className="absolute inset-0 will-change-transform"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/art/layers/layer-crown.png"
            alt=""
            className="h-full w-full object-contain drop-shadow-[0_18px_30px_rgba(0,0,0,0.8)]"
          />
        </div>

        {/* LAYER 4: Suspended Minute Chapter Ring & 12 Polished Indices */}
        <div
          ref={layerChapterRef}
          className="absolute inset-0 will-change-transform"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/art/layers/layer-chapter.png"
            alt=""
            className="h-full w-full object-contain drop-shadow-[0_20px_36px_rgba(0,0,0,0.82)]"
          />
        </div>

        {/* LAYER 5: Bold Brushed Grade-5 Titanium Bezel + Stacked 3D Case Flank + Alligator Strap */}
        <div
          ref={layerBezelRef}
          className="absolute inset-0 will-change-transform"
          style={{ transformStyle: "preserve-3d" }}
        >
          {/* Stacked 3D metallic barrel extrusion layers for bold sculptural thickness at 3/4 angles */}
          {[-16, -11, -6].map((zOff) => (
            <div
              key={zOff}
              className="absolute inset-0 opacity-75"
              style={{
                transform: `translateZ(${zOff}px)`,
                filter: "brightness(0.58) contrast(1.15)",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/art/layers/layer-bezel.png"
                alt=""
                className="h-full w-full object-contain"
              />
            </div>
          ))}
          {/* Primary front brushed titanium bezel face */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/art/layers/layer-bezel.png"
            alt=""
            className="relative h-full w-full object-contain drop-shadow-[0_28px_52px_rgba(0,0,0,0.88)]"
          />
        </div>

        {/* LAYER 6: Bold Heat-Blued Steel Skeleton Hands & Live 28,800 vph Sweep Hand */}
        <div
          ref={layerHandsRef}
          className="absolute inset-0 will-change-transform"
        >
          <svg
            viewBox="0 0 920 920"
            className="h-full w-full drop-shadow-[0_10px_18px_rgba(0,0,0,0.75)]"
          >
            <defs>
              <linearGradient id="bluedSteel" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#90C2FF" />
                <stop offset="45%" stopColor="#2664D8" />
                <stop offset="100%" stopColor="#0E2E7A" />
              </linearGradient>
            </defs>
            <g ref={hourHandRef}>
              <polygon
                points="460,292 470,460 460,486 450,460"
                fill="url(#bluedSteel)"
                stroke="rgba(186,219,255,0.55)"
                strokeWidth="1.2"
              />
            </g>
            <g ref={minuteHandRef}>
              <polygon
                points="460,224 467,460 460,492 453,460"
                fill="url(#bluedSteel)"
                stroke="rgba(186,219,255,0.65)"
                strokeWidth="1.2"
              />
            </g>
            <g ref={sweepHandRef}>
              <line
                x1="460"
                y1="528"
                x2="460"
                y2="196"
                stroke="#E4CB98"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <circle cx="460" cy="460" r="11" fill="#17161A" stroke="#E4CB98" strokeWidth="2.4" />
              <circle cx="460" cy="460" r="3.6" fill="#4B8BFF" />
            </g>
          </svg>
        </div>

        {/* LAYER 7: Domed Prismatic Optical Sapphire Crystal */}
        <div
          ref={layerSapphireRef}
          className="absolute inset-0 flex items-center justify-center will-change-transform"
        >
          <div
            className="relative h-[64.5%] w-[64.5%] overflow-hidden rounded-full"
            style={{
              boxShadow:
                "inset 0 0 0 2px rgba(244,239,230,0.44), inset -8px -10px 26px rgba(96,178,255,0.22), inset 8px 10px 24px rgba(236,188,124,0.28), 0 26px 56px rgba(0,0,0,0.55)",
              background:
                "radial-gradient(circle at 32% 26%, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.03) 36%, rgba(10,14,18,0.05) 75%, rgba(164,218,255,0.18) 95%, rgba(244,239,230,0.34) 100%)",
            }}
          >
            <div ref={sapphireGlintRef} className="absolute inset-0" />
            <div
              className="absolute inset-[1px] rounded-full opacity-75"
              style={{
                background:
                  "conic-gradient(from 210deg, transparent 0deg, rgba(238,182,112,0.45) 26deg, rgba(106,196,255,0.46) 54deg, rgba(162,130,255,0.36) 80deg, transparent 118deg, transparent 360deg)",
                WebkitMask:
                  "radial-gradient(farthest-side, transparent calc(100% - 5px), #000 calc(100% - 1px))",
                mask: "radial-gradient(farthest-side, transparent calc(100% - 5px), #000 calc(100% - 1px))",
              }}
            />
          </div>

          {/* Champagne Lock-In Shockwave Pulse Ring */}
          <div
            ref={lockFlashRef}
            style={{ opacity: 0 }}
            className="pointer-events-none absolute h-[72%] w-[72%] rounded-full border-2 border-champagne-light/90 shadow-[0_0_52px_rgba(228,203,152,0.68),inset_0_0_28px_rgba(228,203,152,0.42)]"
          />
        </div>

        {/* Crisp Architectural Component Callouts (Fade in smoothly while mid-split!) */}
        <div
          ref={calloutGroupRef}
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 hidden lg:block"
        >
          <span className="absolute top-[11%] left-[-14%] font-mono text-[9px] tracking-[0.24em] text-champagne-light/90 uppercase">
            01 · Domed Sapphire
          </span>
          <span className="absolute bottom-[11%] left-[-12%] font-mono text-[9px] tracking-[0.24em] text-ivory/75 uppercase">
            02 · Grade-5 Bezel
          </span>
          <span className="absolute top-[48%] right-[-22%] font-mono text-[9px] tracking-[0.24em] text-champagne-light/90 uppercase">
            03 · Crown &amp; Stem
          </span>
          <span className="absolute bottom-[14%] right-[-16%] font-mono text-[9px] tracking-[0.24em] text-ivory/75 uppercase">
            04 · Exhibition Back
          </span>
        </div>
      </div>
    </div>
  );
}
