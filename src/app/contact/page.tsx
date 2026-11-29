import type { Metadata } from "next";
import StationShell from "@/components/StationShell";

export const metadata: Metadata = {
  title: "Contact // STATION W-404 (472.8 kHz)",
  description: "Signal exchange — 472.8 kHz",
};

export default function Contact() {
  return (
    <StationShell
      currentPath="/contact"
      freqLabel="472.8 kHz"
      callsign="SIGNAL EXCHANGE"
      title="Contact"
      lead="Open return frequency for station W-404 operator dispatches and relay reports."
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
        <p style={{ margin: "0 0 var(--sp-2)" }}>
          Operator desk frequency: <strong style={{ color: "var(--col-phosphor)" }}>472.8 kHz</strong>
        </p>
        <p style={{ margin: 0, color: "var(--col-secondary)" }}>
          Monitoring hours: 00:00 – 05:00 UTC nightly. Watch status: carrier nominal.
        </p>
      </div>
    </StationShell>
  );
}
