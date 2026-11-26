export interface LoupeHotspot {
  id: string;
  index: string;
  name: string;
  subtitle: string;
  /** Normalized X coordinate (0..1) on 1376x768 watch-gears.jpg */
  u: number;
  /** Normalized Y coordinate (0..1) on 1376x768 watch-gears.jpg */
  v: number;
  metricLabel: string;
  metricValue: string;
  craftNote: string;
  detail: string;
  accent: "champagne" | "ruby" | "lume";
}

export const LOUPE_HOTSPOTS: readonly LoupeHotspot[] = [
  {
    id: "tourbillon",
    index: "01",
    name: "Tourbillon Balance Wheel",
    subtitle: "60-Second Flying Carriage",
    u: 0.33,
    v: 0.458,
    metricLabel: "OSCILLATION",
    metricValue: "28,800 vph · 0.29 g",
    craftNote:
      "Free-sprung Breguet overcoil balance wheel poised inside a 0.29 g mirror-beveled titanium cage.",
    detail:
      "Free-sprung variable-inertia balance wheel fitted with four white-gold timing screws and an in-house Breguet overcoil hairspring rotating inside a mirror-polished Grade-5 titanium cage.",
    accent: "champagne",
  },
  {
    id: "rubies",
    index: "02",
    name: "Synthetic Ruby Bearings",
    subtitle: "Corundum Friction Jewels",
    u: 0.6,
    v: 0.215,
    metricLabel: "JEWELING",
    metricValue: "37 Rubies · μ 0.11",
    craftNote:
      "Crimson Al₂O₃ corundum pivots seated in diamond-countersunk gold chatons across the torque train.",
    detail:
      "Laboratory-grown crimson Al₂O₃ corundum bearings mounted in diamond-countersunk gold chatons, reducing pivot friction across the 72-hour twin-barrel torque curve.",
    accent: "ruby",
  },
  {
    id: "gears",
    index: "03",
    name: "Golden Gear Train",
    subtitle: "CuBe2 Involute Wheel Train",
    u: 0.748,
    v: 0.468,
    metricLabel: "TOLERANCE",
    metricValue: "±1.5 μm · 42 Teeth",
    craftNote:
      "18K gilded CuBe2 epicycloidal teeth micro-milled to ±1.5 μm and hand-burnished for silent drive.",
    detail:
      "Micro-milled beryllium-copper wheels gilded in 18K yellow gold with circular-grained spokes and epicycloidal tooth profiles hand-burnished for silent energy transmission.",
    accent: "champagne",
  },
  {
    id: "bridges",
    index: "04",
    name: "Côtes de Genève Bridges",
    subtitle: "Hand-Beveled German Silver",
    u: 0.652,
    v: 0.768,
    metricLabel: "FINISHING",
    metricValue: "45° Anglage · 295°C",
    craftNote:
      "Untreated Maillechort bridges with gentian-polished 45° anglage and 295°C flame-blued screws.",
    detail:
      "Untreated Maillechort bridges dressed in linear satin stripes, interior specular chamfers polished with gentian wood, and thermal flame-blued steel screws tempered at 295°C.",
    accent: "lume",
  },
] as const;

export type CaseFinishId = "titanium" | "rosegold" | "carbon";
export type StrapId = "alligator" | "fkm" | "nubuck";

export interface CaseFinish {
  id: CaseFinishId;
  name: string;
  shortName: string;
  alloy: string;
  image: string;
  weightGrams: number;
  diameterMm: string;
  thicknessMm: string;
  editionNumber: string;
  editionTotal: number;
  referenceCode: string;
  priceChf: string;
  swatchGradient: string;
  accentHex: string;
  description: string;
  finishSpec: string;
}

export const CASE_FINISHES: readonly CaseFinish[] = [
  {
    id: "titanium",
    name: "Grade-5 Titanium",
    shortName: "Ti-5 Satin",
    alloy: "Ti-6Al-4V Architectural Octagon",
    image: "/art/watch-hero.jpg",
    weightGrams: 42,
    diameterMm: "40.5 mm",
    thicknessMm: "9.8 mm",
    editionNumber: "No. 04 / 18",
    editionTotal: 18,
    referenceCode: "REF. C09-TI5",
    priceChf: "CHF 148,000",
    swatchGradient:
      "linear-gradient(135deg, #D5D7DB 0%, #7C8088 46%, #45484E 78%, #B4B8C0 100%)",
    accentHex: "#B8BDC6",
    description:
      "Vertical hand-brushed satin facets contrasted by mirror-polished octagonal chamfers. Featherweight acoustic resonance amplifies the 4 Hz escapement pulse.",
    finishSpec: "Micro-blasted recesses · 45° hand-burnished bevels",
  },
  {
    id: "rosegold",
    name: "18K Satin Rose Gold",
    shortName: "18K 5N Gold",
    alloy: "750 / 1000 Atelier 5N Alloy",
    image: "/art/watch-rosegold.jpg",
    weightGrams: 68,
    diameterMm: "40.5 mm",
    thicknessMm: "9.8 mm",
    editionNumber: "No. 02 / 12",
    editionTotal: 12,
    referenceCode: "REF. C09-RG5N",
    priceChf: "CHF 182,000",
    swatchGradient:
      "linear-gradient(135deg, #F0CFA9 0%, #C8976B 44%, #7A5437 78%, #E4BC91 100%)",
    accentHex: "#C8A86B",
    description:
      "Warm proprietary 5N rose gold stabilized with trace palladium to resist oxidation. Satin-finished flanks cradle the openworked bridges in chiaroscuro warmth.",
    finishSpec: "Linear hand-satin grain · Mirror bezel crown",
  },
  {
    id: "carbon",
    name: "Forged Carbon",
    shortName: "NTPT Carbon",
    alloy: "High-Pressure Layered Carbon Matrix",
    image: "/art/watch-carbon.jpg",
    weightGrams: 34,
    diameterMm: "40.5 mm",
    thicknessMm: "9.8 mm",
    editionNumber: "No. 07 / 15",
    editionTotal: 15,
    referenceCode: "REF. C09-FCX",
    priceChf: "CHF 156,000",
    swatchGradient:
      "linear-gradient(135deg, #4B4E56 0%, #1F2024 45%, #0D0D10 78%, #3B3D44 100%)",
    accentHex: "#8D93A0",
    description:
      "Six hundred 30-micron carbon filaments compressed at 6 bar and milled along a stealth octagonal contour. Every marbled grain pattern is irreproducible.",
    finishSpec: "Matte marbled composite · DLC titanium crown",
  },
] as const;

export interface StrapOption {
  id: StrapId;
  name: string;
  material: string;
  claspNote: string;
  swatchColor: string;
  stitchColor: string;
}

export const STRAP_OPTIONS: readonly StrapOption[] = [
  {
    id: "alligator",
    name: "Obsidian Alligator",
    material: "Hand-stitched matte Mississippiensis leather",
    claspNote: "Matching folding deployant clasp",
    swatchColor: "#171518",
    stitchColor: "#58534D",
  },
  {
    id: "fkm",
    name: "Atelier Ribbed FKM",
    material: "Vulcanized architectural fluoroelastomer",
    claspNote: "Micro-adjust brushed titanium buckle",
    swatchColor: "#1E2023",
    stitchColor: "#3DF5D4",
  },
  {
    id: "nubuck",
    name: "Anthracite Nubuck",
    material: "Velvety Swiss calfskin, champagne inner lining",
    claspNote: "Sculpted octagonal tang buckle",
    swatchColor: "#282523",
    stitchColor: "#C8A86B",
  },
] as const;

export interface MonographSpec {
  code: string;
  label: string;
  value: string;
  detail: string;
}

export const MONOGRAPH_SPECS: readonly MonographSpec[] = [
  {
    code: "M-01",
    label: "Calibre Architecture",
    value: "Calibre C09-M",
    detail: "Manual-wind flying tourbillon with column-wheel flyback chronograph",
  },
  {
    code: "M-02",
    label: "Frequency & Beat",
    value: "28,800 vph · 4 Hz",
    detail: "8 mechanical beats per second · Free-sprung balance wheel",
  },
  {
    code: "M-03",
    label: "Power Reserve",
    value: "72 Hours",
    detail: "Twin series-coupled fast-rotating mainspring barrels",
  },
  {
    code: "M-04",
    label: "Component Count",
    value: "312 Parts · 37 Jewels",
    detail: "Every bridge and lever hand-finished in our Geneva atelier",
  },
  {
    code: "M-05",
    label: "Sapphire Optics",
    value: "Box-Domed AR ×2",
    detail: "Dual-side anti-reflective sapphire crystal front & exhibition back",
  },
  {
    code: "M-06",
    label: "Luminescence",
    value: "Super-LumiNova X1",
    detail: "Emerald-cyan 515 nm afterglow across indices, lancet hands & carriage",
  },
] as const;

export const ATELIER_SALONS = [
  "Geneva · Rue du Rhône 42",
  "Zurich · Bahnhofstrasse 18",
  "Tokyo · Ginza Six Private Salon",
  "London · Mount Street Atelier",
  "Private Courier Consultation",
] as const;
