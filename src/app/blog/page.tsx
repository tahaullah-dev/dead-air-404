import type { Metadata } from "next";
import StationShell from "@/components/StationShell";

export const metadata: Metadata = {
  title: "Blog // STATION W-404 (454.2 kHz)",
  description: "Dispatch bureau — 454.2 kHz",
};

export default function Blog() {
  return (
    <StationShell
      currentPath="/blog"
      freqLabel="454.2 kHz"
      callsign="DISPATCH BUREAU"
      title="Blog"
      lead="Field dispatches on nocturnal radio architecture, genuine HTTP 404 semantics, and tactile browser interfaces."
    >
      <div
        style={{
          background: "var(--col-faceplate)",
          border: "1px solid var(--col-border)",
          borderRadius: "var(--r-lg)",
          padding: "var(--sp-6)",
          color: "var(--col-bone)",
          fontSize: "13px",
          lineHeight: 1.75,
        }}
      >
        <div style={{ color: "var(--col-amber)", fontSize: "11px", fontWeight: 700, marginBottom: "var(--sp-2)" }}>
          DISPATCH 04 // LATE NIGHT SIGN-OFFS
        </div>
        <p style={{ margin: 0, color: "var(--col-secondary)" }}>
          Every dead URL carries a deterministic echo frequency in the 400.0–499.9 kHz band. Sweeping across unmapped territory surfaces quiet paper-log transcripts without disturbing the operator.
        </p>
      </div>
    </StationShell>
  );
}
