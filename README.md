<div align="center">

```
╔══════════════════════════════════════════════════════════════════════╗
║                                                                      ║
║   ██████╗ ███████╗ █████╗ ██████╗      █████╗ ██╗██████╗            ║
║   ██╔══██╗██╔════╝██╔══██╗██╔══██╗    ██╔══██╗██║██╔══██╗           ║
║   ██║  ██║█████╗  ███████║██║  ██║    ███████║██║██████╔╝           ║
║   ██║  ██║██╔══╝  ██╔══██║██║  ██║    ██╔══██║██║██╔══██╗           ║
║   ██████╔╝███████╗██║  ██║██████╔╝    ██║  ██║██║██║  ██║           ║
║   ╚═════╝ ╚══════╝╚═╝  ╚═╝╚═════╝     ╚═╝  ╚═╝╚═╝╚═╝  ╚═╝           ║
║                                                                      ║
║               4 0 4  //  L A S T  T R A N S M I S S I O N           ║
║                                                                      ║
║           ░▒▓█  STATION W-404  ·  CARRIER SIGNAL LOST  █▓▒░         ║
║                                                                      ║
╚══════════════════════════════════════════════════════════════════════╝
```

**404.0 kHz — The final broadcast went silent. Sweep the dial. Find what remains.**

[![Live Demo](https://img.shields.io/badge/📡_LIVE_BROADCAST-dead--air--404.vercel.app-34D399?style=for-the-badge&logoColor=white)](https://dead-air-404-seven.vercel.app/invented-signal)
[![HTTP Status](https://img.shields.io/badge/HTTP_STATUS-404_NOT_FOUND-B91C1C?style=for-the-badge)](https://dead-air-404-seven.vercel.app/invented-signal)
[![Next.js](https://img.shields.io/badge/Next.js-16.4-black?style=for-the-badge&logo=nextdotjs)](https://nextjs.org/)
[![Vercel](https://img.shields.io/badge/Vercel-Deployed-black?style=for-the-badge&logo=vercel)](https://vercel.com)
[![haX.baby](https://img.shields.io/badge/haX.baby-404_Hackathon-FBBF24?style=for-the-badge)](https://hax.baby)

---

*"The last operator logged `/broadcasts/2026/final-relay` at 03:17 AM. The transmitter went cold shortly after. No explanation was filed."*

</div>

---

## 📻 Table of Contents

- [📡 Signal Overview](#-signal-overview)
- [🎚️ The Console](#️-the-console)
- [✦ Features](#-features)
  - [🌊 Live CRT Oscilloscope](#-live-crt-oscilloscope)
  - [📻 Interactive Shortwave Tuning Dial](#-interactive-shortwave-tuning-dial)
  - [🔴 Signal Autopsy](#-signal-autopsy--red-ink-broadcast-log)
  - [📼 Atmospheric Sign-Off Transcripts](#-atmospheric-sign-off-transcripts)
  - [📂 Session Intercepted-Frequencies Logbook](#-session-intercepted-frequencies-logbook)
  - [🔊 Web Audio Shortwave Synth](#-web-audio-shortwave-synth--on-by-default)
- [🏗️ How It Works](#️-how-it-works)
- [🎨 Design System](#-design-system)
- [🧰 Stack](#-stack)
- [🚀 Run Locally](#-run-locally)
- [📋 Hackathon Context](#-hackathon-context)
- [🕵️ Hidden Easter Eggs](#️-hidden-easter-eggs)
- [🔍 Keyboard & Accessibility](#-keyboard--accessibility)

---

## 📡 Signal Overview

A missing URL is not an error. It is a **lost carrier frequency**.

**DEAD AIR 404 // Last Transmission** reimagines the browser 404 page as a **nocturnal shortwave radio receiver**. Every broken link you visit becomes the last known broadcast frequency of a station that suddenly went silent — stamped in red ink on a worn broadcast log, waiting for someone to sweep the dial and find out what happened.

This is not a redirect. This is not a splash page.  
It is a **genuine HTTP `404 Not Found`** response, wrapped in atmosphere.

> Try it now — visit any invented URL on the live deployment:  
> [`/ghost-signal`](https://dead-air-404-seven.vercel.app/ghost-signal) · [`/broadcasts/2026/lost-relay`](https://dead-air-404-seven.vercel.app/broadcasts/2026/lost-relay) · [`/static/from/the/void`](https://dead-air-404-seven.vercel.app/static/from/the/void)

---

## 🎚️ The Console

```
┌─────────────────────────────────────────────────┐
│  STATION W-404 // FINAL TRANSMISSION RECEIVER   │
│  HTTP 404 — CARRIER SILENT          [ SOUND: ON ]│
└─────────────────────────────────────────────────┘

   ╔══════════════════════╗   ╔══════════════════╗
   ║  ░░░░░░░░░░░░░░░░░░  ║   ║ BROADCAST LOG    ║
   ║ ╔════════════════╗   ║   ║ ───────────────  ║
   ║ ║∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿║   ║   ║ PATH FREQ:       ║
   ║ ║∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿║   ║   ║ 404.0 kHz        ║
   ║ ╚════════════════╝   ║   ║                  ║
   ║  OSCILLOSCOPE CRT    ║   ║ SIGNAL AUTOPSY:  ║
   ║                      ║   ║ /lost-relay      ║
   ║ ◄──────●─────────► ║   ║ went off-air.    ║
   ║ 400     404.0   500  ║   ║ /projects alive. ║
   ║                      ║   ║                  ║
   ║ [HOME] [ABOUT] [BLOG]║   ║ → RECOVER SIGNAL ║
   ╚══════════════════════╝   ╚══════════════════╝
```

---

## ✦ Features

### 🌊 Live CRT Oscilloscope
A phosphor-green **HTML5 Canvas** waveform trembles with low-amplitude static at dead frequencies. As you sweep the dial toward a valid route, it **stabilizes into a smooth carrier wave**. Lock onto the exact frequency — and watch the beam **morph into glowing block letters** spelling the station's name.

> **H O M E** · **A B O U T** · **P R O J E C T S** · **B L O G** · **C O N T A C T**  
> *rendered character-by-character in pure phosphor green — no images, no SVG, only Canvas math.*

### 📻 Interactive Shortwave Tuning Dial  
Sweep across **400.0 – 499.9 kHz** using:
- 🖱️ **Mouse drag** along the worn frequency scale
- 📱 **Touch drag** on mobile  
- ⚙️ **Scroll wheel** for precise control  
- ⌨️ **Left/Right arrow keys** for full keyboard navigation  
- Native accessible `<input type="range">` backed with `aria-valuetext` frequency announcements

Your broken URL is deterministically hashed to `404.0 kHz`. Real routes glow as **phosphor notches** along the dial.

### 🔴 Signal Autopsy — Red-Ink Broadcast Log
Every missing URL is **surgically parsed**:
- Identifies the **deepest surviving relay** (e.g., `/projects` exists, but `/projects/lost-relay` doesn't)
- Runs **Levenshtein character diff** to surface typo matches (`/abuot` → `/about`)
- Presents **direct recovery links** so visitors never need to touch the dial

### 📼 Atmospheric Sign-Off Transcripts
Tuning across unmapped frequencies surfaces **8 fictional late-night broadcast sign-offs** — quiet, poetic transmissions from stations that ceased operations decades ago. No jumpscares. Just atmosphere.

### 📂 Session Intercepted-Frequencies Logbook
Return with a second broken URL and the console reveals a live **`LOGBOOK // INTERCEPTED CARRIERS THIS SESSION`** card, comparing each broken URL's hashed carrier fragments — a nod to judges testing multiple invented paths.

### 🔊 Web Audio Shortwave Synth — On by Default  
Built entirely from Web Audio API — **zero audio files**:
- **Pink-noise radio static** at off-frequencies
- **Harmonic carrier hum** when locked onto a valid station
- Smooth ducking between static and signal states
- Respects browser autoplay policies with first-gesture resume

---

## 🏗️ How It Works

```
Visitor types: /broadcasts/2026/lost-relay
                        │
                        ▼
         Next.js App Router checks routes
                        │
              No match found
                        │
                        ▼
         app/not-found.tsx renders
         ← HTTP 404 Not Found (genuine)
         ← window.location.pathname = "/broadcasts/2026/lost-relay"
                        │
                        ▼
         Deterministic hash → 404.0 kHz
         Path parsed → "/broadcasts/2026" alive?
         → No. "/broadcasts" alive? → No. "/" alive? → YES.
                        │
                        ▼
         Signal Autopsy: deepest relay = "/"
         Typo check: Levenshtein diff vs all routes
         Oscilloscope: static waveform at 404.0 kHz
         Logbook: sessionStorage entry recorded
```

### The HTTP 404 Guarantee

```bash
curl -I https://dead-air-404-seven.vercel.app/invented-signal
# HTTP/2 404  ← genuine Not Found, not a rewrite
```

No `rewrites` wildcards in `vercel.json`. No client-side `history.pushState` trickery.  
Next.js's `app/not-found.tsx` delivers a true **HTTP `404 Not Found`** at the network layer while keeping `window.location.pathname` intact for the receiver experience.

---

## 🎨 Design System

| Token | Value | Usage |
|-------|-------|-------|
| Blackout Cabinet | `#0D0F12` | Page ground |
| Receiver Faceplate | `#16191F` | Panel surfaces |
| Bone-White Lettering | `#F3EFE6` | Station callsigns, body copy |
| Phosphor Green | `#34D399` | Oscilloscope beam, signal lock |
| Dial Amber | `#FBBF24` | Scale ticks, focus ring |
| Red Recording Ink | `#B91C1C / #EF4444` | ON-AIR lamp, error states |
| Secondary Metadata | `#A1A1AA` | Timestamps, worn text |

**Typography:**  
`Fraunces` (editorial serif) for station callsigns · `IBM Plex Mono` (tabular monospace) for kHz readouts, URL paths, timecodes

**Contrast:** All text meets WCAG AAA on its background (bone-white `#F3EFE6` achieves 16.5:1 on `#0D0F12`).

---

## 🧰 Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16.4 · App Router · TypeScript |
| Styling | CSS custom properties · zero Tailwind runtime in 404 path |
| Animation | HTML5 Canvas API (oscilloscope morph) |
| Audio | Web Audio API — pink noise + harmonic synthesis |
| Fonts | Google Fonts: Fraunces + IBM Plex Mono (runtime load) |
| Deployment | Vercel — no wildcard rewrites |
| State | React hooks · `sessionStorage` for logbook |

---

## 🚀 Run Locally

```bash
git clone https://github.com/tahaullah-dev/dead-air-404
cd dead-air-404
pnpm install          # or npm install
pnpm dev              # or npm run dev
```

Open [`http://localhost:3000/any-made-up-path`](http://localhost:3000/any-made-up-path) — the receiver fires immediately.

**Active station routes:** `/` · `/about` · `/projects` · `/blog` · `/contact`

```bash
pnpm build && pnpm start   # production build
```

---

## 📋 Hackathon Context

Built for the **[haX.baby 404 Hackathon](https://hax.baby)** under the official theme: **Haunted — "The Last Transmission"**.

**Mandatory gates passed:**

| Gate | Requirement | Status |
|------|-------------|--------|
| GATE 01 | Missing routes render the custom 404 experience | ✅ |
| GATE 02 | Document response is genuine HTTP `404 Not Found` | ✅ |

> *"The Last Transmission" theme called for something haunting. We didn't add ghosts. We turned the 404 itself into the ghost — a frequency that used to carry a signal, now carrying only static and the memory of what was there."*

---

## 🕵️ Hidden Easter Eggs

The receiver holds secrets. Find them all.

> *Hints below — but discovering them blind is half the experience.*

<details>
<summary><strong>🎮 EGG 1 — Classified Intercept</strong> &nbsp;·&nbsp; <em>keyboard</em></summary>

Type the **Konami Code** anywhere on the page:

```
↑  ↑  ↓  ↓  ←  →  ←  →  B  A
```

A full-screen classified **Government Intercept memo** slides in — stamped `EYES ONLY`, detailing an anomalous CW signal detected on 404.0 kHz before Station W-404 went dark. The decoded fragment reads `S O S   W   W   W`. The source was never formally identified.

</details>

<details>
<summary><strong>📡 EGG 2 — Beyond the Band Edge</strong> &nbsp;·&nbsp; <em>tuning dial</em></summary>

Sweep the dial all the way to the last calibrated mark: **499.9 kHz**.

The right panel shifts to phosphor green and a final sign-off appears:

> *"You've gone past the edge of the band. Beyond 499.9 there is no registered spectrum — only thermal noise from the atmosphere and the faint hiss of cosmic background radiation. Turn back, operator."*

</details>

<details>
<summary><strong>🔵 EGG 3 — Morse Callsign</strong> &nbsp;·&nbsp; <em>header</em></summary>

Click the **`STATION W-404 // FINAL TRANSMISSION RECEIVER`** callsign text in the header **4 times in rapid succession**.

The callsign blinks in Morse code rhythm for 6 seconds — the station title itself becomes the hidden transmission.

</details>

<details>
<summary><strong>⚠️ EGG 4 — Restricted Frequencies</strong> &nbsp;·&nbsp; <em>URL bar</em></summary>

Navigate to certain paths that have no place in a broadcast network:

`/admin` · `/etc/passwd` · `/.env` · `/login` · `/wp-admin` · `/config` · `/.git` · `/phpmyadmin`

A red-bordered panel appears in the log:

> *"We see what you were looking for, operator. This is not that kind of station."*

</details>

<details>
<summary><strong>💤 EGG 5 — Operator Absent</strong> &nbsp;·&nbsp; <em>inactivity</em></summary>

Leave the dial completely untouched for **90 seconds**.

The logbook auto-files an amber entry:

> *"Operator absent. Carrier holding at [freq]. Station W-404 will continue broadcasting until the transmitter is reclaimed."*

Touch the dial to dismiss.

</details>

---

## 🔍 Keyboard & Accessibility

- Full keyboard navigation: `Tab`, arrow keys, `Enter`
- `aria-live` regions announce frequency lock events to screen readers
- `aria-valuetext` on the range input reads the kHz value
- `prefers-reduced-motion: reduce` → static single-frame transitions, no animations
- 44px minimum touch targets on all interactive elements
- Mobile-first stacking: signal autopsy and recovery links appear above the dial on screens < 768px

---

<div align="center">

---

```
  ·  ·  ·  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  ·  ·  ·
        STATION W-404 SIGNING OFF  //  03:17 AM
        "If you can read this, the signal reached you."
  ·  ·  ·  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  ·  ·  ·
```

**[📡 ENTER THE RECEIVER →](https://dead-air-404-seven.vercel.app/ghost-signal)**

*Built with quiet dread and careful craft.*  
Made by **[tahaullah-dev](https://github.com/tahaullah-dev)**

</div>
