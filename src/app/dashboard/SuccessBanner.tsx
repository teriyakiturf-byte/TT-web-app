"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * One-time post-purchase success banner (P11).
 *
 * Rendered only when the dashboard is reached with `?unlocked=true` (the
 * Stripe success_url). It is intentionally ephemeral:
 *
 *   1. After 100ms it strips `?unlocked=true` from the URL via router.replace
 *      so a refresh or back-navigation never replays the banner.
 *   2. After 4000ms it fades out (opacity transition), then unmounts so it
 *      leaves no empty gap above the plan.
 */
export default function SuccessBanner() {
  const router = useRouter();
  const [visible, setVisible] = useState(true);
  const [removed, setRemoved] = useState(false);

  useEffect(() => {
    // Clean the one-time param out of the URL.
    const clean = setTimeout(() => router.replace("/dashboard"), 100);
    // Begin the fade after the banner has been seen.
    const fade = setTimeout(() => setVisible(false), 4000);
    // Remove from the DOM once the fade transition has finished.
    const remove = setTimeout(() => setRemoved(true), 4800);

    return () => {
      clearTimeout(clean);
      clearTimeout(fade);
      clearTimeout(remove);
    };
  }, [router]);

  if (removed) return null;

  return (
    <div
      role="status"
      aria-hidden={!visible}
      className={`bg-lime rounded-[16px] px-5 py-4 mb-4 text-center transition-opacity duration-700 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <p className="font-bebas text-[32px] text-forest-deep leading-none">
        YOUR KC LAWN PLAN IS UNLOCKED.
      </p>
      <p className="font-dm text-[14px] text-forest mt-1">
        Here&apos;s what to do this week →
      </p>
    </div>
  );
}
