"use client";

import { useState } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import Nav from "@/components/Nav";
import { useUserState } from "@/hooks/useUserState";

/* ── Types ── */

type Season = "spring" | "summer" | "fall";
type CoverageType = "calculated" | "general";
type Category =
  | "pre-emergent"
  | "weed-control"
  | "fertilizer"
  | "soil-amendment"
  | "insect-control"
  | "fungicide";

interface WhereToBuy {
  store: string;
  url: string;
  primary: boolean;
}

interface Product {
  id: string;
  name: string;
  category: Category;
  subcategory: string;
  description: string;
  labelRate: number | null;
  unit: string | null;
  coverageType: CoverageType;
  coverageNote?: string;
  badges: string[];
  season: Season;
  whereToBuy: WhereToBuy[];
  taskIds: string[];
  isAvailableToFree: boolean;
}

/* ── Product Catalog ── */

const PRODUCTS: Product[] = [
  // PRE-EMERGENT & WEED CONTROL
  {
    id: "prod_001",
    name: "Quali-Pro Prodiamine",
    category: "pre-emergent",
    subcategory: "Pre-Emergent Herbicide",
    description:
      "Professional-grade pre-emergent. The gold standard for KC crabgrass prevention. Split application in March and June.",
    labelRate: 4.3,
    unit: "lbs",
    coverageType: "calculated",
    badges: ["soil-temp-triggered"],
    season: "spring",
    whereToBuy: [
      {
        store: "Amazon",
        // TODO: Replace with affiliate link after Amazon Associates approval
        url: "https://www.amazon.com/dp/PLACEHOLDER",
        primary: true,
      },
      {
        store: "DoMyOwn",
        // TODO: Replace with affiliate link after DoMyOwn approval
        url: "https://www.domyown.com/PLACEHOLDER",
        primary: false,
      },
    ],
    taskIds: ["task_001", "task_006"],
    isAvailableToFree: true,
  },
  {
    id: "prod_002",
    name: "T-Zone Turf Herbicide",
    category: "weed-control",
    subcategory: "Selective Herbicide",
    description:
      "Highly effective broadleaf weed control for Tall Fescue. Targets clover, dandelion, and wild violet without harming grass.",
    labelRate: 1.0,
    unit: "oz",
    coverageType: "calculated",
    badges: ["apply-before-may"],
    season: "spring",
    whereToBuy: [
      {
        store: "Amazon",
        // TODO: Replace with affiliate link after Amazon Associates approval
        url: "https://www.amazon.com/dp/PLACEHOLDER",
        primary: true,
      },
      {
        store: "DoMyOwn",
        // TODO: Replace with affiliate link after DoMyOwn approval
        url: "https://www.domyown.com/PLACEHOLDER",
        primary: false,
      },
    ],
    taskIds: [],
    isAvailableToFree: true,
  },
  {
    id: "prod_003",
    name: "Roundup For Lawns -- Ready to Use",
    category: "weed-control",
    subcategory: "Spot Treatment",
    description:
      "Spot treatment for tough weeds in Tall Fescue. Safe for KC lawns when used as directed. 1 gallon covers targeted areas.",
    labelRate: null,
    unit: null,
    coverageType: "general",
    coverageNote: "1 gallon -- spot treatment use",
    badges: [],
    season: "spring",
    whereToBuy: [
      {
        store: "Lowe's",
        url: "https://www.lowes.com/pd/Roundup-For-Lawns1-1-Gallon-Ready-to-Use-Lawn-Weed-Killer/5014441257",
        primary: true,
      },
    ],
    taskIds: [],
    isAvailableToFree: true,
  },

  // FERTILIZER -- GRANULAR
  {
    id: "prod_004",
    name: "Sta-Green Fast Acting with Iron",
    category: "fertilizer",
    subcategory: "Granular Fertilizer",
    description:
      "Fast-acting granular with iron for quick green-up. Improves KC clay soil structure. 15 lb covers 5,000 sq ft.",
    labelRate: 3.0,
    unit: "lbs",
    coverageType: "calculated",
    badges: [],
    season: "spring",
    whereToBuy: [
      {
        store: "Lowe's",
        url: "https://www.lowes.com/pd/Sta-Green-Fast-Acting-with-Iron-15-lb-5M/5013764393",
        primary: true,
      },
    ],
    taskIds: [],
    isAvailableToFree: true,
  },
  {
    id: "prod_005",
    name: "Sta-Green Slow Release 16-0-10",
    category: "fertilizer",
    subcategory: "Granular Fertilizer",
    description:
      "Natural slow-release fertilizer. Low phosphorus formula safe for KC lawns. 20 lb bag covers 4,000 sq ft.",
    labelRate: 5.0,
    unit: "lbs",
    coverageType: "calculated",
    badges: ["slow-release-safe"],
    season: "spring",
    whereToBuy: [
      {
        store: "Lowe's",
        url: "https://www.lowes.com/pd/Sta-Green-Slow-Release-20-lb-4000-sq-ft-16-0-10-Natural-All-purpose-Fertilizer/5013683815",
        primary: true,
      },
    ],
    taskIds: [],
    isAvailableToFree: true,
  },
  {
    id: "prod_006",
    name: "Sta-Green All Purpose 10-10-10",
    category: "fertilizer",
    subcategory: "Granular Fertilizer",
    description:
      "Balanced all-purpose fertilizer for KC lawns. 40 lb bag covers 5,000 sq ft. Good starter fertilizer after overseeding.",
    labelRate: 8.0,
    unit: "lbs",
    coverageType: "calculated",
    badges: [],
    season: "fall",
    whereToBuy: [
      {
        store: "Lowe's",
        url: "https://www.lowes.com/pd/Sta-Green-All-Season-40-lb-5000-sq-ft-10-10-10-All-purpose-Lawn-Starter-Fertilizer/5013291253",
        primary: true,
      },
    ],
    taskIds: ["task_010"],
    isAvailableToFree: true,
  },
  {
    id: "prod_007",
    name: "Sta-Green 29-0-5 Slow Release",
    category: "fertilizer",
    subcategory: "Granular Fertilizer",
    description:
      "High nitrogen slow-release for fall feeding. Builds root mass for winter survival. 11.2 lb covers 4,000 sq ft.",
    labelRate: 2.8,
    unit: "lbs",
    coverageType: "calculated",
    badges: ["fall-window"],
    season: "fall",
    whereToBuy: [
      {
        store: "Lowe's",
        url: "https://www.lowes.com/pd/Sta-Green-11-2-lb-4000-sq-ft-29-0-5-Fertilizer/5015305659",
        primary: true,
      },
    ],
    taskIds: ["task_011"],
    isAvailableToFree: true,
  },
  {
    id: "prod_008",
    name: "DARK MATTER 21-0-0 Ammonium Sulfate",
    category: "fertilizer",
    subcategory: "Granular Fertilizer",
    description:
      "Professional-grade ammonium sulfate. Fast green-up with sulfur to lower pH in KC alkaline soils. Small prill for even distribution.",
    labelRate: 4.0,
    unit: "lbs",
    coverageType: "calculated",
    badges: [],
    season: "spring",
    whereToBuy: [
      {
        store: "Amazon",
        // TODO: Replace with affiliate link after Amazon Associates approval
        url: "https://www.amazon.com/dp/PLACEHOLDER",
        primary: true,
      },
    ],
    taskIds: [],
    isAvailableToFree: true,
  },
  {
    id: "prod_009",
    name: "7-0-20 Summer Stress Blend",
    category: "fertilizer",
    subcategory: "Granular Fertilizer",
    description:
      "Low nitrogen, high potash summer formula. Builds heat and drought tolerance in KC summers. 45 lb bag covers 15,000 sq ft. Safe for all lawns year-round.",
    labelRate: 3.0,
    unit: "lbs",
    coverageType: "calculated",
    badges: ["summer-window"],
    season: "summer",
    whereToBuy: [
      {
        store: "Amazon",
        // TODO: Replace with affiliate link after Amazon Associates approval
        url: "https://www.amazon.com/dp/PLACEHOLDER",
        primary: true,
      },
    ],
    taskIds: ["task_007"],
    isAvailableToFree: true,
  },

  // FERTILIZER -- LIQUID
  {
    id: "prod_010",
    name: "PetraMax Neighbor's Envy 7-in-1",
    category: "fertilizer",
    subcategory: "Liquid Fertilizer",
    description:
      "7-in-1 liquid concentrate with nitrogen, iron, humic acid, and sea kelp. Deep green results fast. 1 gallon covers up to 16,000 sq ft.",
    labelRate: null,
    unit: null,
    coverageType: "general",
    coverageNote: "1 gallon covers up to 16,000 sq ft",
    badges: [],
    season: "spring",
    whereToBuy: [
      {
        store: "Amazon",
        // TODO: Replace with affiliate link after Amazon Associates approval
        url: "https://www.amazon.com/dp/PLACEHOLDER",
        primary: true,
      },
    ],
    taskIds: [],
    isAvailableToFree: true,
  },
  {
    id: "prod_011",
    name: "GS Plant Foods Liquid Humic Acid",
    category: "soil-amendment",
    subcategory: "Soil Amendment",
    description:
      "Organic humic acid to boost nutrient uptake and improve KC clay soil structure. Increases water retention and microbial activity.",
    labelRate: null,
    unit: null,
    coverageType: "general",
    coverageNote: "Follow label for dilution rate",
    badges: [],
    season: "spring",
    whereToBuy: [
      {
        store: "Amazon",
        // TODO: Replace with affiliate link after Amazon Associates approval
        url: "https://www.amazon.com/dp/PLACEHOLDER",
        primary: true,
      },
    ],
    taskIds: [],
    isAvailableToFree: true,
  },
  {
    id: "prod_012",
    name: "GS Plant Foods Organic Kelp Fertilizer",
    category: "soil-amendment",
    subcategory: "Soil Amendment",
    description:
      "Natural kelp extract for stress resistance and root development. Works with humic acid to improve KC clay soil biology.",
    labelRate: null,
    unit: null,
    coverageType: "general",
    coverageNote: "Follow label for dilution rate",
    badges: [],
    season: "spring",
    whereToBuy: [
      {
        store: "Amazon",
        // TODO: Replace with affiliate link after Amazon Associates approval
        url: "https://www.amazon.com/dp/PLACEHOLDER",
        primary: true,
      },
    ],
    taskIds: [],
    isAvailableToFree: true,
  },

  // INSECT & GRUB CONTROL
  {
    id: "prod_013",
    name: "Scotts GrubEx1 Season Long",
    category: "insect-control",
    subcategory: "Grub Control",
    description:
      "Season-long grub prevention. Apply May-June before Japanese beetles lay eggs. 14.35 lb covers 5,000 sq ft. Most effective preventative in KC.",
    labelRate: 2.87,
    unit: "lbs",
    coverageType: "calculated",
    badges: [],
    season: "spring",
    whereToBuy: [
      {
        store: "Lowe's",
        url: "https://www.lowes.com/pd/Scotts-GrubEx1-Season-Long-Grub-Killer-14-35-lb-Grub-Killer/5012921897",
        primary: true,
      },
    ],
    taskIds: ["task_005"],
    isAvailableToFree: true,
  },
  {
    id: "prod_014",
    name: "Spectracide Triazicide Granules",
    category: "insect-control",
    subcategory: "Insect Killer",
    description:
      "Kills 100+ insects including armyworms and billbugs. 10 lb granules for broadcast application. Good summer backup for surface insect pressure.",
    labelRate: 2.0,
    unit: "lbs",
    coverageType: "calculated",
    badges: [],
    season: "summer",
    whereToBuy: [
      {
        store: "Lowe's",
        url: "https://www.lowes.com/pd/Spectracide-Triazicide-For-Lawns-Granules-10-lb-Insect-Killer/50236519",
        primary: true,
      },
    ],
    taskIds: [],
    isAvailableToFree: true,
  },
  {
    id: "prod_015",
    name: "Spectracide Triazicide Hose End",
    category: "insect-control",
    subcategory: "Insect Killer",
    description:
      "Liquid concentrate hose-end sprayer for fast knockdown of surface insects. 32 oz covers large areas quickly. Use when armyworm pressure is high.",
    labelRate: null,
    unit: null,
    coverageType: "general",
    coverageNote: "32 oz concentrate -- covers large areas",
    badges: [],
    season: "summer",
    whereToBuy: [
      {
        store: "Lowe's",
        url: "https://www.lowes.com/pd/Spectracide-Triazicide-For-Lawns-and-Landscapes-32-fl-oz-Concentrate-Insect-Killer/4736723",
        primary: true,
      },
    ],
    taskIds: [],
    isAvailableToFree: true,
  },

  // FUNGICIDE
  {
    id: "prod_016",
    name: "Scotts DiseaseEx Lawn Fungicide",
    category: "fungicide",
    subcategory: "Fungicide",
    description:
      "Controls 26 lawn diseases including brown patch -- the #1 KC summer fungal threat. 10 lb covers 5,000 sq ft. Apply preventatively in July humidity.",
    labelRate: 2.0,
    unit: "lbs",
    coverageType: "calculated",
    badges: [],
    season: "summer",
    whereToBuy: [
      {
        store: "Lowe's",
        url: "https://www.lowes.com/pd/Scotts-DISEASEEx-Lawn-Fungicide-5-m-6/1000617387",
        primary: true,
      },
    ],
    taskIds: ["task_007"],
    isAvailableToFree: true,
  },
  {
    id: "prod_017",
    name: "BioAdvanced Fungus Control 32oz RTU",
    category: "fungicide",
    subcategory: "Fungicide",
    description:
      "Ready-to-use liquid fungicide for spot treatment of brown patch and dollar spot. No mixing required. 32 oz for targeted application.",
    labelRate: null,
    unit: null,
    coverageType: "general",
    coverageNote: "32 oz ready to use -- spot treatment",
    badges: [],
    season: "summer",
    whereToBuy: [
      {
        store: "Lowe's",
        url: "https://www.lowes.com/pd/BioAdvanced-Fungus-Control-for-Lawns-32-fl-oz-Fungicide/5014393327",
        primary: true,
      },
    ],
    taskIds: [],
    isAvailableToFree: true,
  },
  {
    id: "prod_018",
    name: "BioAdvanced Lawn Fungus Control 10lb",
    category: "fungicide",
    subcategory: "Fungicide",
    description:
      "Granular systemic fungicide for season-long disease protection. 10 lb for broadcast application across the full lawn. Better for widespread pressure.",
    labelRate: 2.0,
    unit: "lbs",
    coverageType: "calculated",
    badges: [],
    season: "summer",
    whereToBuy: [
      {
        store: "Lowe's",
        url: "https://www.lowes.com/pd/BioAdvanced-Lawn-Fungus-Control-10-lb-Lawn-Fungus-Control/3027697",
        primary: true,
      },
    ],
    taskIds: [],
    isAvailableToFree: true,
  },
];

/* ── Filter Config ── */

const CATEGORY_TABS: { value: Category | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pre-emergent", label: "Pre-Emergent" },
  { value: "weed-control", label: "Weed Control" },
  { value: "fertilizer", label: "Fertilizer" },
  { value: "insect-control", label: "Insect Control" },
  { value: "fungicide", label: "Fungicide" },
  { value: "soil-amendment", label: "Soil Amendment" },
];

const SEASON_PILLS: { value: Season | "all"; label: string }[] = [
  { value: "all", label: "All Seasons" },
  { value: "spring", label: "Spring" },
  { value: "summer", label: "Summer" },
  { value: "fall", label: "Fall" },
];

// Field Console category badge styles — covers all six categories:
// pre-emergent, weed-control, fertilizer, insect (insect-control),
// fungicide, soil (soil-amendment).
const CATEGORY_STYLES: Record<Category, string> = {
  "pre-emergent": "bg-orange-tt/10 text-orange-tt",
  "weed-control": "bg-orange-tt/10 text-orange-tt",
  fertilizer: "bg-lime/10 text-forest",
  "insect-control": "bg-orange-tt/10 text-orange-tt",
  fungicide: "bg-amber-tt/10 text-amber-tt",
  "soil-amendment": "bg-lime/10 text-forest",
};

/* ── Budget Alternatives ── */
// Maps a product id to a lower-cost alternative. Wired into the card so a
// "💡 budget pick" hint renders when an entry exists. Empty until data is added.
interface BudgetAlt {
  budget: string;
  savings: string;
}

const budgetAlternatives: Record<string, BudgetAlt> = {};

/* ── Helpers ── */

function calcQty(lawnSqft: number, labelRate: number): number {
  return Math.round((lawnSqft / 1000) * labelRate * 10) / 10;
}

/* ── Component ── */

export default function ProductsPage() {
  const { isPaid, lawnSqft } = useUserState();
  const [activeCategory, setActiveCategory] = useState<Category | "all">("all");
  const [activeSeason, setActiveSeason] = useState<Season | "all">("all");

  const filtered = PRODUCTS.filter((p) => {
    if (activeCategory !== "all" && p.category !== activeCategory) return false;
    if (activeSeason !== "all" && p.season !== activeSeason) return false;
    return true;
  });

  return (
    <>
      <Nav />

      <main className="mx-auto max-w-4xl px-4 py-8">
        {/* Header — Field Console */}
        <div className="rounded-[16px] bg-[var(--forest-deep)] px-5 py-6 mb-5">
          <div className="font-montserrat font-extrabold text-[10px] uppercase tracking-[0.14em] text-lime mb-2">
            Product Recommendations · Zone 6a KC
          </div>
          <h1 className="font-montserrat font-black text-[28px] text-white leading-[1.05] mb-2">
            What Teriyaki T actually uses.
          </h1>
          <p className="font-dm text-[14px] text-[var(--text-muted)]">
            All 18 products tested on KC clay soil · Sized for your lawn · Affiliate links support the channel.
          </p>
        </div>

        {/* Category filter tabs */}
        <div className="flex gap-[5px] overflow-x-auto pb-2 mb-4 -mx-4 px-4 scrollbar-hide">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.value}
              onClick={() => setActiveCategory(tab.value)}
              className={`flex-shrink-0 px-3 py-[7px] rounded-full font-montserrat font-extrabold text-[10px] cursor-pointer whitespace-nowrap transition-all ${
                activeCategory === tab.value
                  ? "bg-[var(--forest)] text-white"
                  : "bg-[var(--border-cream)] text-[#7a8a7e]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Season filter pills */}
        <div className="mt-3 flex gap-2">
          {SEASON_PILLS.map((pill) => (
            <button
              key={pill.value}
              onClick={() => setActiveSeason(pill.value)}
              className={`rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                activeSeason === pill.value
                  ? "bg-forest text-white"
                  : "bg-cream text-muted hover:bg-lime-light"
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {/* Upgrade nudge for guest/free */}
        {!isPaid && (
          <div className="bg-[var(--forest)] rounded-[12px] px-[14px] py-[12px] flex items-center justify-between mb-4">
            <span className="text-[12px] text-[var(--lime-soft)]">
              Unlock exact quantities calculated for your lawn size.
            </span>
            <Link
              href="/plan"
              className="bg-orange-tt text-white font-montserrat font-extrabold text-[11px] px-3 py-2 rounded-[8px] whitespace-nowrap"
            >
              Unlock -- $67 &rarr;
            </Link>
          </div>
        )}

        {/* Product grid */}
        {filtered.length === 0 ? (
          <div className="text-center py-12">
            <p className="font-display text-2xl text-forest">
              No Products in This Category
            </p>
            <p className="text-sm text-muted mt-2">
              Try selecting a different category or season.
            </p>
          </div>
        ) : (
          <div>
            {filtered.map((product) => (
              <div
                key={product.id}
                className="bg-white border border-[var(--border-cream)] rounded-[16px] p-[14px] mb-[10px]"
              >
                {/* category + in-task badges */}
                <div className="flex items-center gap-[7px] flex-wrap mb-2">
                  <span
                    className={`text-[10px] font-montserrat font-extrabold px-2 py-[3px] rounded-[6px] tracking-[0.04em] ${CATEGORY_STYLES[product.category]}`}
                  >
                    {product.subcategory} &middot; {product.season}
                  </span>
                  {product.taskIds.length > 0 && (
                    <span className="text-[10px] font-bold px-2 py-[3px] rounded-[6px] bg-[var(--border-cream)] text-forest">
                      &#10003; In task list
                    </span>
                  )}
                </div>

                {/* name */}
                <div className="font-montserrat font-black text-[15px] text-charcoal mb-[5px] leading-snug">
                  {product.name}
                </div>

                {/* description */}
                <div className="font-dm text-[12px] text-[#6a7a6e] leading-relaxed mb-[10px]">
                  {product.description}
                </div>

                {/* qty row — keep existing lock/unlock logic */}
                <div className="flex justify-between items-center bg-[var(--border-cream)]/40 rounded-[8px] px-[10px] py-[8px] mb-[10px]">
                  <span className="text-[11px] font-bold text-[#7a8a7e]">
                    {product.coverageType === "calculated" ? "Your quantity" : "Coverage"}
                  </span>
                  {product.coverageType === "calculated" ? (
                    !isPaid ? (
                      <span className="flex items-center gap-1 text-[12px] font-bold text-[#7a8a7e]">
                        <Lock size={12} />
                        Unlock to calculate
                      </span>
                    ) : lawnSqft ? (
                      <span className="font-montserrat font-black text-[15px] text-lime">
                        {calcQty(lawnSqft, product.labelRate!)} {product.unit}
                      </span>
                    ) : (
                      <Link
                        href="/onboarding?step=3"
                        className="text-[12px] font-bold text-forest hover:text-lime transition-colors"
                      >
                        Add your lawn size &rarr;
                      </Link>
                    )
                  ) : (
                    <span className="text-[12px] font-semibold text-forest">
                      {product.coverageNote}
                    </span>
                  )}
                </div>

                {/* affiliate links — keep all hrefs */}
                <div className="flex gap-[7px] flex-wrap">
                  {product.whereToBuy.map((store) => (
                    <a
                      key={store.store}
                      href={store.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-montserrat font-extrabold text-[11px] text-forest bg-[var(--border-cream)]/60 border border-[var(--border-cream)] px-3 py-[7px] rounded-[8px] transition-all active:scale-[0.97]"
                    >
                      {store.store} &rarr;
                    </a>
                  ))}
                </div>

                {/* budget alt — if in budgetAlternatives map */}
                {budgetAlternatives[product.id] && (
                  <div className="text-[11px] font-semibold text-forest bg-lime/10 border border-lime/20 rounded-[7px] px-[10px] py-[7px] mt-2">
                    &#128161; {budgetAlternatives[product.id].budget} &middot; {budgetAlternatives[product.id].savings}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Affiliate disclosure */}
        <p className="text-xs text-muted text-center mt-16 mb-8">
          Some links on this page are affiliate links. We only recommend products we&apos;d use on our own lawn.
        </p>
      </main>
    </>
  );
}
