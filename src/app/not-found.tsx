/**
 * DEAD AIR 404 // Last Transmission
 * Next.js App Router not-found.tsx
 *
 * This file is served with HTTP 404 Not Found status automatically
 * by Next.js App Router. No rewrites needed.
 */

import { Metadata } from "next";
import DeadAir404Client from "@/components/DeadAir404Client";

export const metadata: Metadata = {
  title: "404.0 kHz — Carrier Signal Lost // STATION W-404",
  description:
    "The requested frequency has gone off-air. Sweep the tuning dial to recover the final broadcast or navigate to an active station.",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return <DeadAir404Client />;
}
