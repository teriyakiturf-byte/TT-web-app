"use client";

import { Lock } from "lucide-react";
import KCComplianceBadge from "./KCComplianceBadge";
import BudgetOption from "./BudgetOption";
import { getBudgetAlternative } from "@/lib/budgetAlternatives";
import type { ComplianceBadgeType, LawnTask } from "@/types";

interface TaskRowProps {
  taskName: string;
  plainDescription?: string;
  productName: string;
  quantity: string;
  dueDate: string;
  isComplete: boolean;
  isLocked?: boolean;
  isFree?: boolean;
  /** Task category — drives the left-edge status dot color. */
  taskType?: LawnTask["taskType"];
  complianceBadges?: ComplianceBadgeType[];
  onToggle: () => void;
}

// Category → status-dot color. Keyed by every category label the plan can use,
// so the map stays complete even though taskType currently has three values.
const CATEGORY_COLORS: Record<string, string> = {
  "pre-emergent": "#F4631E",
  "weed-control": "#F4631E",
  "weed-pest": "#F4631E",
  fertilizer: "#52B788",
  mechanical: "#4A90D9",
  aeration: "#4A90D9",
  overseeding: "#4A90D9",
  mowing: "#4A90D9",
  fungicide: "#E09B1A",
  insect: "#E09B1A",
};
const DEFAULT_CATEGORY_COLOR = "#8aad96";

const MONTH_INDEX: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};

// Parse the first "Mon DD" token out of a due-date / window label, e.g.
// "Mar 15 – Apr 1" → Mar 15. Returns null for non-date windows
// (e.g. "When grass hits 4″"), which simply makes the task non-urgent.
function parseDeadline(label: string): Date | null {
  const match = label.match(/([A-Za-z]{3})[a-z]*\s+(\d{1,2})/);
  if (!match) return null;
  const month = MONTH_INDEX[match[1].toLowerCase()];
  if (month === undefined) return null;
  const now = new Date();
  return new Date(now.getFullYear(), month, parseInt(match[2], 10));
}

export default function TaskRow({
  taskName,
  plainDescription,
  productName,
  quantity,
  dueDate,
  isComplete,
  isLocked,
  isFree,
  taskType,
  complianceBadges,
  onToggle,
}: TaskRowProps) {
  const budgetAlt = getBudgetAlternative(productName);

  const categoryColor = CATEGORY_COLORS[taskType ?? ""] ?? DEFAULT_CATEGORY_COLOR;

  // Urgent: deadline within the next 14 days AND not yet complete.
  const deadline = parseDeadline(dueDate);
  const daysToDeadline = deadline
    ? (deadline.getTime() - Date.now()) / 86_400_000
    : Infinity;
  const isUrgent = !isComplete && daysToDeadline >= 0 && daysToDeadline <= 14;

  return (
    <div
      className={`flex items-start gap-[10px] bg-[var(--panel)] border border-[var(--border-dark)] rounded-[14px] px-[14px] py-[13px] mb-[10px] cursor-pointer transition-all duration-150 ${
        isUrgent ? "border-orange-tt/30 bg-orange-tt/5" : ""
      } ${isComplete ? "opacity-60" : ""}`}
    >
      <div
        className="w-2 h-2 rounded-full flex-shrink-0 mt-[5px]"
        style={{ background: categoryColor }}
      />

      <div className="flex-1 min-w-0">
        <div className="font-montserrat font-extrabold text-[13px] text-[var(--text-dark)] mb-[2px] leading-snug">
          {taskName}
        </div>
        <div className="text-[11px] text-[var(--text-muted)] mb-[3px] font-dm">
          {productName} · {dueDate}
        </div>

        {plainDescription && (
          <div className="text-[11px] text-[var(--text-muted)] mb-[3px] font-dm leading-relaxed">
            {plainDescription}
          </div>
        )}

        <div className="flex items-center gap-2 flex-wrap">
          {isLocked ? (
            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] font-dm">
              <Lock size={11} /> Unlock to see quantities →
            </span>
          ) : (
            <span className="text-[11px] text-lime font-semibold font-dm">
              {quantity}
            </span>
          )}
          {budgetAlt && (
            <span className="bg-orange-tt text-white text-[9px] font-montserrat font-extrabold uppercase tracking-[0.1em] px-2 py-[3px] rounded-[5px]">
              Recommended
            </span>
          )}
        </div>

        {budgetAlt && <BudgetOption alt={budgetAlt} />}

        {/* compliance badges — render logic preserved, styling in KCComplianceBadge */}
        {complianceBadges && complianceBadges.length > 0 && (
          <div className="flex gap-1 mt-1.5 flex-wrap">
            {complianceBadges.map((badge) => (
              <KCComplianceBadge key={badge} type={badge} />
            ))}
          </div>
        )}
      </div>

      {isFree ? (
        <span
          title="Unlock to track your progress"
          className="w-[26px] h-[26px] rounded-full border-2 border-orange-tt/30 flex items-center justify-center flex-shrink-0 cursor-not-allowed bg-[var(--panel)]/80 backdrop-blur-[2px]"
        >
          <Lock size={11} className="text-orange-tt" />
        </span>
      ) : (
        <button
          onClick={onToggle}
          disabled={isLocked}
          aria-label={isComplete ? "Mark incomplete" : "Mark complete"}
          className={`w-[26px] h-[26px] rounded-full border-2 flex items-center justify-center text-[12px] flex-shrink-0 transition-all bg-white cursor-pointer ${
            isComplete
              ? "bg-lime border-lime text-forest-deep font-black"
              : "border-[var(--border-cream)] text-[var(--text-muted)]"
          }`}
        >
          {isComplete ? "✓" : "○"}
        </button>
      )}
    </div>
  );
}
