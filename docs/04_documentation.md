# 04 Documentation

## Decision log

### 2026-12-03 – Platform: web app on the iPhone home screen
Options: home-screen web app vs native iPhone app (SwiftUI).
- For the web app: the portfolio value for the career change (AI enablement / business
  engineering) is the process (needs, spec, edge cases, decisions, wireframes, data
  migration), which is the same on both platforms; anyone can open a web app via a link;
  no USD 99/year developer account.
- Accepted limits: no vibration on iOS web apps (verified: W3C implementation report,
  caniuse) → "ding" sounds are enough; storage rules for home-screen apps are not clearly
  documented by Apple → manual CSV export is part of the MVP.
- Next step after the prototype: native App Store version (vibecoded), explained in
  interviews as the planned follow-up.

### 2026-12-03 – Block hold duration: per exercise, 5 s upward in 1 s steps
Research 2026-12-02: no single current recommendation found.
- C4HP (Tyler Nelson): recruitment pulls 3–5 s (secondary source: shared C4HP document)
- Lattice block test: 7 s (Janick's older data)
- Eva López max hangs: ~10 s
- Long low-intensity holds (Sports Medicine – Open, 2024): strength gains similar to max hangs
- Coach J Fire (Jesse Firestone, Camp 4): no published hold times found
Janick assesses the best duration himself; the app keeps it a per-exercise setting.

### 2026-12-03 – Repository structure
GitHub-ready layout: the four project phases are numbered Markdown files in `docs/`
(01 requirements, 02 specification, 03 build log, 04 documentation), the web app lives in
`app/`, personal training data in `data/` stays out of Git (.gitignore).
Note: publishing `app/` on GitHub Pages needs a GitHub Actions workflow (Pages from a
branch only serves the root or `/docs`).

### 2026-12-03 – Hosting: GitHub Pages (public repo)
The app needs HTTPS to install to the home screen and work offline. GitHub Pages is free,
HTTPS, and doubles as the portfolio link. A GitHub Actions workflow runs the logic tests
and publishes `app/`. Training data (`data/`) and the early wireframe PNGs (they contain a
HeavySet screenshot) are excluded via .gitignore.

### 2026-12-03 – Design: flat and black
The wireframes only fixed layout and function, not looks. Design: black background, flat
surfaces, 1 px corner radius everywhere, no shadows/gradients/blur, one accent colour (blue; green for main actions, orange/red kept for the timers);
records keep a subtle yellow highlight. Icons: Google Material Icons, "Sharp" style
(Apache License 2.0), inlined as SVG so they work offline.

### 2026-12-03 – Updates reach the phone automatically
The service worker checks for a new version when the app opens or comes back to the
foreground; when one is installed, the app reloads once to show it – never during
training (then it waits until the training screen is left). Every change bumps VERSION
in sw.js.

### 2026-12-03 – License: MIT, version 1.0
The project may be reused: MIT License (permissive, standard, keeps the copyright notice).
This state is version 1.0 (git tag v1.0.0); later changes count up from there.

## User guide
(written when the app exists)

## Data import
(how the HeavySet export and training notes are converted; written during the build)
