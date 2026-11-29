import type { Metadata } from "next";
import StationShell from "@/components/StationShell";

export const metadata: Metadata = {
  title: "About // STATION W-404 (418.5 kHz)",
  description: "Biography relay — 418.5 kHz",
};

export default function About() {
  return (
    <StationShell
      currentPath="/about"
      freqLabel="418.5 kHz"
      callsign="BIOGRAPHY RELAY"
      title="About"
      lead="This relay documents the W-404 shortwave receiver network, its carrier architecture, and the quiet signal logs preserved between active broadcasts."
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
        <p style={{ margin: "0 0 var(--sp-3)" }}>
          STATION W-404 operates five continuous carrier channels between 400.0 and 472.8 kHz. Each route on the network is assigned a fixed phosphor notch on the receiver dial.
        </p>
        <p style={{ margin: 0, color: "var(--col-secondary)" }}>
          When a visitor tunes to an unallocated URL, the server emits a genuine HTTP 404 response and hands control to the nocturnal receiver console so no listener is left stranded in silent dead air.
        </p>
      </div>
    </StationShell>
  );
}
