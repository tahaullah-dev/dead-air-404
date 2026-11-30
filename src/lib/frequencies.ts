/**
 * DEAD AIR 404 — frequency mapping, signal autopsy & sign-off transcripts
 */

export interface Station {
  freq: number;     // kHz on the 400.0–499.9 dial
  path: string;     // real Next.js route
  label: string;    // destination title
  callsign: string; // station callsign
  summary: string;  // brief broadcast description
}

/** Active relay stations across the W-404 network */
export const STATIONS: Station[] = [
  {
    freq: 400.0,
    path: "/",
    label: "Home",
    callsign: "MAIN TOWER",
    summary: "Primary transmitter & network directory",
  },
  {
    freq: 418.5,
    path: "/about",
    label: "About",
    callsign: "BIOGRAPHY RELAY",
    summary: "Station chronicle, equipment & operator notes",
  },
  {
    freq: 436.0,
    path: "/projects",
    label: "Projects",
    callsign: "WORKS ARCHIVE",
    summary: "Active builds & archived transmissions",
  },
  {
    freq: 454.2,
    path: "/blog",
    label: "Blog",
    callsign: "DISPATCH BUREAU",
    summary: "Field notes, signal essays & technical logs",
  },
  {
    freq: 472.8,
    path: "/contact",
    label: "Contact",
    callsign: "SIGNAL EXCHANGE",
    summary: "Open return frequency & operator desk",
  },
];

/** The dead-air landing frequency where any missing URL begins */
export const DEAD_FREQ = 404.0;

/**
 * Deterministically hash a pathname into a carrier fragment frequency in [400.0, 499.9].
 * Guaranteed not to collide with any live station (±0.6 kHz) or 404.0 kHz.
 */
export function pathToFrequency(pathname: string): number {
  const clean = pathname || "/";
  let hash = 5381;
  for (let i = 0; i < clean.length; i++) {
    hash = ((hash << 5) + hash) ^ clean.charCodeAt(i);
    hash = hash >>> 0;
  }

  let candidate = Math.round((400 + (hash % 1000) / 10) * 10) / 10;

  const isReserved = (f: number) =>
    Math.abs(f - DEAD_FREQ) < 0.5 ||
    STATIONS.some((st) => Math.abs(f - st.freq) < 0.7);

  let guard = 0;
  while (isReserved(candidate) && guard < 40) {
    candidate = Math.round((400 + ((candidate * 10 + 17) % 1000) / 10) * 10) / 10;
    guard++;
  }
  return candidate;
}

/** Find the nearest live station to a given frequency */
export function nearestStation(freq: number): Station {
  return STATIONS.reduce((best, s) =>
    Math.abs(s.freq - freq) < Math.abs(best.freq - freq) ? s : best
  );
}

/**
 * Signal strength (0–1) for a tuned frequency vs a target frequency.
 * Locks cleanly within ±0.5 kHz.
 */
export function signalStrength(tuned: number, target: number): number {
  const delta = Math.abs(tuned - target);
  if (delta <= 0.05) return 1;
  if (delta >= 0.65) return 0;
  return Math.max(0, 1 - delta / 0.65);
}

/** Levenshtein edit distance */
export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

export interface DiffToken {
  char: string;
  kind: "match" | "replace" | "extra" | "missing";
}

/**
 * Compute character-level diff between a requested path and a candidate live route.
 */
export function computeCharDiff(requested: string, target: string): DiffToken[] {
  const a = requested.toLowerCase();
  const b = target.toLowerCase();
  const m = a.length;
  const n = b.length;

  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }

  const tokens: DiffToken[] = [];
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && a[i - 1] === b[j - 1]) {
      tokens.push({ char: b[j - 1], kind: "match" });
      i--;
      j--;
    } else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) {
      tokens.push({ char: b[j - 1], kind: "replace" });
      i--;
      j--;
    } else if (j > 0 && dp[i][j] === dp[i][j - 1] + 1) {
      tokens.push({ char: b[j - 1], kind: "missing" });
      j--;
    } else {
      tokens.push({ char: a[i - 1], kind: "extra" });
      i--;
    }
  }

  return tokens.reverse();
}

/** Closest fuzzy-matched live routes sorted by edit distance */
export function fuzzyMatchRoutes(
  pathname: string
): Array<Station & { distance: number }> {
  const normalized = pathname.toLowerCase().replace(/\/+$/, "") || "/";
  const leaf = "/" + (normalized.split("/").filter(Boolean).pop() ?? "");

  return STATIONS.map((s) => {
    const fullDist = levenshtein(normalized, s.path);
    const leafDist = s.path === "/" ? fullDist : levenshtein(leaf, s.path);
    return {
      ...s,
      distance: Math.min(fullDist, leafDist),
    };
  }).sort((a, b) => a.distance - b.distance);
}

/**
 * Find the deepest surviving relay directory in a nested path.
 * Always falls back to Home (/) if no intermediate directory is live.
 */
export function findSurvivingParent(pathname: string): Station {
  const segments = pathname.split("/").filter(Boolean);
  for (let i = segments.length - 1; i >= 1; i--) {
    const candidate = "/" + segments.slice(0, i).join("/");
    const match = STATIONS.find((s) => s.path === candidate);
    if (match) return match;
  }
  return STATIONS[0]; // Home (/) is always the root relay
}

export interface SignoffEntry {
  timecode: string;
  band: string;
  transcript: string;
}

const SIGNOFFS: SignoffEntry[] = [
  {
    timecode: "02:14:09 UTC",
    band: "UNMAPPED CARRIER",
    transcript:
      "\"...this is W-404 relay signing off for the frost. The tapes are rewound, the filament is cooling. If you catch this echo, return to the main tower.\"",
  },
  {
    timecode: "03:07:41 UTC",
    band: "GHOST MODULATION",
    transcript:
      "\"...atmospheric skip carried us farther than the licence allowed. Nobody answered on the return channel, so we folded the antenna before dawn.\"",
  },
  {
    timecode: "01:49:55 UTC",
    band: "NIGHT LOG FRAGMENT",
    transcript:
      "\"...final tape splice held for eleven minutes after the power bus dropped. Only the carrier hum stayed behind in the copper.\"",
  },
  {
    timecode: "04:04:00 UTC",
    band: "SILENT RELAY",
    transcript:
      "\"...the operator stepped out to check the guy-wires in the rain and left the mic open to the night wind. Logbook closed.\"",
  },
  {
    timecode: "00:52:18 UTC",
    band: "ARCHIVE TRACE",
    transcript:
      "\"...this frequency carried station bulletins until the directory was decommissioned. Its coordinates survive only in old listeners' notebooks.\"",
  },
  {
    timecode: "03:33:12 UTC",
    band: "IONOSPHERE DRIFT",
    transcript:
      "\"...you are listening to the space between two working relays. Nothing is broken in the receiver; the route you asked for simply never existed.\"",
  },
  {
    timecode: "02:41:06 UTC",
    band: "LAST TRANSMISSION",
    transcript:
      "\"...carrier tone nominal, studio empty, red lamp dim. Sweep upward or downward on the glass dial to rejoin an active station.\"",
  },
  {
    timecode: "04:19:30 UTC",
    band: "DEAD AIR ARCHIVE",
    transcript:
      "\"...every missing route leaves a small warm fingerprint on the coil. Someone typed it in the dark, expecting a voice.\"",
  },
];

export function getSignoff(freq: number): SignoffEntry {
  if (Math.abs(freq - DEAD_FREQ) < 0.05) {
    return {
      timecode: "04:04:00 UTC",
      band: "404.0 kHz // LAST TRANSMISSION",
      transcript:
        "\"...carrier signal lost at 404.0 kHz. The requested relay went silent before your receiver locked on. Sweep the tuning dial to recover an active station.\"",
    };
  }
  const idx = Math.abs(Math.round(freq * 10)) % SIGNOFFS.length;
  return SIGNOFFS[idx];
}

/** Format frequency for monospace tabular readout */
export function formatFreq(freq: number): string {
  return freq.toFixed(1) + " kHz";
}

// ─────────────────────────────────────────────────────────────────────────────
// EASTER EGG HELPERS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * EGG 4 — Restricted-path detector.
 * Certain URL patterns trigger a special "we see you" log entry instead of
 * the standard signal autopsy.
 */
const RESTRICTED_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\/etc\/passwd/i,       label: "/etc/passwd" },
  { pattern: /\/etc\/shadow/i,       label: "/etc/shadow" },
  { pattern: /\/admin/i,             label: "/admin" },
  { pattern: /\/wp-admin/i,          label: "/wp-admin" },
  { pattern: /\/\.env/i,             label: "/.env" },
  { pattern: /\/config/i,            label: "/config" },
  { pattern: /\/\.git/i,             label: "/.git" },
  { pattern: /\/phpmyadmin/i,        label: "/phpmyadmin" },
  { pattern: /\/login/i,             label: "/login" },
];

export function getRestrictedPathLabel(pathname: string): string | null {
  for (const { pattern, label } of RESTRICTED_PATTERNS) {
    if (pattern.test(pathname)) return label;
  }
  return null;
}

/** EGG 2 — The Edge transcript for 499.9 kHz */
export const EDGE_SIGNOFF: SignoffEntry = {
  timecode: "00:00:00 UTC",
  band: "499.9 kHz // BEYOND THE BAND EDGE",
  transcript:
    '"...you have swept past the last calibrated mark on the dial. Beyond 499.9 there is no registered spectrum — only thermal noise from the atmosphere and the faint hiss of cosmic background radiation. Turn back, operator."',
};

/** EGG 1 — Konami Code classified intercept */
export const KONAMI_INTERCEPT = {
  timecode: "CLASSIFIED // EYES ONLY",
  band: "GOVERNMENT INTERCEPT — SIGNAL INTELLIGENCE DIVISION",
  lines: [
    "RE: ANOMALOUS CARRIER ACTIVITY ON 404.0 kHz",
    "",
    "Analyst note: At 03:17 UTC an unscheduled transmission was detected",
    "on the W-404 carrier. The broadcast contained no voice content —",
    "only a repeating CW fragment that field operators transcribed as:",
    "",
    '    "· · ·  — — —  · · ·  ·——  ·——  ·——"',
    '    (Decoded: S O S   W   W   W)',
    "",
    "Station W-404 has been off-air since the incident. All relay",
    "directories beyond the root tower remain silent. The source of",
    "the final transmission was never formally identified.",
    "",
    "This record is retained for archival purposes only.",
    "SIGNAL INTELLIGENCE DIVISION // FILE: W404-INTERCEPT-030127",
  ],
};
