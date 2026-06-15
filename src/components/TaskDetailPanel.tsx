"use client";

import { useEffect, useState } from "react";

/**
 * Shape of a task surfaced in the calendar grid + month checklist (defined by
 * the P7 calendar page). The detail panel renders the richer view of one task.
 */
export interface CalendarTask {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  product: string;
  category: string;
  recurring?: string;
  milestone?: boolean;
}

interface TaskDetailPanelProps {
  task: CalendarTask | null;
  onClose: () => void;
  onMarkComplete: (taskId: string, completed: boolean) => void;
  completedTaskIds: string[];
}

/** Contextual fallback copy keyed off the task category (no per-task notes). */
const CATEGORY_NOTES: Record<string, string> = {
  "pre-emergent":
    "Lay down your pre-emergent barrier before weed seeds sprout. Water it in so it sets, and don't break the surface afterward.",
  "weed-control":
    "Treat broadleaf weeds while they're actively growing. Avoid mowing or rain for 24 hours after applying.",
  "weed-pest":
    "Stay ahead of weeds and pests by treating inside the recommended KC window.",
  fertilizer:
    "Feed on schedule to build strong roots and steady color. Apply to dry grass and water in lightly.",
  mechanical:
    "A well-timed mechanical pass keeps your turf healthy and ready for the next stage of the season.",
  aeration:
    "Pull cores to relieve KC clay compaction so water, air, and nutrients reach the roots.",
  overseeding:
    "Drop seed right after aeration and keep it consistently moist until it establishes.",
  mowing:
    "Mow to the right height for the season — never remove more than ⅓ of the blade in a single cut.",
  fungicide:
    "Watch for brown patch in KC's humid heat. Treat at the first sign and water in the morning only.",
  insect:
    "Apply preventatively before pests establish, then water in well so it reaches the root zone.",
};

/** Turn a hyphenated category slug into a readable eyebrow label. */
function categoryLabel(category: string): string {
  return category.replace(/-/g, " ");
}

export default function TaskDetailPanel({
  task,
  onClose,
  onMarkComplete,
  completedTaskIds,
}: TaskDetailPanelProps) {
  const isOpen = task !== null;

  // Retain the last task so its content stays visible while the sheet slides
  // back down (the parent sets `task` to null the instant it closes).
  const [renderTask, setRenderTask] = useState<CalendarTask | null>(task);
  useEffect(() => {
    if (task) setRenderTask(task);
  }, [task]);

  // Close on Escape while the sheet is open.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  const t = task ?? renderTask;
  if (!t) return null;

  const isComplete = completedTaskIds.includes(t.id);
  const eyebrow = categoryLabel(t.category);
  const notes =
    CATEGORY_NOTES[t.category] ??
    "Complete this task inside its window to keep your lawn on schedule.";

  return (
    <>
      {/* Dimmed overlay — tap to close */}
      <div
        onClick={onClose}
        aria-hidden={!isOpen}
        className={`fixed inset-0 z-50 bg-[rgba(6,15,9,0.8)] backdrop-blur-[4px] transition-opacity duration-200 ${
          isOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* Slide-up bottom sheet */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.name}
        className="fixed inset-x-0 bottom-0 z-50 max-h-[80vh] overflow-y-auto rounded-[28px_28px_0_0] bg-cream px-[22px] pb-10 pt-2"
        style={{
          transform: isOpen ? "translateY(0)" : "translateY(100%)",
          transition: "transform 300ms cubic-bezier(0.22,0.68,0,1.1)",
        }}
      >
        {/* Grab handle */}
        <div className="mx-auto mb-5 h-1 w-10 rounded bg-forest/18" />

        {/* Eyebrow — task category */}
        <p className="mb-2 font-montserrat text-[10px] font-extrabold uppercase tracking-[0.14em] text-orange-tt">
          {eyebrow}
        </p>

        {/* Title */}
        <h2 className="mb-2 font-montserrat text-[24px] font-black leading-[1.1] text-charcoal">
          {t.name}
        </h2>

        {/* Notes */}
        <p className="mb-4 font-dm text-[14px] leading-relaxed text-[#6a7a6e]">
          {notes}
          {t.recurring ? ` Repeats ${t.recurring}.` : ""}
        </p>

        {/* Product block */}
        {t.product && (
          <div className="mb-3 rounded-[16px] bg-forest p-[18px]">
            <p className="mb-[6px] font-montserrat text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--lime-soft)]">
              Product
            </p>
            <p className="mb-1 font-montserrat text-[18px] font-black text-white">
              {t.product}
            </p>
            <p className="text-[12px] text-[var(--lime-soft)]">
              See your plan for exact quantity →
            </p>
          </div>
        )}

        {/* Mark complete / completed */}
        {isComplete ? (
          <button
            type="button"
            disabled
            className="mb-3 w-full cursor-default rounded-[14px] bg-forest py-4 font-montserrat text-[14px] font-black text-lime-soft"
          >
            Completed ✓
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              onMarkComplete(t.id, true);
              onClose();
            }}
            className="mb-3 w-full rounded-[14px] bg-lime py-4 font-montserrat text-[14px] font-black text-forest-deep"
          >
            Mark Complete ✓
          </button>
        )}

        {/* Close */}
        <button
          type="button"
          onClick={onClose}
          className="w-full cursor-pointer py-2 text-center text-[14px] text-[var(--text-muted)]"
        >
          Close
        </button>
      </div>
    </>
  );
}
