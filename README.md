# liftrack

**Live app:** https://janickso.github.io/liftrack/ (open in Safari on the iPhone → Share → Add to Home Screen)

A personal workout tracker for iPhone: a web app installed to the home screen that works
fully offline. It replaces HeavySet, which I had bought and which later became a
subscription app.

Built by vibecoding: I write the requirements and the specification, Claude writes the code,
I test and decide.

## Features
- Exercise library, logging of sets / reps / weight, half reps and notes
- Previous 4 sessions shown while logging, to build up intensity
- Progress per exercise: heaviest weight, estimated 1RM, volume, personal records
- Total weight lifted per session, bodyweight exercises included
- Hangboard and block training: repeaters, max hangs, block lifts, block holds with timers
- 30 s session timer, warm-up ramp with plate combinations
- Import of old HeavySet data and handwritten notes; CSV export

## How this project is documented
| Step | File |
|---|---|
| 1. Requirements | [docs/01_requirements.md](docs/01_requirements.md) |
| 2. Specification | [docs/02_specification.md](docs/02_specification.md), [docs/wireframes/](docs/wireframes/) |
| 3. Build | [docs/03_build.md](docs/03_build.md) |
| 4. Documentation | [docs/04_documentation.md](docs/04_documentation.md) (decisions, user guide) |

## Repository layout
```
app/      the web app
docs/     requirements → specification → build → documentation
data/     personal training data (local only, excluded by .gitignore)
```

## Status
December 2026: specification and wireframes done; build 1 (full MVP) done and tested on the computer; iPhone test next.

Run the logic tests: `node --test app/tests/*.test.mjs`

## Credits
Icons: [Material Icons](https://github.com/google/material-design-icons) by Google, Apache License 2.0.
