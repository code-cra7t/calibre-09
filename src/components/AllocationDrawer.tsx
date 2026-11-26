"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { CheckCircle2, Lock, X } from "lucide-react";
import {
  ATELIER_SALONS,
  CASE_FINISHES,
  STRAP_OPTIONS,
  type CaseFinishId,
  type StrapId,
} from "@/lib/horologyData";
import { scrollStore } from "@/lib/scrollState";

interface AllocationDrawerProps {
  open: boolean;
  onClose: () => void;
  selectedFinishId: CaseFinishId;
  selectedStrapId: StrapId;
}

export function AllocationDrawer({
  open,
  onClose,
  selectedFinishId,
  selectedStrapId,
}: AllocationDrawerProps) {
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [salon, setSalon] = useState<string>(ATELIER_SALONS[0]);
  const [initials, setInitials] = useState("C.09");
  const [submittedDossier, setSubmittedDossier] = useState<string | null>(null);

  const finish =
    CASE_FINISHES.find((f) => f.id === selectedFinishId) ?? CASE_FINISHES[0];
  const strap =
    STRAP_OPTIONS.find((s) => s.id === selectedStrapId) ?? STRAP_OPTIONS[0];

  // Pause Lenis scroll and listen for Escape when drawer is open
  useEffect(() => {
    if (!open) {
      scrollStore.setLocked(false);
      return;
    }

    scrollStore.setLocked(true);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      scrollStore.setLocked(false);
    };
  }, [open, onClose]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const numericStamp = String(Date.now()).slice(-4);
    const alloyCode =
      finish.id === "titanium"
        ? "TI5"
        : finish.id === "rosegold"
          ? "RG5"
          : "FCX";
    setSubmittedDossier(`ARC-C09-${alloyCode}-${numericStamp}`);
  };

  const handleCloseAndReset = () => {
    onClose();
    window.setTimeout(() => {
      setSubmittedDossier(null);
    }, 350);
  };

  return (
    <div
      aria-hidden={!open}
      className={`fixed inset-0 z-[80] transition-all duration-500 ${
        open ? "pointer-events-auto visible" : "pointer-events-none invisible"
      }`}
    >
      {/* Frosted Obsidian Backdrop */}
      <div
        onClick={handleCloseAndReset}
        className={`absolute inset-0 bg-obsidian/80 backdrop-blur-md transition-opacity duration-500 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Slide-Over Atelier Commission Dossier Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Private Atelier Allocation Reservation"
        data-lenis-prevent
        className={`absolute top-0 right-0 flex h-full w-full max-w-[520px] flex-col overflow-y-auto border-l border-ivory/12 bg-[#0E0D10] shadow-[-28px_0_90px_rgba(0,0,0,0.85)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-ivory/10 px-6 py-5 sm:px-8">
          <div>
            <p className="font-mono text-[10px] tracking-[0.28em] text-champagne uppercase">
              Geneva Salon · Private Allocation
            </p>
            <h3 className="mt-1 font-display text-2xl font-light text-ivory">
              Calibre 09 Dossier
            </h3>
          </div>
          <button
            type="button"
            onClick={handleCloseAndReset}
            aria-label="Close Allocation Drawer"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-ivory/15 bg-charcoal text-stone transition-colors hover:border-ivory/40 hover:text-ivory"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 px-6 py-6 sm:px-8">
          {/* Configured Timepiece Summary Plate */}
          <div className="overflow-hidden rounded-2xl border border-ivory/12 bg-charcoal/85">
            <div className="relative aspect-[16/9] w-full">
              <Image
                src={finish.image}
                alt={`Configured Calibre 09 in ${finish.name}`}
                fill
                sizes="480px"
                className="object-cover object-[72%_50%]"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-obsidian/88 via-obsidian/45 to-transparent" />
              <div className="absolute inset-y-0 left-0 flex flex-col justify-between p-4">
                <span className="font-mono text-[9px] tracking-[0.24em] text-champagne uppercase">
                  {finish.referenceCode}
                </span>
                <div>
                  <p className="font-display text-2xl font-light text-ivory">
                    {finish.name}
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] text-stone">
                    {strap.name}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 divide-x divide-ivory/8 border-t border-ivory/8 bg-obsidian/65 px-3 py-3 text-center font-mono text-[10px] tabular-nums">
              <div>
                <span className="block text-[9px] text-ash uppercase">
                  Edition
                </span>
                <span className="mt-0.5 block text-champagne-light">
                  {finish.editionNumber}
                </span>
              </div>
              <div>
                <span className="block text-[9px] text-ash uppercase">
                  Mass / Size
                </span>
                <span className="mt-0.5 block text-ivory">
                  {finish.weightGrams}g · {finish.diameterMm}
                </span>
              </div>
              <div>
                <span className="block text-[9px] text-ash uppercase">
                  Tariff
                </span>
                <span className="mt-0.5 block text-ivory">
                  {finish.priceChf}
                </span>
              </div>
            </div>
          </div>

          {submittedDossier ? (
            <div className="mt-8 rounded-2xl border border-lume/35 bg-lume/[0.06] p-6 text-center">
              <CheckCircle2 className="mx-auto h-9 w-9 text-lume" />
              <p className="mt-4 font-mono text-[10px] tracking-[0.26em] text-lume uppercase">
                Allocation Request Registered
              </p>
              <h4 className="mt-2 font-display text-3xl font-light text-ivory">
                Thank you, {clientName || "Collector"}.
              </h4>
              <p className="mt-3 text-xs leading-relaxed font-light text-stone">
                Our Geneva salon director has reserved priority review for{" "}
                <strong className="font-medium text-ivory">
                  {finish.name} ({finish.editionNumber})
                </strong>{" "}
                paired with {strap.name}. Your private dossier code is:
              </p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-champagne/40 bg-obsidian/90 px-5 py-2 font-mono text-xs tracking-[0.2em] text-champagne-light">
                {submittedDossier}
              </div>
              <p className="mt-4 font-mono text-[10px] tracking-[0.16em] text-ash uppercase">
                Preferred Salon · {salon}
              </p>

              <button
                type="button"
                onClick={handleCloseAndReset}
                className="mt-6 w-full cursor-pointer rounded-full border border-ivory/20 bg-ivory/10 px-5 py-3 font-mono text-[11px] tracking-[0.22em] text-ivory uppercase transition-colors hover:bg-ivory/20"
              >
                Return to Atelier
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              {/* Live Caseback Engraving Preview */}
              <div className="flex items-center justify-between gap-4 rounded-2xl border border-ivory/10 bg-charcoal/60 px-4 py-3.5">
                <div>
                  <label
                    htmlFor="caseback-initials"
                    className="block font-mono text-[10px] tracking-[0.22em] text-champagne uppercase"
                  >
                    Caseback Engraving
                  </label>
                  <p className="mt-0.5 text-xs font-light text-stone">
                    Complimentary hand-engraved monogram (up to 4 chars)
                  </p>
                  <input
                    id="caseback-initials"
                    type="text"
                    maxLength={4}
                    value={initials}
                    onChange={(e) => setInitials(e.target.value.toUpperCase())}
                    placeholder="A.R."
                    className="mt-2.5 w-28 rounded-lg border border-ivory/15 bg-obsidian px-3 py-1.5 font-mono text-xs tracking-[0.22em] text-ivory uppercase outline-none focus:border-champagne"
                  />
                </div>

                {/* Miniature Brushed Medallion Engraving Preview */}
                <div
                  aria-hidden="true"
                  className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-full border border-ivory/25 shadow-[inset_0_2px_10px_rgba(0,0,0,0.85)]"
                  style={{ background: finish.swatchGradient }}
                >
                  <span className="font-mono text-[6px] tracking-[0.2em] text-obsidian/70 uppercase">
                    GENÈVE
                  </span>
                  <span className="font-display text-sm font-semibold tracking-[0.12em] text-obsidian">
                    {initials || "C.09"}
                  </span>
                  <span className="font-mono text-[6px] tracking-[0.15em] text-obsidian/70">
                    {finish.editionNumber}
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="collector-name"
                  className="mb-1.5 block font-mono text-[10px] tracking-[0.22em] text-ash uppercase"
                >
                  Collector Name
                </label>
                <input
                  id="collector-name"
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Henri de Montclair"
                  className="w-full rounded-xl border border-ivory/14 bg-charcoal/80 px-4 py-3 text-sm text-ivory placeholder:text-ash/70 outline-none transition-colors focus:border-champagne"
                />
              </div>

              <div>
                <label
                  htmlFor="collector-email"
                  className="mb-1.5 block font-mono text-[10px] tracking-[0.22em] text-ash uppercase"
                >
                  Private Email
                </label>
                <input
                  id="collector-email"
                  type="email"
                  required
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="collector@private-office.ch"
                  className="w-full rounded-xl border border-ivory/14 bg-charcoal/80 px-4 py-3 text-sm text-ivory placeholder:text-ash/70 outline-none transition-colors focus:border-champagne"
                />
              </div>

              <div>
                <label
                  htmlFor="collector-salon"
                  className="mb-1.5 block font-mono text-[10px] tracking-[0.22em] text-ash uppercase"
                >
                  Preferred Consultation Salon
                </label>
                <select
                  id="collector-salon"
                  value={salon}
                  onChange={(e) => setSalon(e.target.value)}
                  className="w-full rounded-xl border border-ivory/14 bg-charcoal px-4 py-3 text-sm text-ivory outline-none transition-colors focus:border-champagne"
                >
                  {ATELIER_SALONS.map((item) => (
                    <option key={item} value={item} className="bg-obsidian">
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-champagne bg-champagne px-6 py-4 font-mono text-[11px] font-medium tracking-[0.24em] text-obsidian uppercase transition-all duration-300 hover:bg-champagne-light"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Submit Private Allocation Dossier</span>
              </button>

              <p className="text-center font-mono text-[9px] tracking-[0.18em] text-ash uppercase">
                No payment collected online · Allocation confirmed directly by
                Geneva Director
              </p>
            </form>
          )}
        </div>
      </aside>
    </div>
  );
}
