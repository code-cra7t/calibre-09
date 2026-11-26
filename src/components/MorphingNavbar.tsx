"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { scrollStore } from "@/lib/scrollState";

type NavSectionId = "hero" | "loupe" | "movement" | "atelier";

interface NavItem {
  id: NavSectionId;
  label: string;
  href: string;
  isBrand?: boolean;
}

const NAV_ITEMS: readonly NavItem[] = [
  { id: "hero", label: "CALIBRE 09", href: "#hero", isBrand: true },
  { id: "loupe", label: "LOUPE", href: "#loupe" },
  { id: "movement", label: "MOVEMENT", href: "#movement" },
  { id: "atelier", label: "ATELIER", href: "#atelier" },
] as const;

interface MorphingNavbarProps {
  onOpenAllocation: () => void;
}

export function MorphingNavbar({ onOpenAllocation }: MorphingNavbarProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<NavSectionId>("hero");
  const [indicatorStyle, setIndicatorStyle] = useState<{
    left: number;
    width: number;
    opacity: number;
  }>({ left: 0, width: 0, opacity: 0 });

  const trackRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Record<NavSectionId, HTMLButtonElement | null>>({
    hero: null,
    loupe: null,
    movement: null,
    atelier: null,
  });

  // Direct DOM refs for 60fps scroll-wound power-reserve gauge
  const arcPathRef = useRef<SVGPathElement | null>(null);
  const hoursReadoutRef = useRef<HTMLSpanElement | null>(null);

  const measureIndicator = useCallback((sectionId: NavSectionId) => {
    const track = trackRef.current;
    const button = itemRefs.current[sectionId];
    if (!track || !button) return;

    const trackRect = track.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();
    setIndicatorStyle({
      left: buttonRect.left - trackRect.left,
      width: buttonRect.width,
      opacity: 1,
    });
  }, []);

  useEffect(() => {
    const ARC_LENGTH = 37.7; // Semi-circle arc (r = 12, PI * 12)
    let lastScrolled = false;
    let lastActive: NavSectionId = "hero";

    const resolveActiveSection = (scrollY: number): NavSectionId => {
      const viewportMid = scrollY + window.innerHeight * 0.42;
      const sections: NavSectionId[] = ["atelier", "movement", "loupe", "hero"];
      for (const id of sections) {
        const el = document.getElementById(id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top + window.scrollY;
        if (viewportMid >= top) {
          return id;
        }
      }
      return "hero";
    };

    const unsubscribe = scrollStore.subscribe(({ scrollY, progress }) => {
      const nextScrolled = scrollY > 48;
      if (nextScrolled !== lastScrolled) {
        lastScrolled = nextScrolled;
        setIsScrolled(nextScrolled);
      }

      const nextActive = resolveActiveSection(scrollY);
      if (nextActive !== lastActive) {
        lastActive = nextActive;
        setActiveSection(nextActive);
      }

      const clamped = Math.min(1, Math.max(0, progress));
      const hours = clamped * 72;

      if (arcPathRef.current) {
        const offset = ARC_LENGTH * (1 - clamped);
        arcPathRef.current.style.strokeDashoffset = `${offset.toFixed(2)}`;
        arcPathRef.current.style.stroke =
          clamped > 0.85 ? "#3DF5D4" : "#C8A86B";
      }

      if (hoursReadoutRef.current) {
        hoursReadoutRef.current.textContent = `${hours.toFixed(0).padStart(2, "0")}h`;
      }
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() =>
      measureIndicator(activeSection)
    );
    const timer = window.setTimeout(() => measureIndicator(activeSection), 360);

    const onResize = () => measureIndicator(activeSection);
    window.addEventListener("resize", onResize);

    const track = trackRef.current;
    const observer = track
      ? new ResizeObserver(() => measureIndicator(activeSection))
      : null;
    if (track && observer) {
      observer.observe(track);
    }

    if (typeof document !== "undefined" && "fonts" in document) {
      void document.fonts.ready.then(() => measureIndicator(activeSection));
    }

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener("resize", onResize);
      observer?.disconnect();
    };
  }, [activeSection, isScrolled, measureIndicator]);

  const handleNavigate = (item: NavItem) => {
    setActiveSection(item.id);
    scrollStore.scrollTo(item.href, 0);
  };

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-4 sm:px-6 sm:pt-5">
      <nav
        aria-label="Primary Atelier Navigation"
        className={`pointer-events-auto relative flex items-center gap-2 rounded-full border backdrop-blur-xl transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:gap-3.5 ${
          isScrolled
            ? "border-ivory/14 bg-[#0B0A0D]/84 px-2.5 py-1.5 shadow-[0_20px_56px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(244,239,230,0.08)] sm:px-3.5"
            : "border-ivory/10 bg-[#0D0C10]/62 px-3 py-2 shadow-[0_14px_40px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(244,239,230,0.07)] sm:px-4"
        }`}
      >
        {/* Sliding Active Highlight Rail */}
        <div
          ref={trackRef}
          className="relative flex items-center gap-0.5 sm:gap-1"
        >
          <span
            aria-hidden="true"
            style={{
              transform: `translateX(${indicatorStyle.left}px)`,
              width: `${indicatorStyle.width}px`,
              opacity: indicatorStyle.opacity,
            }}
            className="pointer-events-none absolute top-0 bottom-0 left-0 rounded-full border border-ivory/14 bg-ivory/[0.075] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          />

          {NAV_ITEMS.map((item, idx) => {
            const isActive = activeSection === item.id;
            return (
              <div key={item.id} className="flex items-center">
                {idx > 0 && (
                  <span
                    aria-hidden="true"
                    className="mx-0.5 hidden text-[10px] text-ivory/20 sm:inline"
                  >
                    ·
                  </span>
                )}
                <button
                  ref={(el) => {
                    itemRefs.current[item.id] = el;
                  }}
                  type="button"
                  onClick={() => handleNavigate(item)}
                  className={`relative z-10 cursor-pointer rounded-full px-2.5 py-1.5 whitespace-nowrap transition-colors duration-300 sm:px-3.5 ${
                    item.isBrand
                      ? "font-display text-[13px] font-normal tracking-[0.2em] sm:text-[14px]"
                      : "font-mono text-[9.5px] tracking-[0.2em] sm:text-[10px]"
                  } ${
                    isActive
                      ? "text-ivory"
                      : "text-stone/90 hover:text-ivory"
                  }`}
                >
                  {item.label}
                </button>
              </div>
            );
          })}
        </div>

        {/* Hairline Divider */}
        <span
          aria-hidden="true"
          className="hidden h-3.5 w-px bg-ivory/12 sm:block"
        />

        {/* Compact Live Scroll-Wound Power Reserve (00h/72h) */}
        <div
          title="Scroll-wound Power Reserve (00h / 72h)"
          className="hidden items-center gap-1.5 sm:flex"
        >
          <svg
            viewBox="0 0 30 17"
            className="h-3 w-5 overflow-visible"
            aria-hidden="true"
          >
            <path
              d="M 3 14 A 12 12 0 0 1 27 14"
              fill="none"
              stroke="rgba(244, 239, 230, 0.16)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              ref={arcPathRef}
              d="M 3 14 A 12 12 0 0 1 27 14"
              fill="none"
              stroke="#C8A86B"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeDasharray="37.7"
              strokeDashoffset="37.7"
            />
          </svg>
          <span className="font-mono text-[9.5px] tracking-[0.12em] tabular-nums">
            <span ref={hoursReadoutRef} className="text-ivory/90">
              00h
            </span>
            <span className="text-ash">/72h</span>
          </span>
        </div>

        {/* Hairline Divider */}
        <span
          aria-hidden="true"
          className="hidden h-3.5 w-px bg-ivory/12 md:block"
        />

        {/* Minimal Allocate Trigger */}
        <button
          type="button"
          onClick={onOpenAllocation}
          className="hidden cursor-pointer rounded-full px-2.5 py-1 font-mono text-[9.5px] tracking-[0.22em] text-champagne-light uppercase transition-colors duration-300 hover:text-ivory md:inline-flex"
        >
          Allocate
        </button>
      </nav>
    </header>
  );
}
