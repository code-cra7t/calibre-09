"use client";

import { useCallback, useState } from "react";
import { AllocationDrawer } from "@/components/AllocationDrawer";
import { AtelierConfiguratorAct } from "@/components/AtelierConfiguratorAct";
import { AtelierFooter } from "@/components/AtelierFooter";
import { HeroAct } from "@/components/HeroAct";
import { LoupeAct } from "@/components/LoupeAct";
import { MorphingNavbar } from "@/components/MorphingNavbar";
import { MovementChronographAct } from "@/components/MovementChronographAct";
import { PersistentWatchStage } from "@/components/PersistentWatchStage";
import { SmoothScrollProvider } from "@/components/SmoothScrollProvider";
import type { CaseFinishId, StrapId } from "@/lib/horologyData";

export function CalibreExperience() {
  const [selectedFinishId, setSelectedFinishId] =
    useState<CaseFinishId>("titanium");
  const [selectedStrapId, setSelectedStrapId] = useState<StrapId>("alligator");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [manualDisintegration, setManualDisintegration] = useState(0);

  const openAllocation = useCallback(() => {
    setDrawerOpen(true);
  }, []);

  const closeAllocation = useCallback(() => {
    setDrawerOpen(false);
  }, []);

  return (
    <SmoothScrollProvider>
      {/* Persistent Bold 24-Piece Disintegrating & Drag-to-Orbit 3D Watch Stage */}
      <PersistentWatchStage
        selectedFinishId={selectedFinishId}
        manualDisintegration={manualDisintegration}
      />

      <MorphingNavbar onOpenAllocation={openAllocation} />

      <main className="relative w-full">
        <HeroAct
          manualDisintegration={manualDisintegration}
          onChangeDisintegration={setManualDisintegration}
        />
        <LoupeAct />
        <MovementChronographAct />
        <AtelierConfiguratorAct
          selectedFinishId={selectedFinishId}
          selectedStrapId={selectedStrapId}
          onSelectFinish={setSelectedFinishId}
          onSelectStrap={setSelectedStrapId}
          onOpenAllocation={openAllocation}
        />
      </main>

      <AtelierFooter
        selectedFinishId={selectedFinishId}
        manualDisintegration={manualDisintegration}
        onChangeDisintegration={setManualDisintegration}
        onOpenAllocation={openAllocation}
      />

      <AllocationDrawer
        open={drawerOpen}
        onClose={closeAllocation}
        selectedFinishId={selectedFinishId}
        selectedStrapId={selectedStrapId}
      />
    </SmoothScrollProvider>
  );
}
