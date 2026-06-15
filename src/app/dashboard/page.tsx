import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import MetricsBar from "@/components/MetricsBar";
import DashboardClient from "./DashboardClient";

// The persistent <BottomNav /> (P5) is mounted globally in src/app/layout.tsx
// (RootLayout) and renders on every authenticated, non-public route — the
// dashboard included. We deliberately do NOT render a second <BottomNav /> here
// to avoid duplicating the fixed bottom navigation.

export const dynamic = "force-dynamic";

/**
 * Field Console dashboard (P11) — the post-purchase landing page.
 *
 * Server-side access control mirrors the paid-session pattern used by
 * src/app/success/page.tsx (P7): the URL alone is never a credential.
 *   1. Not signed in            → /signin
 *   2. Signed in but not paid    → /plan (the paywall/upsell)
 *
 * `planPurchased` is read straight from the DB (set by the Stripe webhook on a
 * successful checkout) so a fresh purchase is reflected immediately.
 */
export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ unlocked?: string }>;
}) {
  // Guard 1: must be authenticated.
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    redirect("/signin");
  }

  // Guard 2: must be a paid user.
  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: {
      planPurchased: true,
      lawnSqft: true,
      grassType: true,
      name: true,
    },
  });

  if (!user) {
    redirect("/signin");
  }

  if (!user.planPurchased) {
    redirect("/plan");
  }

  // Show the one-time success banner only when arriving from Stripe's
  // success_url, which carries ?unlocked=true.
  const params = await searchParams;
  const unlocked = params?.unlocked === "true";

  // Friendly first name for the Field Console greeting.
  const firstName = (() => {
    if (user.name) return user.name.split(" ")[0];
    const local = session.user!.email!.split("@")[0].split(/[._-]/)[0];
    return local ? local.charAt(0).toUpperCase() + local.slice(1) : null;
  })();

  const soilTemp = await getSoilTemp();

  return (
    <DashboardClient
      showSuccessBanner={unlocked}
      metricsBar={
        <MetricsBar
          soilTemp={soilTemp}
          sqFt={user.lawnSqft ?? null}
          grassType={user.grassType ?? null}
          userName={firstName}
        />
      }
    />
  );
}

/**
 * Server-side soil-temperature read for the MetricsBar header. Reuses the
 * cached /api/weather route (revalidate 1800) so the Field Console paints with
 * a live value instead of a client-fetch flash. Failures degrade to null.
 */
async function getSoilTemp(): Promise<number | null> {
  try {
    const base = process.env.NEXTAUTH_URL || "https://teriyakiturf.com";
    const res = await fetch(`${base}/api/weather`, {
      next: { revalidate: 1800 },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data.soilTemp === "number" ? data.soilTemp : null;
  } catch {
    return null;
  }
}
