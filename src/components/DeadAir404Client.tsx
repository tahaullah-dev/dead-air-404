"use client";

import { useState, useEffect, useCallback, useRef, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Oscilloscope from "@/components/Oscilloscope";
import { useAudioSynth } from "@/hooks/useAudioSynth";
import {
  STATIONS,
  DEAD_FREQ,
  pathToFrequency,
  nearestStation,
  signalStrength,
  fuzzyMatchRoutes,
  findSurvivingParent,
  computeCharDiff,
  getSignoff,
  formatFreq,
  getRestrictedPathLabel,
  EDGE_SIGNOFF,
  KONAMI_INTERCEPT,
  Station,
} from "@/lib/frequencies";

const LOGBOOK_KEY = "dead-air-404-logbook";
const LOGBOOK_EVENT = "dead-air-404-logbook-change";

interface LogbookEntry {
  path: string;
  fragmentFreq: number;
}

const EMPTY_LOGBOOK: LogbookEntry[] = [];
let cachedRawLogbook = "";
let cachedParsedLogbook: LogbookEntry[] = EMPTY_LOGBOOK;

function getLogbookSnapshot(): LogbookEntry[] {
  if (typeof window === "undefined") return EMPTY_LOGBOOK;
  try {
    const raw = sessionStorage.getItem(LOGBOOK_KEY) || "";
    if (raw === cachedRawLogbook) return cachedParsedLogbook;
    cachedRawLogbook = raw;
    if (!raw) {
      cachedParsedLogbook = EMPTY_LOGBOOK;
      return cachedParsedLogbook;
    }
    const parsed = JSON.parse(raw);
    cachedParsedLogbook = Array.isArray(parsed)
      ? parsed.filter(
          (item): item is LogbookEntry =>
            typeof item === "object" &&
            item !== null &&
            typeof item.path === "string" &&
            typeof item.fragmentFreq === "number"
        )
      : EMPTY_LOGBOOK;
    return cachedParsedLogbook;
  } catch {
    return EMPTY_LOGBOOK;
  }
}

function subscribeLogbook(callback: () => void) {
  window.addEventListener(LOGBOOK_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(LOGBOOK_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function recordInLogbook(pathname: string) {
  if (typeof window === "undefined") return;
  const current = getLogbookSnapshot();
  if (current[0]?.path === pathname) return;
  const fragmentFreq = pathToFrequency(pathname);
  const filtered = current.filter((item) => item.path !== pathname);
  const updated = [{ path: pathname, fragmentFreq }, ...filtered].slice(0, 8);
  try {
    sessionStorage.setItem(LOGBOOK_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event(LOGBOOK_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

function subscribeReducedMotion(callback: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const noopSubscribe = () => () => {};

export default function DeadAir404Client() {
  const nextPathname = usePathname();
  const pathname = useSyncExternalStore(
    noopSubscribe,
    () => window.location.pathname || nextPathname || "/404",
    () => nextPathname || "/404"
  );
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );
  const logbook = useSyncExternalStore(
    subscribeLogbook,
    getLogbookSnapshot,
    () => EMPTY_LOGBOOK
  );

  const fragmentFreq = pathToFrequency(pathname);

  // Start tuned to 404.0 kHz ("404.0 kHz — Carrier signal lost")
  const [tuning, setTuning] = useState<number>(DEAD_FREQ);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // ── Easter Egg State ────────────────────────────────────────────────────────
  // EGG 1: Konami Code — ↑↑↓↓←→←→BA
  const [konamiVisible, setKonamiVisible] = useState(false);
  const konamiSeqRef = useRef<string[]>([]);
  const KONAMI_CODE = ["ArrowUp","ArrowUp","ArrowDown","ArrowDown","ArrowLeft","ArrowRight","ArrowLeft","ArrowRight","b","a"];

  // EGG 3: W-404 callsign click counter (4 clicks → Morse blink)
  const [callsignClicks, setCallsignClicks] = useState(0);
  const [morseActive, setMorseActive] = useState(false);
  const callsignTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // EGG 5: Idle timer — 90 s without touching the dial
  const [operatorAbsent, setOperatorAbsent] = useState(false);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // ───────────────────────────────────────────────────────────────────────────

  const scaleRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ startX: number; startFreq: number } | null>(null);
  const autoLockTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const nearest = nearestStation(tuning);
  const strength = signalStrength(tuning, nearest.freq);
  const isLocked = strength >= 0.72;
  const lockedStation: Station | null = isLocked ? nearest : null;

  const liveAnnouncement =
    isLocked && lockedStation
      ? `Signal bridged on ${lockedStation.label} (${lockedStation.callsign}) at ${formatFreq(
          lockedStation.freq
        )}. Enter Broadcast Route link available.`
      : "";

  const pathSegments = pathname.split("/").filter(Boolean);
  const fuzzyMatches = fuzzyMatchRoutes(pathname);
  const closestFuzzy = fuzzyMatches[0];
  const hasTypoMatch =
    Boolean(closestFuzzy) &&
    closestFuzzy.path !== "/" &&
    (closestFuzzy.distance <= 2 ||
      (closestFuzzy.distance <= 3 &&
        (pathSegments[pathSegments.length - 1]?.length ?? 0) >= 5));
  const survivingParent = findSurvivingParent(pathname);
  const signoff = getSignoff(tuning);

  // ── Easter Egg Derived State ────────────────────────────────────────────────
  // EGG 2: 499.9 kHz "The Edge"
  const isAtEdge = tuning >= 499.8;

  // EGG 4: Restricted path detection
  const restrictedLabel = getRestrictedPathLabel(pathname);

  // EGG 1: Konami Code keyboard listener
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const seq = konamiSeqRef.current;
      seq.push(e.key);
      if (seq.length > KONAMI_CODE.length) seq.shift();
      if (seq.join(",") === KONAMI_CODE.join(",")) {
        setKonamiVisible(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // EGG 3: Callsign click handler — 4 rapid clicks triggers Morse blink
  const handleCallsignClick = useCallback(() => {
    if (callsignTimerRef.current) clearTimeout(callsignTimerRef.current);
    setCallsignClicks((n) => {
      const next = n + 1;
      if (next >= 4) {
        setMorseActive(true);
        callsignTimerRef.current = setTimeout(() => setMorseActive(false), 6000);
        return 0;
      }
      callsignTimerRef.current = setTimeout(() => setCallsignClicks(0), 1200);
      return next;
    });
  }, []);

  // EGG 5: Idle timer — reset on any tuning interaction
  const resetIdleTimer = useCallback(() => {
    setOperatorAbsent(false);
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    idleTimerRef.current = setTimeout(() => setOperatorAbsent(true), 90_000);
  }, []);

  useEffect(() => {
    resetIdleTimer();
    return () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // ───────────────────────────────────────────────────────────────────────────

  const lostTail =
    survivingParent.path === "/"
      ? pathname
      : pathname.slice(survivingParent.path.length) || pathname;

  useAudioSynth({
    enabled: soundEnabled,
    frequency: tuning,
    signalStrength: strength,
  });

  useEffect(() => {
    if (pathname) {
      recordInLogbook(pathname);
    }
  }, [pathname]);

  const stopAutoLock = useCallback(() => {
    if (autoLockTimerRef.current) {
      clearInterval(autoLockTimerRef.current);
      autoLockTimerRef.current = null;
    }
  }, []);

  const handleTuningChange = useCallback(
    (val: number) => {
      stopAutoLock();
      const clamped = Math.round(Math.max(400, Math.min(499.9, val)) * 10) / 10;
      setTuning(clamped);
      resetIdleTimer();
    },
    [stopAutoLock, resetIdleTimer]
  );

  useEffect(() => {
    const el = scaleRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      stopAutoLock();
      const step = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      const delta = step > 0 ? 0.2 : -0.2;
      setTuning((prev) =>
        Math.round(Math.max(400, Math.min(499.9, prev + delta)) * 10) / 10
      );
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [stopAutoLock]);

  const handleAutoLock = useCallback(() => {
    stopAutoLock();
    const target = nearestStation(tuning).freq;
    if (reducedMotion || Math.abs(tuning - target) < 0.15) {
      setTuning(target);
      return;
    }

    autoLockTimerRef.current = setInterval(() => {
      setTuning((prev) => {
        const diff = target - prev;
        if (Math.abs(diff) <= 0.35) {
          stopAutoLock();
          return target;
        }
        const step = diff > 0 ? Math.max(0.2, diff * 0.22) : Math.min(-0.2, diff * 0.22);
        return Math.round((prev + step) * 10) / 10;
      });
    }, 24);
  }, [tuning, reducedMotion, stopAutoLock]);

  useEffect(() => () => stopAutoLock(), [stopAutoLock]);

  const updateFromClientX = useCallback(
    (clientX: number) => {
      if (!dragRef.current || !scaleRef.current) return;
      const rect = scaleRef.current.getBoundingClientRect();
      const dx = clientX - dragRef.current.startX;
      const freqDelta = (dx / Math.max(1, rect.width)) * 100;
      handleTuningChange(dragRef.current.startFreq + freqDelta);
    },
    [handleTuningChange]
  );

  const handleScaleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      stopAutoLock();
      const rect = scaleRef.current?.getBoundingClientRect();
      if (rect) {
        const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const clickedFreq = Math.round((400 + pct * 99.9) * 10) / 10;
        setTuning(clickedFreq);
        dragRef.current = { startX: e.clientX, startFreq: clickedFreq };
      } else {
        dragRef.current = { startX: e.clientX, startFreq: tuning };
      }
    },
    [tuning, stopAutoLock]
  );

  useEffect(() => {
    const onMove = (e: MouseEvent) => updateFromClientX(e.clientX);
    const onUp = () => {
      dragRef.current = null;
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [updateFromClientX]);

  const handleScaleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      stopAutoLock();
      const touch = e.touches[0];
      const rect = scaleRef.current?.getBoundingClientRect();
      if (rect) {
        const pct = Math.max(0, Math.min(1, (touch.clientX - rect.left) / rect.width));
        const touchedFreq = Math.round((400 + pct * 99.9) * 10) / 10;
        setTuning(touchedFreq);
        dragRef.current = { startX: touch.clientX, startFreq: touchedFreq };
      } else {
        dragRef.current = { startX: touch.clientX, startFreq: tuning };
      }
    },
    [tuning, stopAutoLock]
  );

  const handleScaleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      updateFromClientX(e.touches[0].clientX);
    },
    [updateFromClientX]
  );

  const signalDb = Math.round(-96 + strength * 72);

  const diffSource =
    pathSegments.length > 0 ? "/" + pathSegments[pathSegments.length - 1] : pathname;
  const charDiffTokens = hasTypoMatch
    ? computeCharDiff(diffSource, closestFuzzy.path)
    : [];

  return (
    <>
      <div
        aria-live="polite"
        aria-atomic="true"
        className="visually-hidden"
        role="status"
      >
        {liveAnnouncement}
      </div>

      <div className="console-shell">
        <header className="console-header">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--sp-3)",
              flexWrap: "wrap",
              minWidth: 0,
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: isLocked ? "var(--col-phosphor)" : "var(--col-red-bg)",
                color: isLocked ? "var(--col-ground)" : "var(--col-red-text)",
                fontSize: "11px",
                fontWeight: 700,
                padding: "4px 10px",
                borderRadius: "var(--r-sm)",
                flexShrink: 0,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: "7px",
                  height: "7px",
                  borderRadius: "50%",
                  background: isLocked ? "var(--col-ground)" : "var(--col-red-text)",
                  display: "inline-block",
                }}
              />
              {isLocked ? "SIGNAL BRIDGED" : "DEAD AIR"}
            </span>

            <span
              style={{
                color: morseActive ? "var(--col-phosphor)" : "var(--col-bone)",
                fontSize: "12px",
                fontWeight: 700,
                overflowWrap: "break-word",
                minWidth: 0,
                cursor: "pointer",
                userSelect: "none",
                animation: morseActive ? "morse-blink 0.4s step-end infinite" : "none",
                transition: "color 0.2s",
              }}
              onClick={handleCallsignClick}
              title="· · ·  — — —  · · ·"
              aria-label="Station W-404 callsign"
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") handleCallsignClick(); }}
            >
              STATION W-404 {"//"} FINAL TRANSMISSION RECEIVER
            </span>

            <span
              style={{
                color: "var(--col-secondary)",
                fontSize: "11px",
              }}
            >
              [HTTP 404 — CARRIER SILENT]
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--sp-2)",
              flexWrap: "wrap",
            }}
          >
            <button
              type="button"
              className="tactile-btn"
              onClick={() => setSoundEnabled((prev) => !prev)}
              aria-pressed={soundEnabled}
              style={{
                background: soundEnabled ? "var(--col-amber-dim)" : "var(--col-panel)",
                border: `1px solid ${soundEnabled ? "var(--col-amber)" : "var(--col-border-strong)"}`,
                color: soundEnabled ? "var(--col-amber)" : "var(--col-bone)",
                fontFamily: "var(--font-mono)",
                fontSize: "11px",
                fontWeight: 500,
                padding: "0 var(--sp-3)",
                borderRadius: "var(--r-md)",
                cursor: "pointer",
                minHeight: "44px",
                display: "inline-flex",
                alignItems: "center",
              }}
            >
              [ SOUND: {soundEnabled ? "ON" : "OFF"} ]
            </button>

            <Link
              href="/"
              className="tactile-btn"
              style={{
                background: "var(--col-bone)",
                color: "var(--col-ground)",
                border: "1px solid var(--col-bone)",
                fontFamily: "var(--font-mono)",
                fontSize: "11px",
                fontWeight: 700,
                padding: "0 var(--sp-3)",
                borderRadius: "var(--r-md)",
                textDecoration: "none",
                minHeight: "44px",
                display: "inline-flex",
                alignItems: "center",
              }}
            >
              [ RETURN TO MAIN TOWER (/) ]
            </Link>
          </div>
        </header>

        <main id="main-content" className="console-grid">
          <section
            aria-label="Shortwave Receiver and Tuning Dial"
            className="console-left"
          >
            <div
              style={{
                padding: "var(--sp-4) var(--sp-5)",
                borderBottom: "1px solid var(--col-border)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  gap: "var(--sp-3)",
                  flexWrap: "wrap",
                  marginBottom: "var(--sp-2)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "var(--sp-3)" }}>
                  <span
                    style={{
                      color: "var(--col-phosphor)",
                      fontSize: "11px",
                      fontWeight: 700,
                    }}
                  >
                    CRO-7 PHOSPHOR OSCILLOSCOPE
                  </span>
                  <span
                    style={{
                      color: "var(--col-secondary)",
                      fontSize: "11px",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {signalDb} dBm
                  </span>
                </div>

                <div
                  style={{
                    color: isLocked ? "var(--col-phosphor)" : "var(--col-amber)",
                    fontSize: "20px",
                    fontWeight: 700,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {formatFreq(tuning)}
                </div>
              </div>

              <div style={{ height: "clamp(150px, 23vh, 210px)" }}>
                <Oscilloscope
                  frequency={tuning}
                  isLocked={isLocked}
                  reducedMotion={reducedMotion}
                />
              </div>

              <div
                style={{
                  marginTop: "var(--sp-3)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "var(--sp-3)",
                  flexWrap: "wrap",
                  minHeight: "44px",
                }}
              >
                {isLocked && lockedStation ? (
                  <>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "var(--sp-2)",
                        color: "var(--col-phosphor)",
                        fontSize: "12px",
                        fontWeight: 700,
                      }}
                    >
                      <span>SIGNAL BRIDGED — {lockedStation.callsign}</span>
                      <span style={{ color: "var(--col-secondary)", fontWeight: 400 }}>
                        ({lockedStation.path})
                      </span>
                    </div>

                    <Link
                      href={lockedStation.path}
                      className="tactile-btn"
                      style={{
                        background: "var(--col-phosphor)",
                        color: "var(--col-ground)",
                        border: "1px solid var(--col-phosphor)",
                        fontFamily: "var(--font-mono)",
                        fontSize: "12px",
                        fontWeight: 700,
                        padding: "0 var(--sp-4)",
                        borderRadius: "var(--r-md)",
                        textDecoration: "none",
                        minHeight: "44px",
                        display: "inline-flex",
                        alignItems: "center",
                      }}
                    >
                      Enter Broadcast Route →
                    </Link>
                  </>
                ) : (
                  <div
                    style={{
                      width: "100%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "var(--sp-3)",
                      flexWrap: "wrap",
                    }}
                  >
                    <span style={{ color: "var(--col-secondary)", fontSize: "12px" }}>
                      {strength > 0.35
                        ? `Approaching ${nearest.callsign} (${formatFreq(nearest.freq)})`
                        : "404.0 kHz — Carrier signal lost. Sweep the dial or select a station key."}
                    </span>
                    <span
                      style={{
                        color: "var(--col-amber)",
                        fontSize: "11px",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      Fragment echo: {formatFreq(fragmentFreq)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div
              style={{
                padding: "var(--sp-4) var(--sp-5)",
                background: "var(--col-faceplate)",
                borderBottom: "1px solid var(--col-border)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "var(--sp-2)",
                  flexWrap: "wrap",
                  marginBottom: "var(--sp-2)",
                }}
              >
                <label
                  htmlFor="frequency-dial-input"
                  style={{
                    color: "var(--col-secondary)",
                    fontSize: "11px",
                    fontWeight: 700,
                  }}
                >
                  Worn tuning scale (400.0 – 499.9 kHz)
                </label>

                <button
                  type="button"
                  className="tactile-btn"
                  onClick={handleAutoLock}
                  style={{
                    background: "var(--col-panel)",
                    border: "1px solid var(--col-amber)",
                    color: "var(--col-amber)",
                    fontFamily: "var(--font-mono)",
                    fontSize: "11px",
                    fontWeight: 700,
                    padding: "0 var(--sp-3)",
                    borderRadius: "var(--r-md)",
                    cursor: "pointer",
                    minHeight: "44px",
                    display: "inline-flex",
                    alignItems: "center",
                  }}
                >
                  Auto-Lock Nearest Carrier
                </button>
              </div>

              <div
                ref={scaleRef}
                onMouseDown={handleScaleMouseDown}
                onTouchStart={handleScaleTouchStart}
                onTouchMove={handleScaleTouchMove}
                role="presentation"
                style={{
                  position: "relative",
                  height: "68px",
                  background: "var(--col-inset)",
                  borderRadius: "var(--r-md)",
                  border: "1px solid var(--col-border-strong)",
                  cursor: "ew-resize",
                  userSelect: "none",
                  touchAction: "none",
                  overflow: "hidden",
                  boxShadow: "inset 0 2px 10px rgba(0, 0, 0, 0.8)",
                }}
              >
                {Array.from({ length: 101 }).map((_, i) => {
                  const isMajor = i % 10 === 0;
                  const isMid = i % 5 === 0;
                  return (
                    <div
                      key={i}
                      style={{
                        position: "absolute",
                        left: `${i}%`,
                        bottom: 0,
                        width: "1px",
                        height: isMajor ? "26px" : isMid ? "17px" : "9px",
                        background: isMajor
                          ? "var(--col-amber)"
                          : isMid
                          ? "var(--col-secondary)"
                          : "var(--col-border-strong)",
                      }}
                    />
                  );
                })}

                {[400, 410, 420, 430, 440, 450, 460, 470, 480, 490, 500].map((f) => (
                  <span
                    key={f}
                    style={{
                      position: "absolute",
                      left: `${f - 400}%`,
                      top: "6px",
                      transform:
                        f === 400
                          ? "translateX(4px)"
                          : f === 500
                          ? "translateX(-100%) translateX(-4px)"
                          : "translateX(-50%)",
                      color: "var(--col-amber)",
                      fontSize: "10px",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {f}
                  </span>
                ))}

                <div
                  title={`Intercepted fragment: ${formatFreq(fragmentFreq)}`}
                  style={{
                    position: "absolute",
                    left: `${((fragmentFreq - 400) / 99.9) * 100}%`,
                    top: "24px",
                    bottom: 0,
                    width: "2px",
                    background: "var(--col-amber)",
                    opacity: 0.55,
                    transform: "translateX(-50%)",
                  }}
                />

                {STATIONS.map((st) => {
                  const pct = ((st.freq - 400) / 99.9) * 100;
                  return (
                    <div
                      key={st.path}
                      style={{
                        position: "absolute",
                        left: `${pct}%`,
                        top: 0,
                        bottom: 0,
                        width: "3px",
                        background: "var(--col-phosphor)",
                        opacity: 0.75,
                        transform: "translateX(-50%)",
                        boxShadow: "0 0 8px var(--col-phosphor)",
                      }}
                    />
                  );
                })}

                <div
                  style={{
                    position: "absolute",
                    left: `${((tuning - 400) / 99.9) * 100}%`,
                    top: 0,
                    bottom: 0,
                    width: "2px",
                    background: "var(--col-red-ink)",
                    transform: "translateX(-50%)",
                    boxShadow: "0 0 10px var(--col-red-ink)",
                    zIndex: 3,
                  }}
                />
              </div>

              <div style={{ marginTop: "var(--sp-2)" }}>
                <input
                  id="frequency-dial-input"
                  className="dial-range"
                  type="range"
                  min={400}
                  max={499.9}
                  step={0.1}
                  value={tuning}
                  onChange={(e) => handleTuningChange(parseFloat(e.target.value))}
                  aria-valuetext={`${formatFreq(tuning)} — ${
                    isLocked && lockedStation
                      ? `Signal bridged on ${lockedStation.label}`
                      : strength > 0.35
                      ? `Near ${nearest.label}`
                      : "Dead air static"
                  }`}
                />
              </div>
            </div>

            <div
              style={{
                padding: "var(--sp-4) var(--sp-5)",
                borderBottom: "1px solid var(--col-border)",
                background: "var(--col-ground)",
              }}
            >
              <div
                style={{
                  color: "var(--col-secondary)",
                  fontSize: "11px",
                  fontWeight: 700,
                  marginBottom: "var(--sp-2)",
                }}
              >
                Station preset keys (tune receiver or open route)
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(min(112px, 100%), 1fr))",
                  gap: "var(--sp-2)",
                }}
              >
                {STATIONS.map((st) => {
                  const isActive = Math.abs(tuning - st.freq) < 0.2;
                  return (
                    <div
                      key={st.path}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "6px",
                      }}
                    >
                      <button
                        type="button"
                        className="tactile-btn"
                        onClick={() => handleTuningChange(st.freq)}
                        aria-pressed={isActive}
                        style={{
                          background: isActive ? "var(--col-phosphor)" : "var(--col-faceplate)",
                          color: isActive ? "var(--col-ground)" : "var(--col-bone)",
                          border: `1px solid ${
                            isActive ? "var(--col-phosphor)" : "var(--col-border-strong)"
                          }`,
                          fontFamily: "var(--font-mono)",
                          fontSize: "11px",
                          fontWeight: 700,
                          padding: "8px 10px",
                          borderRadius: "var(--r-md)",
                          cursor: "pointer",
                          minHeight: "44px",
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "flex-start",
                          justifyContent: "center",
                          gap: "2px",
                          textAlign: "left",
                        }}
                      >
                        <span style={{ fontVariantNumeric: "tabular-nums" }}>
                          {st.freq.toFixed(1)}
                        </span>
                        <span style={{ fontSize: "10px", opacity: 0.9 }}>
                          {st.label.toUpperCase()} {st.path === "/" ? "/" : ""}
                        </span>
                      </button>

                      <Link
                        href={st.path}
                        className="tactile-btn"
                        style={{
                          color: isActive ? "var(--col-phosphor)" : "var(--col-secondary)",
                          fontSize: "11px",
                          textDecoration: "underline",
                          textUnderlineOffset: "3px",
                          minHeight: "44px",
                          display: "inline-flex",
                          alignItems: "center",
                          padding: "0 4px",
                        }}
                      >
                        Open {st.path}
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                padding: "var(--sp-4) var(--sp-5)",
                background: "var(--col-ground)",
                flex: 1,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "var(--sp-2)",
                  flexWrap: "wrap",
                  marginBottom: "var(--sp-2)",
                }}
              >
                <span
                  style={{
                    color: "var(--col-secondary)",
                    fontSize: "11px",
                    fontWeight: 700,
                  }}
                >
                  LOGBOOK {"//"} INTERCEPTED CARRIERS THIS SESSION
                </span>
                <span style={{ color: "var(--col-secondary)", fontSize: "11px" }}>
                  {logbook.length} {logbook.length === 1 ? "entry" : "entries"}
                </span>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                {logbook.map((entry, idx) => (
                  <button
                    key={entry.path}
                    type="button"
                    className="tactile-btn"
                    onClick={() => handleTuningChange(entry.fragmentFreq)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "var(--sp-3)",
                      width: "100%",
                      background: "var(--col-faceplate)",
                      border: "1px solid var(--col-border)",
                      borderRadius: "var(--r-md)",
                      padding: "8px 12px",
                      minHeight: "44px",
                      cursor: "pointer",
                      textAlign: "left",
                      fontFamily: "var(--font-mono)",
                    }}
                  >
                    <span
                      style={{
                        color: "var(--col-bone)",
                        fontSize: "12px",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        minWidth: 0,
                      }}
                    >
                      <span style={{ color: "var(--col-amber)", marginRight: "8px" }}>
                        #{String(idx + 1).padStart(2, "0")}
                      </span>
                      {entry.path}
                    </span>

                    <span
                      style={{
                        color: "var(--col-secondary)",
                        fontSize: "11px",
                        fontVariantNumeric: "tabular-nums",
                        flexShrink: 0,
                      }}
                    >
                      {formatFreq(entry.fragmentFreq)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          <aside
            aria-label="Broadcast Log and Signal Diagnosis"
            className="console-right"
          >
            <div
              style={{
                padding: "var(--sp-4) var(--sp-5)",
                borderBottom: "1px solid var(--col-border)",
                background: "var(--col-ground)",
              }}
            >
              <div
                style={{
                  color: "var(--col-red-ink)",
                  fontSize: "11px",
                  fontWeight: 700,
                  marginBottom: "var(--sp-1)",
                }}
              >
                Broadcast log {"//"} 404.0 kHz incident record
              </div>

              <h1
                style={{
                  fontFamily: "var(--font-serif)",
                  color: "var(--col-bone)",
                  fontSize: "clamp(24px, 2.6vw, 34px)",
                  fontWeight: 700,
                  lineHeight: 1.15,
                  margin: "0 0 var(--sp-2)",
                  overflowWrap: "break-word",
                  minWidth: 0,
                }}
              >
                Carrier Signal Lost
              </h1>

              <p
                style={{
                  color: "var(--col-secondary)",
                  fontSize: "12px",
                  margin: 0,
                  lineHeight: 1.6,
                }}
              >
                404.0 kHz — Carrier signal lost. Sweep the tuning dial to recover the final broadcast or switch to an active station.
              </p>
            </div>

            <div
              style={{
                padding: "var(--sp-4) var(--sp-5)",
                borderBottom: "1px solid var(--col-border)",
              }}
            >
              <div
                style={{
                  color: "var(--col-secondary)",
                  fontSize: "11px",
                  fontWeight: 700,
                  marginBottom: "var(--sp-2)",
                }}
              >
                Plain-English signal autopsy
              </div>

              <div
                style={{
                  background: "var(--col-ground)",
                  border: "1px solid var(--col-border-strong)",
                  borderLeft: "3px solid var(--col-red-ink)",
                  borderRadius: "var(--r-md)",
                  padding: "var(--sp-3)",
                  marginBottom: "var(--sp-3)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    gap: "var(--sp-2)",
                    flexWrap: "wrap",
                  }}
                >
                  <span style={{ color: "var(--col-secondary)", fontSize: "11px" }}>
                    Silent frequency stamp
                  </span>
                  <span
                    style={{
                      color: "var(--col-red-ink)",
                      fontSize: "14px",
                      fontWeight: 700,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    404.0 kHz (echo {formatFreq(fragmentFreq)})
                  </span>
                </div>

                <div
                  style={{
                    color: "var(--col-bone)",
                    fontSize: "13px",
                    fontWeight: 700,
                    marginTop: "var(--sp-1)",
                    overflowWrap: "break-word",
                    wordBreak: "break-all",
                  }}
                >
                  {pathname}
                </div>
              </div>

              <p
                style={{
                  color: "var(--col-bone)",
                  fontSize: "13px",
                  lineHeight: 1.65,
                  margin: "0 0 var(--sp-3)",
                }}
              >
                {survivingParent.path !== "/" ? (
                  <>
                    <strong style={{ color: "var(--col-phosphor)" }}>
                      {survivingParent.path}
                    </strong>{" "}
                    relay is still broadcasting, but{" "}
                    <code
                      style={{
                        color: "var(--col-red-ink)",
                        background: "var(--col-red-dim)",
                        padding: "1px 5px",
                        borderRadius: "var(--r-sm)",
                        wordBreak: "break-all",
                      }}
                    >
                      {lostTail}
                    </code>{" "}
                    went off-air.
                  </>
                ) : (
                  <>
                    The{" "}
                    <strong style={{ color: "var(--col-phosphor)" }}>Home (/)</strong>{" "}
                    main tower is still broadcasting, but{" "}
                    <code
                      style={{
                        color: "var(--col-red-ink)",
                        background: "var(--col-red-dim)",
                        padding: "1px 5px",
                        borderRadius: "var(--r-sm)",
                        wordBreak: "break-all",
                      }}
                    >
                      {pathname}
                    </code>{" "}
                    has no active station relay.
                  </>
                )}
              </p>

              {hasTypoMatch && (
                <div
                  style={{
                    background: "var(--col-ground)",
                    border: "1px solid var(--col-border)",
                    borderRadius: "var(--r-md)",
                    padding: "var(--sp-3)",
                    marginBottom: "var(--sp-3)",
                  }}
                >
                  <div
                    style={{
                      color: "var(--col-amber)",
                      fontSize: "11px",
                      fontWeight: 700,
                      marginBottom: "var(--sp-1)",
                    }}
                  >
                    Character-level route diff ({closestFuzzy.distance}{" "}
                    {closestFuzzy.distance === 1 ? "edit" : "edits"} from{" "}
                    {closestFuzzy.path})
                  </div>

                  <div
                    aria-label={`Suggested route spelling: ${closestFuzzy.path}`}
                    style={{
                      fontSize: "13px",
                      fontWeight: 700,
                      letterSpacing: "0.02em",
                    }}
                  >
                    {charDiffTokens.map((tok, i) => {
                      if (tok.kind === "match") {
                        return (
                          <span key={i} style={{ color: "var(--col-phosphor)" }}>
                            {tok.char}
                          </span>
                        );
                      }
                      if (tok.kind === "extra") {
                        return (
                          <span
                            key={i}
                            style={{
                              color: "var(--col-red-ink)",
                              textDecoration: "line-through",
                              margin: "0 1px",
                            }}
                          >
                            {tok.char}
                          </span>
                        );
                      }
                      return (
                        <span
                          key={i}
                          style={{
                            color: "var(--col-amber)",
                            background: "var(--col-amber-dim)",
                            padding: "0 2px",
                            borderRadius: "var(--r-sm)",
                          }}
                        >
                          {tok.char}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {!isLocked && (
                <div
                  style={{
                    background: "var(--col-panel)",
                    border: "1px solid var(--col-border)",
                    borderRadius: "var(--r-md)",
                    padding: "var(--sp-3)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "var(--sp-2)",
                      color: "var(--col-secondary)",
                      fontSize: "10px",
                      marginBottom: "var(--sp-1)",
                    }}
                  >
                    <span>{signoff.band}</span>
                    <span style={{ fontVariantNumeric: "tabular-nums" }}>
                      {signoff.timecode}
                    </span>
                  </div>
                  <p
                    style={{
                      fontFamily: "var(--font-serif)",
                      color: "var(--col-bone)",
                      fontSize: "13px",
                      lineHeight: 1.6,
                      margin: 0,
                    }}
                  >
                    {signoff.transcript}
                  </p>
                </div>
              )}
            </div>

            <div
              style={{
                padding: "var(--sp-4) var(--sp-5)",
                flex: 1,
              }}
            >
              <div
                style={{
                  color: "var(--col-secondary)",
                  fontSize: "11px",
                  fontWeight: 700,
                  marginBottom: "var(--sp-2)",
                }}
              >
                Direct recovery stations
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "var(--sp-2)" }}>
                <RecoveryCard
                  station={STATIONS[0]}
                  variant="primary"
                  note="Return to Main Tower"
                />

                {survivingParent.path !== "/" && (
                  <RecoveryCard
                    station={survivingParent}
                    variant="accent"
                    note="Deepest surviving relay directory"
                  />
                )}

                {hasTypoMatch &&
                  closestFuzzy.path !== survivingParent.path && (
                    <RecoveryCard
                      station={closestFuzzy}
                      variant="accent"
                      note={`Closest match (${closestFuzzy.distance} ${
                        closestFuzzy.distance === 1 ? "char" : "chars"
                      } off)`}
                    />
                  )}

                {STATIONS.slice(1)
                  .filter(
                    (st) =>
                      st.path !== survivingParent.path &&
                      (!hasTypoMatch || st.path !== closestFuzzy.path)
                  )
                  .map((st) => (
                    <RecoveryCard key={st.path} station={st} variant="secondary" />
                  ))}
              </div>
            </div>

            {/* ── EGG 2: 499.9 kHz "The Edge" ──────────────────────────── */}
            {isAtEdge && (
              <div
                role="status"
                aria-live="polite"
                style={{
                  margin: "0 var(--sp-5) var(--sp-4)",
                  background: "#0a0a0f",
                  border: "1px solid #34D399",
                  borderRadius: "var(--r-md)",
                  padding: "var(--sp-3)",
                  boxShadow: "0 0 12px rgba(52,211,153,0.15)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    color: "#34D399",
                    fontSize: "10px",
                    fontFamily: "var(--font-mono)",
                    fontWeight: 700,
                    marginBottom: "var(--sp-1)",
                  }}
                >
                  <span>{EDGE_SIGNOFF.band}</span>
                  <span>{EDGE_SIGNOFF.timecode}</span>
                </div>
                <p
                  style={{
                    fontFamily: "var(--font-serif)",
                    color: "#34D399",
                    fontSize: "12px",
                    lineHeight: 1.6,
                    margin: 0,
                  }}
                >
                  {EDGE_SIGNOFF.transcript}
                </p>
              </div>
            )}

            {/* ── EGG 4: Restricted path "we see you" ───────────────────── */}
            {restrictedLabel && (
              <div
                role="status"
                aria-live="assertive"
                style={{
                  margin: "0 var(--sp-5) var(--sp-4)",
                  background: "var(--col-red-bg)",
                  border: "1px solid var(--col-red-ink)",
                  borderRadius: "var(--r-md)",
                  padding: "var(--sp-3)",
                }}
              >
                <div
                  style={{
                    color: "var(--col-red-ink)",
                    fontFamily: "var(--font-mono)",
                    fontSize: "10px",
                    fontWeight: 700,
                    marginBottom: "var(--sp-1)",
                    letterSpacing: "0.08em",
                  }}
                >
                  ⚠ RESTRICTED FREQUENCY DETECTED
                </div>
                <p
                  style={{
                    fontFamily: "var(--font-mono)",
                    color: "var(--col-bone)",
                    fontSize: "12px",
                    lineHeight: 1.6,
                    margin: 0,
                  }}
                >
                  We see what you were looking for, operator.
                  <br />
                  <span style={{ color: "var(--col-red-ink)" }}>
                    {restrictedLabel}
                  </span>{" "}
                  is not a broadcast directory on the W-404 network.
                  <br />
                  This is not that kind of station.
                </p>
              </div>
            )}

            {/* ── EGG 5: Operator absent ────────────────────────────────── */}
            {operatorAbsent && (
              <div
                role="status"
                aria-live="polite"
                style={{
                  margin: "0 var(--sp-5) var(--sp-4)",
                  background: "var(--col-panel)",
                  border: "1px dashed var(--col-amber)",
                  borderRadius: "var(--r-md)",
                  padding: "var(--sp-3)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    color: "var(--col-amber)",
                    fontFamily: "var(--font-mono)",
                    fontSize: "10px",
                    fontWeight: 700,
                    marginBottom: "var(--sp-1)",
                  }}
                >
                  <span>AUTO-LOG // OPERATOR IDLE</span>
                  <span>03:17 UTC</span>
                </div>
                <p
                  style={{
                    fontFamily: "var(--font-serif)",
                    color: "var(--col-secondary)",
                    fontSize: "12px",
                    lineHeight: 1.6,
                    margin: 0,
                  }}
                >
                  &ldquo;Operator absent. Carrier holding at{" "}
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      color: "var(--col-amber)",
                    }}
                  >
                    {formatFreq(tuning)}
                  </span>
                  . Logbook entry auto-filed. Station W-404 will continue
                  broadcasting until the transmitter is reclaimed.&rdquo;
                </p>
              </div>
            )}
          </aside>
        </main>
      </div>

      {/* ── EGG 1: Konami Code — Classified Intercept Overlay ─────────────── */}
      {konamiVisible && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Classified government intercept"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.88)",
            zIndex: 999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "var(--sp-5)",
          }}
          onClick={() => setKonamiVisible(false)}
        >
          <div
            style={{
              maxWidth: "540px",
              width: "100%",
              background: "#0a0a0a",
              border: "1px solid #B91C1C",
              borderRadius: "var(--r-md)",
              padding: "var(--sp-5)",
              boxShadow: "0 0 40px rgba(185,28,28,0.3)",
              fontFamily: "var(--font-mono)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                color: "#B91C1C",
                fontSize: "10px",
                fontWeight: 700,
                letterSpacing: "0.12em",
                marginBottom: "var(--sp-3)",
                borderBottom: "1px solid #B91C1C",
                paddingBottom: "var(--sp-2)",
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              <span>⬛ {KONAMI_INTERCEPT.band}</span>
              <span>{KONAMI_INTERCEPT.timecode}</span>
            </div>
            <div
              style={{
                color: "var(--col-bone)",
                fontSize: "11px",
                lineHeight: 1.75,
              }}
            >
              {KONAMI_INTERCEPT.lines.map((line, i) =>
                line === "" ? (
                  <br key={i} />
                ) : (
                  <div key={i} style={{ whiteSpace: "pre" }}>
                    {line}
                  </div>
                )
              )}
            </div>
            <button
              type="button"
              onClick={() => setKonamiVisible(false)}
              style={{
                marginTop: "var(--sp-4)",
                background: "transparent",
                border: "1px solid #B91C1C",
                color: "#B91C1C",
                fontFamily: "var(--font-mono)",
                fontSize: "11px",
                padding: "6px 16px",
                borderRadius: "var(--r-sm)",
                cursor: "pointer",
                fontWeight: 700,
              }}
            >
              [ CLOSE INTERCEPT // EYES ONLY ]
            </button>
          </div>
        </div>
      )}

      {/* ── EGG 3: Morse blink — global style injection ───────────────────── */}
      {morseActive && (
        <style>{`
          @keyframes morse-blink {
            0%, 100% { opacity: 1; }
            12%  { opacity: 0.1; }
            25%  { opacity: 1; }
            37%  { opacity: 0.1; }
            50%  { opacity: 1; }
            62%  { opacity: 0.1; }
            75%  { opacity: 1; }
            87%  { opacity: 0.1; }
          }
        `}</style>
      )}
    </>
  );
}

function RecoveryCard({
  station,
  variant,
  note,
}: {
  station: Station;
  variant: "primary" | "accent" | "secondary";
  note?: string;
}) {
  const palette: Record<string, React.CSSProperties> = {
    primary: {
      background: "var(--col-bone)",
      color: "var(--col-ground)",
      border: "1px solid var(--col-bone)",
    },
    accent: {
      background: "var(--col-red-bg)",
      color: "var(--col-red-text)",
      border: "1px solid var(--col-red-ink)",
    },
    secondary: {
      background: "var(--col-ground)",
      color: "var(--col-bone)",
      border: "1px solid var(--col-border-strong)",
    },
  };

  return (
    <Link
      href={station.path}
      className="tactile-btn"
      style={{
        ...palette[variant],
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "var(--sp-3)",
        padding: "8px 12px",
        borderRadius: "var(--r-md)",
        textDecoration: "none",
        minHeight: "46px",
        fontFamily: "var(--font-mono)",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", minWidth: 0, overflowWrap: "break-word" }}>
        <span style={{ fontSize: "12px", fontWeight: 700, overflowWrap: "break-word" }}>
          {station.label} ({station.path})
        </span>
        <span style={{ fontSize: "10px", opacity: 0.85, overflowWrap: "break-word" }}>
          {note || station.callsign}
        </span>
      </div>
      <span
        style={{
          fontSize: "11px",
          fontWeight: 700,
          fontVariantNumeric: "tabular-nums",
          flexShrink: 0,
        }}
      >
        {formatFreq(station.freq)} →
      </span>
    </Link>
  );
}
