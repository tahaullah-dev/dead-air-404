import Link from "next/link";
import { STATIONS } from "@/lib/frequencies";

interface StationShellProps {
  currentPath: string;
  freqLabel: string;
  callsign: string;
  title: string;
  lead: string;
  children: React.ReactNode;
}

export default function StationShell({
  currentPath,
  freqLabel,
  callsign,
  title,
  lead,
  children,
}: StationShellProps) {
  return (
    <div
      style={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        background: "var(--col-ground)",
        fontFamily: "var(--font-mono)",
      }}
    >
      <header className="console-header">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--sp-3)",
            flexWrap: "wrap",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              background: "var(--col-red-bg)",
              color: "var(--col-red-text)",
              fontSize: "11px",
              fontWeight: 700,
              padding: "4px 10px",
              borderRadius: "var(--r-sm)",
            }}
          >
            ON AIR
          </span>
          <Link
            href="/"
            style={{
              color: "var(--col-bone)",
              fontSize: "12px",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            STATION W-404 {"//"} {freqLabel}
          </Link>
        </div>

        <nav
          aria-label="Active station frequencies"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--sp-2)",
            flexWrap: "wrap",
          }}
        >
          {STATIONS.map((st) => {
            const active = st.path === currentPath;
            return (
              <Link
                key={st.path}
                href={st.path}
                className="tactile-btn"
                aria-current={active ? "page" : undefined}
                style={{
                  background: active ? "var(--col-phosphor)" : "var(--col-panel)",
                  color: active ? "var(--col-ground)" : "var(--col-bone)",
                  border: `1px solid ${
                    active ? "var(--col-phosphor)" : "var(--col-border-strong)"
                  }`,
                  fontSize: "11px",
                  fontWeight: active ? 700 : 500,
                  padding: "6px 12px",
                  borderRadius: "var(--r-md)",
                  textDecoration: "none",
                  minHeight: "44px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <span style={{ fontVariantNumeric: "tabular-nums", opacity: 0.85 }}>
                  {st.freq.toFixed(1)}
                </span>
                <span>{st.label}</span>
              </Link>
            );
          })}
        </nav>
      </header>

      <main
        id="main-content"
        style={{
          flex: 1,
          width: "100%",
          maxWidth: "960px",
          margin: "0 auto",
          padding: "var(--sp-8) var(--sp-6)",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div style={{ marginBottom: "var(--sp-8)" }}>
          <div
            style={{
              color: "var(--col-phosphor)",
              fontSize: "12px",
              fontWeight: 700,
              marginBottom: "var(--sp-2)",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {callsign} {"//"} {freqLabel}
          </div>

          <h1
            style={{
              fontFamily: "var(--font-serif)",
              color: "var(--col-bone)",
              fontSize: "clamp(32px, 5vw, 56px)",
              fontWeight: 700,
              lineHeight: 1.1,
              margin: "0 0 var(--sp-4)",
              overflowWrap: "break-word",
              minWidth: 0,
            }}
          >
            {title}
          </h1>

          <p
            style={{
              color: "var(--col-secondary)",
              fontSize: "14px",
              lineHeight: 1.7,
              maxWidth: "600px",
              margin: 0,
            }}
          >
            {lead}
          </p>
        </div>

        <div style={{ flex: 1 }}>{children}</div>

        <footer
          style={{
            marginTop: "var(--sp-12)",
            paddingTop: "var(--sp-4)",
            borderTop: "1px solid var(--col-border)",
            color: "var(--col-secondary)",
            fontSize: "11px",
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "var(--sp-2)",
          }}
        >
          <span>DEAD AIR 404 {"//"} Last Transmission · W-404 Broadcast Network</span>
          <span>Test a silent route (e.g. /lost-relay) to inspect HTTP 404 receiver</span>
        </footer>
      </main>
    </div>
  );
}
