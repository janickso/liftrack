# liftrack

**Version 1.0** · **Live app:** https://janickso.github.io/liftrack/ · MIT License

A personal workout tracker for the iPhone: a web app installed to the Home Screen that
works fully offline, with no account, no subscription and no server. All data stays on
the phone. I built it to replace HeavySet, an app I had paid for that later became a
subscription.

It was vibecoded: I wrote the requirements, the specification and the wireframes; Claude
wrote the code from them; I tested on the phone and decided. The whole process is
documented in [`docs/`](docs/).

## Features
- **Workouts:** build workouts from an exercise library (drag to reorder), or start an
  empty workout and add exercises as you go.
- **Logging:** sets, reps (also partial reps like 3.75) and weight. Last session's values
  appear in grey as suggestions; LOG takes them over. Undo, edit and delete any set.
- **Progress while logging:** chart of the last 20 sessions (heaviest weight, volume or
  estimated 1RM; touch to see a session), the previous 4 sessions, and the note you left
  for yourself last time.
- **Records:** record sets are starred and highlighted; a Records list on Home.
- **Session totals:** weight lifted per set, per exercise and per session, bodyweight
  exercises included (body weight + added weight).
- **Timers:** a 30 s session timer that signals every 30 s, a rest timer per exercise,
  and a timer modal for block holds, repeaters, max hangs and timed holds.
- **Warm-up ramp:** loads (2.5 kg steps) and plate combinations from the working weight.
- **Summary:** after each workout, with history, editing, deletion and a date change to
  file a forgotten session into the past.
- **Import / export:** CSV in the HeavySet format (plus liftrack columns), so old HeavySet
  data can be imported and every export can be re-imported as a full backup.

## Install on the iPhone
1. Open https://janickso.github.io/liftrack/ in **Safari**.
2. Share → **Add to Home Screen**.
3. Open liftrack from the Home Screen icon once while online; after that it works offline.
   Updates load automatically when the app is opened online (never during training).

Data lives only in that Home Screen app. Use Settings → **Export** regularly as a backup.

## Run it locally
Any static web server works, for example:
```
cd app && python3 -m http.server 8000
```
Then open http://localhost:8000. Logic tests (Node 22+): `npm test`
(or `node --test app/tests/*.test.mjs`).

## Project structure
```
app/            the web app (plain HTML, CSS and JavaScript modules, no build step)
  js/calc.js      calculations: volume, 1RM, records, warm-up ramp, timer sequences
  js/csv.js       import / export
  js/store.js     state, storage (localStorage), undo
  js/views/       screens: home, training, summary, builder, records, settings, timer
  sw.js           service worker (offline cache)
  tests/          logic tests
docs/           requirements → specification → build log → decisions, wireframes (.xd)
data/           personal training data (local only, excluded by .gitignore)
```

## How it was made
| Step | File |
|---|---|
| 1. Requirements | [docs/01_requirements.md](docs/01_requirements.md) |
| 2. Specification | [docs/02_specification.md](docs/02_specification.md), [docs/wireframes/](docs/wireframes/) |
| 3. Build log | [docs/03_build.md](docs/03_build.md) |
| 4. Decisions | [docs/04_documentation.md](docs/04_documentation.md) |

## License
Copyright (c) 2026 Janick Sommer. Released under the [MIT License](LICENSE): you may use,
copy, change and share this project, also commercially, as long as the copyright notice
and license text are kept.

## Credits
- Icons: [Material Icons](https://github.com/google/material-design-icons) by Google,
  Apache License 2.0.
- Code written with [Claude](https://claude.com/claude-code) (Anthropic) from my
  specification.
