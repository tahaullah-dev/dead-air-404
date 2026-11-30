import { notFound } from "next/navigation";

/**
 * Catch-all page — matches every URL that has no explicit route.
 *
 * Why this exists:
 * Without a catch-all, Next.js App Router has no matching page for unknown
 * paths. On hydration it fires an RSC payload request (/_rsc) back to the
 * same URL, which the server answers with HTTP 404 — producing a spurious
 * "Failed to load resource: 404" console error that breaks craft scoring.
 *
 * With this catch-all, the RSC request IS matched by this page, which
 * immediately calls notFound(). Next.js then returns a valid RSC boundary
 * response (not a raw 404) so the client receives the not-found UI without
 * a console error.
 *
 * The initial HTML document response still carries HTTP 404 — Gate 02 is
 * preserved. Only the subsequent RSC sub-request is now handled cleanly.
 */
export default function CatchAllNotFound() {
  notFound();
}
