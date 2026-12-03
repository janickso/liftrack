# 03 Build – how the app is created

The app is vibecoded: Claude writes the code from [02_specification.md](02_specification.md);
Janick reviews, tests on the iPhone and decides. This log records each build step.

| Date | Step | Result | Spec changes |
|---|---|---|---|
| 2026-12-03 | Build 1: full MVP as a home-screen web app (plain HTML/CSS/JS, no build tools, service worker for offline) in `app/` | 7 logic tests pass (`node --test app/tests/*.test.mjs`); browser click-through (import, builder, logging, undo, warm-up ramp, block-hold timer, pause & exit, summary, backlog date) without errors; real history import: 2289 sets, 158 sessions, 60 exercises; export → import round trip complete | – |
| 2026-12-03 | Block holds: one hold = one set (FINISH SET logs kg × 1 with the hold time); block lifts unchanged | Browser test: hold logged as 60×1 @5s, rest 1:20 starts | Spec 5: holds ≠ lifts |
| 2026-12-03 | iPhone feedback 1: keyboard covers sheet inputs, zoom, chart tap, weekday, delete workout, black gap above timer bar; block lifts merged | Browser test passes; keyboard fit only testable on the iPhone | Spec 3, 13, units |

## Open after build 1
- Install on the iPhone: needs HTTPS hosting (decision pending).
- Test on the iPhone: sound with the silent switch, screen stays awake, data kept (spec section 6).
- Import `data/exports/liftrack_history_import.csv` on the phone (Settings → Import).
