import Link from "next/link";
import type { Metadata } from "next";
import StationShell from "@/components/StationShell";

export const metadata: Metadata = {
  title: "Projects // STATION W-404 (436.0 kHz)",
  description: "Works archive — 436.0 kHz",
};

const TRANSMISSIONS = [
  { id: "TX-01", name: "CRO-7 Phosphor Scope", desc: "Vector beam oscilloscope with carrier-to-glyph waveform morphing." },
  { id: "TX-02", name: "Pink Noise Shortwave Synth", desc: "Pure Web Audio API static generator with smooth harmonic lock ducking." },
  { id: "TX-03", name: "Segment Autopsy Engine", desc: "Path-segment analyzer identifying deepest surviving relays and typo diffs." },
];

export default function Projects() {
  return (
    <StationShell
      currentPath="/projects"
      freqLabel="436.0 kHz"
      callsign="WORKS ARCHIVE"
      title="Projects"
      lead="Active transmissions and receiver hardware modules maintained on the 436.0 kHz relay."
    >
      <div style={{ display: "grid", gap: "var(--sp-3)" }}>
        {TRANSMISSIONS.map((tx) => (
          <div
            key={tx.id}
            style={{
              background: "var(--col-faceplate)",
              border: "1px solid var(--col-border)",
              borderRadius: "var(--r-lg)",
              padding: "var(--sp-4)",
            }}
          >
            <div style={{ color: "var(--col-phosphor)", fontSize: "11px", fontWeight: 700 }}>
              {tx.id}
            </div>
            <div
              style={{
                color: "var(--col-bone)",
                fontFamily: "var(--font-serif)",
                fontSize: "20px",
                fontWeight: 700,
                margin: "4px 0",
              }}
            >
              {tx.name}
            </div>
            <div style={{ color: "var(--col-secondary)", fontSize: "13px" }}>{tx.desc}</div>
          </div>
        ))}
        <div>
          <Link
            href="/projects/2026/lost-relay"
            className="tactile-btn"
            style={{
              color: "var(--col-amber)",
              fontSize: "12px",
              textDecoration: "underline",
              minHeight: "44px",
              display: "inline-flex",
              alignItems: "center",
            }}
          >
            Test nested missing relay: /projects/2026/lost-relay →
          </Link>
        </div>
      </div>
    </StationShell>
  );
}
