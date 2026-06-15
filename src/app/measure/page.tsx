"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Nav from "@/components/Nav";
import LawnMeasurementMap from "@/components/LawnMeasurementMap";
import CreateAccountModal from "@/components/CreateAccountModal";
import ToastNotification from "@/components/ui/ToastNotification";
import { useUserState } from "@/hooks/useUserState";
import { calculateSavings } from "@/types";
import type { ToastType } from "@/types";

export default function MeasurePage() {
  const router = useRouter();
  const { update: updateSession } = useSession();
  const { isGuest, isPaid, markFree } = useUserState();
  const [sqft, setSqft] = useState("");
  const [measured, setMeasured] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: ToastType; message: string } | null>(
    null
  );
  const savings = sqft ? calculateSavings(Number(sqft)) : null;

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (sqft) setMeasured(true);
  }

  async function handleSaveCta() {
    // Save sqft to localStorage regardless — keeps the value around for guests
    // who haven't created an account yet, and as a fallback for useUserState.
    if (sqft) localStorage.setItem("tt_sqft", sqft);

    if (isGuest) {
      setShowModal(true);
      return;
    }

    // Logged-in user: persist sqFt to their profile via the existing profile
    // route, then surface the refreshed savings estimate and re-sync the
    // session so the dashboard MetricsBar pills repaint with the new value.
    const sqFtNum = Number(sqft);
    if (!sqFtNum || saving) return;
    setSaving(true);

    try {
      const res = await fetch("/api/user/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lawnSqft: sqFtNum }),
      });

      if (!res.ok) {
        setSaving(false);
        setToast({
          type: "error",
          message: "Couldn't save your lawn size — please try again.",
        });
        return;
      }

      // Savings range, rounded to the nearest $10 — mirrors the derived pill in
      // MetricsBar so the toast and the pill always agree.
      const lo = Math.round((sqFtNum * 0.14) / 10) * 10;
      const hi = Math.round((sqFtNum * 0.19) / 10) * 10;
      setToast({
        type: "success",
        message: `Savings estimate updated — $${lo.toLocaleString()}–$${hi.toLocaleString()}/yr`,
      });

      // Re-read the JWT (the auth callback reloads lawnSqft from the DB) and
      // revalidate the route so MetricsBar's sqFt + savings pills pick up the
      // new value — the savings pill transitions out of its dashed pending state.
      await updateSession();
      router.refresh();

      // Land the user on the page that actually renders MetricsBar so the
      // freshly calculated savings pill is the first thing they see.
      const target = isPaid ? "/dashboard" : "/plan";
      setTimeout(() => router.push(target), 1300);
    } catch {
      setSaving(false);
      setToast({
        type: "error",
        message: "Couldn't save your lawn size — please try again.",
      });
    }
  }

  function handleAccountCreated(email: string) {
    markFree(email);
    if (sqft) localStorage.setItem("tt_sqft", sqft);
    setShowModal(false);
    router.push("/onboarding?step=3");
  }

  return (
    <>
      <Nav userState="guest" />

      <main className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="font-display text-hero text-forest text-center">
          Measure Your Lawn
        </h1>
        <p className="text-sm text-muted text-center mt-2">
          Tap to draw your lawn boundary. Click first point to close.
        </p>

        {/* Map area */}
        <div className="mt-6">
          <LawnMeasurementMap
            onMeasurementComplete={(val) => {
              setSqft(String(val));
              setMeasured(true);
            }}
            initialSqft={sqft ? Number(sqft) : undefined}
          />
        </div>

        {/* Manual input fallback */}
        <form
          onSubmit={handleManualSubmit}
          className="mt-6 rounded-xl border border-border bg-white p-5"
        >
          <label className="font-mono text-xs text-muted uppercase tracking-wide">
            Enter Lawn Size (sq ft)
          </label>
          <div className="flex gap-3 mt-2">
            <input
              id="manual-input"
              type="number"
              value={sqft}
              onChange={(e) => {
                setSqft(e.target.value);
                setMeasured(false);
              }}
              placeholder="e.g. 5000"
              className="flex-1 rounded-lg border-2 border-border bg-cream px-4 py-2 font-mono text-lg focus:border-lime focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-lime px-5 py-2 font-display text-white uppercase tracking-wider hover:bg-lime/90 transition-colors"
            >
              Calculate
            </button>
          </div>
        </form>

        {/* Result display */}
        {measured && sqft && (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl bg-forest p-6 text-center text-white">
              <p className="font-display text-5xl">{Number(sqft).toLocaleString()}</p>
              <p className="font-mono text-sm text-lime mt-1">square feet</p>
            </div>

            {/* Savings card */}
            {savings && (
              <div className="rounded-xl border border-border bg-white p-5">
                <p className="font-mono text-[10px] uppercase tracking-widest text-muted mb-2">
                  Your Estimated Savings
                </p>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div>
                    <p className="font-display text-2xl text-muted">
                      ~${savings.annualProCost}
                    </p>
                    <p className="font-mono text-[10px] text-muted">
                      TruGreen/yr
                    </p>
                  </div>
                  <div>
                    <p className="font-display text-2xl text-lime">
                      ~${savings.annualDiyCost}
                    </p>
                    <p className="font-mono text-[10px] text-muted">
                      DIY w/ plan/yr
                    </p>
                  </div>
                  <div>
                    <p className="font-display text-2xl text-forest">
                      ~${savings.annualSavings}
                    </p>
                    <p className="font-mono text-[10px] text-forest font-medium">
                      You save/yr
                    </p>
                  </div>
                </div>
              </div>
            )}

            <button
              onClick={handleSaveCta}
              disabled={saving}
              className="block w-full text-center rounded-xl bg-orange px-6 py-3 font-display text-lg text-white uppercase tracking-wider hover:bg-orange/90 transition-colors disabled:opacity-60"
            >
              {isGuest
                ? "Save This Measurement — Create Free Account →"
                : saving
                  ? "Saving…"
                  : "Save & See My Plan →"}
            </button>
          </div>
        )}
      </main>

      <CreateAccountModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSuccess={handleAccountCreated}
        entryPoint="measurement"
        prefillData={{ lawnSqft: sqft ? Number(sqft) : undefined }}
      />

      {toast && (
        <ToastNotification
          type={toast.type}
          message={toast.message}
          onDismiss={() => setToast(null)}
        />
      )}
    </>
  );
}
