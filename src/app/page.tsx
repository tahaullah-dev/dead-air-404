import Link from "next/link";
import type { Metadata } from "next";
import StationShell from "@/components/StationShell";
import { STATIONS } from "@/lib/frequencies";

export const metadata: Metadata = {
  title: "STATION W-404 // Main Tower (400.0 kHz)",
  description: "Welcome to the W-404 broadcast network. All active stations operational.",
};

export default function Home() {
  return (
    <StationShell
      currentPath="/"
      freqLabel="400.0 kHz"
      callsign="MAIN TOWER"
      title="Last Transmission"
      lead="Primary carrier for the W-404 shortwave network. All active relay stations are broadcasting below. Any unmapped frequency returns HTTP 404 and opens the receiver console."
    >
      <section aria-label="Active station directory" style={{ marginBottom: "var(--sp-8)" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))",
            gap: "var(--sp-3)",
          }}
        >
          {STATIONS.slice(1).map((st) => (
            <Link key={st.path} href={st.path} className="station-card">
              <span
                style={{
                  color: "var(--col-phosphor)",
                  fontSize: "12px",
                  fontWeight: 700,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {st.freq.toFixed(1)} kHz
              </span>
              <span
                style={{
                  color: "var(--col-bone)",
                  fontFamily: "var(--font-serif)",
                  fontSize: "22px",
                  fontWeight: 700,
                }}
              >
                {st.label}
              </span>
              <span
                style={{
                  color: "var(--col-secondary)",
                  fontSize: "11px",
                  marginTop: "auto",
                }}
              >
                {st.callsign} · {st.path}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section
        aria-label="Test dead-air frequencies"
        style={{
          background: "var(--col-faceplate)",
          border: "1px solid var(--col-border)",
          borderRadius: "var(--r-lg)",
          padding: "var(--sp-4)",
        }}
      >
        <div
          style={{
            color: "var(--col-red-ink)",
            fontSize: "11px",
            fontWeight: 700,
            marginBottom: "var(--sp-2)",
          }}
        >
          Silent carrier test probes (HTTP 404)
        </div>
        <p
          style={{
            color: "var(--col-secondary)",
            fontSize: "12px",
            margin: "0 0 var(--sp-3)",
          }}
        >
          Inspect the W-404 receiver on a shallow missing path, a nested path with a live parent relay, or a typo path.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--sp-2)" }}>
          {[
            { href: "/ghost-signal", label: "/ghost-signal" },
            { href: "/projects/2026/lost-relay", label: "/projects/2026/lost-relay" },
            { href: "/abotu", label: "/abotu (typo diff)" },
          ].map((probe) => (
            <Link
              key={probe.href}
              href={probe.href}
              className="tactile-btn"
              style={{
                background: "var(--col-panel)",
                border: "1px solid var(--col-border-strong)",
                color: "var(--col-bone)",
                fontSize: "12px",
                padding: "8px 14px",
                borderRadius: "var(--r-md)",
                textDecoration: "none",
                minHeight: "44px",
                display: "inline-flex",
                alignItems: "center",
              }}
            >
              {probe.label} →
            </Link>
          ))}
        </div>
      </section>
    </StationShell>
  );
}
