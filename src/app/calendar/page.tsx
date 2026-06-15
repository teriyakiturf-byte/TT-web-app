"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Nav from "@/components/Nav";
import MetricsBar from "@/components/MetricsBar";
import TaskDetailPanel from "@/components/TaskDetailPanel";
import { TASK_COMPLETIONS_KEY, loadTaskCompletions } from "@/lib/planTasks";
import { useUserState } from "@/hooks/useUserState";
import { useWeather } from "@/hooks/useWeather";
import type { MilestoneStatus } from "@/types";

const YEAR = 2026;

/* ── Calendar task schedule ──
   Hardcoded placement data. Product / task names mirror the KC plan data used
   across the app (checklist FULL_PLAN, milestones TASK_INFO). Detail-panel
   wiring (P10) consumes `selectedTask` set on click. */

interface CalendarTask {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  product: string;
  category: string;
  recurring?: string;
  milestone?: boolean;
}

const CALENDAR_TASKS: CalendarTask[] = [
  { id:'preemergent1', date:'2026-03-15', name:'Apply Pre-Emergent (Split App #1)', product:'Quali-Pro Prodiamine', category:'pre-emergent' },
  { id:'firstmow',     date:'2026-04-14', name:'First Mow — Set Height to 3.5"', product:'', category:'mechanical' },
  { id:'broadleaf',    date:'2026-04-16', name:'Broadleaf Weed Spray', product:'T-Zone Turf Herbicide', category:'weed-control' },
  { id:'springfert',   date:'2026-05-02', name:'Spring Fertilizer', product:'Sta-Green Fast Acting with Iron', category:'fertilizer' },
  { id:'grub',         date:'2026-05-16', name:'Grub Preventative', product:'Scotts GrubEx1', category:'insect' },
  { id:'stressfert',   date:'2026-06-09', name:'Summer Stress Fertilizer', product:'7-0-20 Summer Stress Blend', category:'fertilizer' },
  { id:'mowhigh',      date:'2026-06-13', name:'Mow High — 4" deck', product:'', category:'mechanical', recurring:'weekly' },
  { id:'fungwatch',    date:'2026-07-15', name:'Brown Patch Watch', product:'Scotts DiseaseEx', category:'fungicide' },
  { id:'preemergent2', date:'2026-08-20', name:'Pre-Emergent Split App #2', product:'Quali-Pro Prodiamine', category:'pre-emergent' },
  { id:'overseed',     date:'2026-09-01', name:'Fall Overseeding ★', product:'Tall Fescue seed', category:'mechanical', milestone:true },
  { id:'aeration',     date:'2026-09-01', name:'Core Aeration', product:'Plug aerator rental', category:'mechanical' },
  { id:'starterfert',  date:'2026-09-03', name:'Starter Fert — after overseeding', product:'Sta-Green All Purpose 10-10-10', category:'fertilizer' },
  { id:'winterizer',   date:'2026-10-05', name:'Winterizer Fertilizer', product:'Sta-Green 29-0-5 Slow Release', category:'fertilizer' },
  { id:'finalweed',    date:'2026-10-20', name:'Final Broadleaf Weed Treatment', product:'T-Zone Turf Herbicide', category:'weed-control' },
  { id:'finalmow',     date:'2026-11-10', name:'Final Mow — drop to 2.5"', product:'', category:'mechanical' },
];

/* Category → color. Same map as P3 (TaskRow CATEGORY_COLORS). */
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

function categoryColor(category: string): string {
  return CATEGORY_COLORS[category] ?? DEFAULT_CATEGORY_COLOR;
}

/* Month nav: Mar–Nov of the plan year. */
const MONTH_TABS: { label: string; key: string }[] = [
  { label: "Mar", key: "2026-03" },
  { label: "Apr", key: "2026-04" },
  { label: "May", key: "2026-05" },
  { label: "Jun", key: "2026-06" },
  { label: "Jul", key: "2026-07" },
  { label: "Aug", key: "2026-08" },
  { label: "Sep", key: "2026-09" },
  { label: "Oct", key: "2026-10" },
  { label: "Nov", key: "2026-11" },
];

const DAY_HEADERS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/* ── Milestone timeline data ── */

interface Milestone {
  monthLabel: string;
  name: string;
  context: string;
  tags: string[];
  status: MilestoneStatus;
  isMainEvent?: boolean;
}

const MILESTONES: Milestone[] = [
  {
    monthLabel: "Mar–Apr",
    name: "CRABGRASS LOCKDOWN",
    context: "Pre-emergent applied. Crabgrass window closed.",
    tags: ["Pre-Emergent", "Split App"],
    status: "completed",
  },
  {
    monthLabel: "May",
    name: "SPRING GREEN-UP",
    context: "Fertilizer + grub prevention. KC summer prep begins.",
    tags: ["Fertilizer", "Grub Control"],
    status: "completed",
  },
  {
    monthLabel: "Jun–Aug",
    name: "HOLD THE LINE",
    context: "No fert. No seed. Mow high, water deep.",
    tags: ["Mowing", "Watering"],
    status: "current",
  },
  {
    monthLabel: "Sep 1",
    name: "THE MAIN EVENT ★",
    context: "Fall overseeding. Most important date of the year.",
    tags: ["Overseeding", "Aeration", "Starter Fert"],
    status: "upcoming",
    isMainEvent: true,
  },
  {
    monthLabel: "Oct",
    name: "WINTERIZER",
    context: "High-K fert. Final weed shot. Roots prepped for freeze.",
    tags: ["Fertilizer", "Weed Control"],
    status: "upcoming",
  },
  {
    monthLabel: "Nov",
    name: "CLOSE IT DOWN",
    context: 'Final mow at 2.5". Blade sharpened. See you in March.',
    tags: ["Final Mow"],
    status: "upcoming",
  },
];

/* ── Helpers ── */

function parseMonthKey(key: string): { year: number; monthIdx: number } {
  const [y, m] = key.split("-").map(Number);
  return { year: y, monthIdx: m - 1 };
}

function generateMonthGrid(year: number, monthIdx: number): (number | null)[] {
  const firstDow = new Date(year, monthIdx, 1).getDay();
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function dayKey(monthKey: string, day: number): string {
  return `${monthKey}-${String(day).padStart(2, "0")}`;
}

function tasksForDay(monthKey: string, day: number): CalendarTask[] {
  const key = dayKey(monthKey, day);
  return CALENDAR_TASKS.filter((t) => t.date === key);
}

// JoCo (Johnson County) fertilizer/water blackout: Apr 1 – May 15.
function isBlackout(year: number, monthIdx: number, day: number): boolean {
  const d = new Date(year, monthIdx, day);
  return d >= new Date(YEAR, 3, 1) && d <= new Date(YEAR, 4, 15);
}

function isToday(year: number, monthIdx: number, day: number): boolean {
  const t = new Date();
  return (
    t.getFullYear() === year &&
    t.getMonth() === monthIdx &&
    t.getDate() === day
  );
}

function formatTaskDate(date: string): string {
  const { year, monthIdx } = parseMonthKey(date.slice(0, 7));
  const day = Number(date.slice(8, 10));
  return `${MONTH_NAMES[monthIdx].slice(0, 3)} ${day}, ${year}`;
}

/* ── Component ── */

export default function CalendarPage() {
  const router = useRouter();
  const { isPaid, isFree, isGuest, loading, lawnSqft, grassType, email } =
    useUserState();
  const { weather } = useWeather();

  // Default to the current month (e.g. "2026-06"). Falls back into the
  // Mar–Nov tab range; if the real month is outside it, the grid still renders.
  const [activeMonth, setActiveMonth] = useState<string>(
    new Date().toISOString().slice(0, 7)
  );
  const [selectedTask, setSelectedTask] = useState<CalendarTask | null>(null);

  // Completion state is persisted app-wide in localStorage (shared with the
  // dashboard + checklist). Hydrate the saved map on mount, then write the
  // merged set back on every change so other pages' completions are preserved.
  const [completedTaskIds, setCompletedTaskIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const saved = loadTaskCompletions();
    setCompletedTaskIds(Object.keys(saved).filter((id) => saved[id]));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const map: Record<string, boolean> = {};
    completedTaskIds.forEach((id) => {
      map[id] = true;
    });
    localStorage.setItem(TASK_COMPLETIONS_KEY, JSON.stringify(map));
  }, [completedTaskIds, hydrated]);

  function handleMarkComplete(taskId: string, completed: boolean) {
    setCompletedTaskIds((prev) =>
      completed
        ? prev.includes(taskId)
          ? prev
          : [...prev, taskId]
        : prev.filter((id) => id !== taskId)
    );
  }

  // Route protection — identical pattern to the other paid-only pages
  // (dashboard, checklist, milestones): guest → /, free → /plan.
  if (!loading && !isPaid && typeof window !== "undefined") {
    if (isGuest) router.push("/");
    else if (isFree) router.push("/plan");
  }

  // Friendly first name for the MetricsBar greeting (derived, no fetch).
  const userName = email
    ? (() => {
        const first = email.split("@")[0].split(/[._-]/)[0];
        return first ? first.charAt(0).toUpperCase() + first.slice(1) : null;
      })()
    : null;

  const currentMonthKey = new Date().toISOString().slice(0, 7);
  const { year, monthIdx } = parseMonthKey(activeMonth);
  const grid = generateMonthGrid(year, monthIdx);
  const monthTasks = CALENDAR_TASKS.filter((t) =>
    t.date.startsWith(activeMonth)
  );
  const showBlackoutBanner = activeMonth === "2026-04";

  return (
    <>
      <Nav userState="paid" />

      <main className="mx-auto max-w-3xl px-4 py-8">
        {/* 1. Persistent Field Console metrics bar (P2) */}
        <div className="-mx-4 -mt-8 mb-6">
          <MetricsBar
            soilTemp={weather?.soilTemp ?? null}
            sqFt={lawnSqft}
            grassType={grassType}
            userName={userName}
          />
        </div>

        <h1 className="font-display text-hero text-forest text-center">
          Your KC Lawn Calendar
        </h1>

        {/* 2. Month nav tabs (Mar–Nov) */}
        <div className="flex gap-1 mt-6 overflow-x-auto pb-1">
          {MONTH_TABS.map((tab) => {
            const isActive = tab.key === activeMonth;
            const isPast = tab.key < currentMonthKey;
            const tone = isActive
              ? "text-orange-tt border-b-2 border-orange-tt"
              : isPast
              ? "text-lime border-b-2 border-transparent"
              : "text-[var(--text-muted)] border-b-2 border-transparent";
            return (
              <button
                key={tab.key}
                onClick={() => setActiveMonth(tab.key)}
                className={`flex-shrink-0 px-4 py-2 font-montserrat font-extrabold text-[13px] uppercase tracking-[0.08em] transition-colors ${tone}`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* JoCo blackout notice — April view only */}
        {showBlackoutBanner && (
          <div className="mt-4 rounded-[14px] border border-amber-tt/40 bg-amber-tt/10 px-4 py-3">
            <p className="font-montserrat font-extrabold text-[11px] uppercase tracking-[0.08em] text-amber-tt">
              JoCo Blackout · Apr 1 – May 15
            </p>
            <p className="font-dm text-[13px] text-charcoal mt-1 leading-relaxed">
              Johnson County restricts fertilizer &amp; non-essential watering
              during this window. Hold applications until the blackout lifts on
              May 15.
            </p>
          </div>
        )}

        {/* 3. 7-column calendar grid */}
        <section className="mt-6">
          <h2 className="font-display text-2xl text-forest mb-2">
            {MONTH_NAMES[monthIdx]} {year}
          </h2>

          {/* Day-of-week headers */}
          <div className="grid grid-cols-7">
            {DAY_HEADERS.map((d) => (
              <div
                key={d}
                className="py-1.5 text-center font-mono text-[11px] text-muted border-b border-border"
              >
                {d}
              </div>
            ))}
          </div>

          {/* Day cells */}
          <div className="grid grid-cols-7">
            {grid.map((day, i) => {
              if (day === null) {
                return (
                  <div
                    key={`e-${i}`}
                    className="min-h-[72px] sm:min-h-[80px] border border-border bg-white/50"
                  />
                );
              }

              const cellTasks = tasksForDay(activeMonth, day);
              const blackout = isBlackout(year, monthIdx, day);
              const todayCell = isToday(year, monthIdx, day);

              return (
                <div
                  key={`d-${day}`}
                  className={`min-h-[72px] sm:min-h-[80px] border border-border p-1 ${
                    blackout ? "bg-amber-tt/10" : "bg-white"
                  }`}
                >
                  <span
                    className={`inline-flex items-center justify-center text-xs leading-none font-mono ${
                      todayCell
                        ? "bg-forest text-white font-black rounded-full w-5 h-5"
                        : "text-charcoal"
                    }`}
                  >
                    {day}
                  </span>
                  {cellTasks.length > 0 && (
                    <div className="mt-0.5 space-y-0.5">
                      {cellTasks.map((task) => (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => setSelectedTask(task)}
                          className="block w-full rounded px-1 text-[8px] leading-[1.4] text-white truncate text-left cursor-pointer transition-opacity hover:opacity-80"
                          style={{ background: categoryColor(task.category) }}
                          title={task.name}
                        >
                          {task.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. Task checklist for the selected month (P3 card markup) */}
        <section className="mt-8">
          <h2 className="font-display text-xl text-forest mb-3">
            {MONTH_NAMES[monthIdx]} Tasks
          </h2>

          {monthTasks.length === 0 ? (
            <p className="font-dm text-[13px] text-muted">
              No scheduled tasks this month — hold the line.
            </p>
          ) : (
            <div>
              {monthTasks.map((task) => {
                const meta = [task.product, formatTaskDate(task.date)]
                  .filter(Boolean)
                  .join(" · ");
                const isSelected = selectedTask?.id === task.id;
                const isDone = completedTaskIds.includes(task.id);
                return (
                  <button
                    key={task.id}
                    onClick={() => setSelectedTask(task)}
                    className={`w-full text-left flex items-start gap-[10px] bg-[var(--panel)] border border-[var(--border-dark)] rounded-[14px] px-[14px] py-[13px] mb-[10px] cursor-pointer transition-all duration-150 ${
                      isSelected ? "ring-2 ring-lime" : ""
                    } ${isDone ? "opacity-60" : ""}`}
                  >
                    <div
                      className="w-2 h-2 rounded-full flex-shrink-0 mt-[5px]"
                      style={{ background: categoryColor(task.category) }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-montserrat font-extrabold text-[13px] text-[var(--text-dark)] mb-[2px] leading-snug">
                        {task.name}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] font-dm">
                        {meta}
                        {task.recurring ? ` · ${task.recurring}` : ""}
                      </div>
                    </div>
                    {isDone ? (
                      <span className="shrink-0 bg-lime text-forest-deep text-[9px] font-montserrat font-extrabold uppercase tracking-[0.1em] px-2 py-[3px] rounded-[5px]">
                        Done ✓
                      </span>
                    ) : task.milestone ? (
                      <span className="shrink-0 bg-orange-tt text-white text-[9px] font-montserrat font-extrabold uppercase tracking-[0.1em] px-2 py-[3px] rounded-[5px]">
                        Milestone
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* 5. Milestone list — vertical timeline */}
        <section className="mt-10">
          <h2 className="font-display text-xl text-forest mb-4">
            Season Milestones
          </h2>

          <div>
            {MILESTONES.map((ms, i) => {
              const isLast = i === MILESTONES.length - 1;
              const lineColor =
                ms.status === "completed" ? "bg-lime" : "bg-[var(--text-muted)]";
              const dotClass =
                ms.status === "completed"
                  ? "bg-lime border-lime"
                  : ms.status === "current"
                  ? "bg-white border-lime milestone-dot--current"
                  : "bg-white border-border";

              return (
                <div key={ms.name} className="flex gap-4">
                  {/* Timeline column: dot + connecting line */}
                  <div className="flex flex-col items-center w-5 flex-shrink-0">
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex-shrink-0 ${dotClass}`}
                    />
                    {!isLast && <div className={`flex-1 w-px ${lineColor}`} />}
                  </div>

                  {/* Card */}
                  <div
                    className={`flex-1 mb-6 rounded-[14px] border ${
                      ms.isMainEvent
                        ? "border-orange-tt bg-orange-tt/5 p-6"
                        : ms.status === "current"
                        ? "border-lime bg-white p-5"
                        : "border-border bg-white p-5"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-montserrat font-extrabold text-[11px] uppercase tracking-[0.08em] text-orange-tt">
                        {ms.monthLabel}
                      </span>
                      {ms.status === "current" && (
                        <span className="rounded-full bg-orange-tt px-2.5 py-0.5 font-montserrat font-extrabold text-[10px] uppercase tracking-[0.1em] text-white">
                          Now
                        </span>
                      )}
                      {ms.isMainEvent && (
                        <span className="rounded-full bg-orange-tt px-2.5 py-0.5 font-montserrat font-extrabold text-[10px] uppercase tracking-[0.1em] text-white">
                          Main Event ★
                        </span>
                      )}
                    </div>

                    <h3
                      className={`font-bebas text-charcoal mt-1 ${
                        ms.isMainEvent ? "text-[28px]" : "text-[22px]"
                      }`}
                    >
                      {ms.name}
                    </h3>

                    <p className="font-dm text-[13px] text-[var(--text-muted)] mt-2 leading-relaxed">
                      {ms.context}
                    </p>

                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {ms.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-lime-light px-2.5 py-0.5 font-montserrat font-bold text-[10px] uppercase tracking-[0.06em] text-forest"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Back to dashboard */}
        <div className="mt-4 mb-8 text-center">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-sm text-lime hover:text-forest transition-colors"
          >
            ← Back to Dashboard
          </Link>
        </div>
      </main>

      <TaskDetailPanel
        task={selectedTask}
        onClose={() => setSelectedTask(null)}
        onMarkComplete={handleMarkComplete}
        completedTaskIds={completedTaskIds}
      />
    </>
  );
}
