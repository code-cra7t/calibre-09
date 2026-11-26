"use client";

import { useEffect, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { scrollStore } from "@/lib/scrollState";

gsap.registerPlugin(ScrollTrigger);

interface SmoothScrollProviderProps {
  children: ReactNode;
}

export function SmoothScrollProvider({ children }: SmoothScrollProviderProps) {
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const updateNativeScroll = () => {
      const limit = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const scrollY = window.scrollY;
      const progress = Math.min(1, Math.max(0, scrollY / limit));
      scrollStore.update({
        scrollY,
        progress,
        velocity: 0,
        limit,
      });
    };

    if (prefersReducedMotion) {
      updateNativeScroll();
      window.addEventListener("scroll", updateNativeScroll, { passive: true });
      window.addEventListener("resize", updateNativeScroll, { passive: true });
      return () => {
        window.removeEventListener("scroll", updateNativeScroll);
        window.removeEventListener("resize", updateNativeScroll);
      };
    }

    const lenis = new Lenis({
      duration: 1.25,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.5,
    });

    scrollStore.setLenis(lenis);

    lenis.on("scroll", (instance: Lenis) => {
      ScrollTrigger.update();
      const limit = Math.max(1, instance.limit);
      const progress = Math.min(1, Math.max(0, instance.scroll / limit));
      scrollStore.update({
        scrollY: instance.scroll,
        progress,
        velocity: instance.velocity,
        limit,
      });
    });

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    // Sync initial state and refresh ScrollTrigger after layout settles
    updateNativeScroll();
    const refreshTimer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 180);

    return () => {
      window.clearTimeout(refreshTimer);
      gsap.ticker.remove(onTick);
      scrollStore.setLenis(null);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
