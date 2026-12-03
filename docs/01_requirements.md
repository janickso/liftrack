# 01 Requirements – needs in my own words

Collected 2026-11-20 to 2026-12-03. The specification ([02_specification.md](02_specification.md)) turns these
into features, edge cases and constraints.

- I want my own workout tracker. I paid for HeavySet's full version before it became a
  subscription app, and I won't go back to it.
- It has to work on my iPhone, also in flight mode.
- From HeavySet I loved: lifting progress per exercise, and total weight lifted per
  session (it shows me how much barbell work I did).
- An exercise list to pick from, with my old HeavySet exercises and the ones from my notes.
- Timers for hangboarding: intervals and breaks; repeaters and max hangs.
- Block lifts (sets, reps, weight) and block holds: each "next rep" press gives me 5 s to
  get ready; rest 1:30 between block lifts and holds.
- A 30 s timer running through the whole session, so I can gauge my pauses.
- When I log an exercise, I want to see my previous 4 sessions of it, so I can build up
  intensity.
- Notes on sets ("limit", "go 75?"), half reps (3,75).
- Warm-up ramp with plates, like 20+20+15 = 55; on the fingerboard only shown, not logged.
- My old HeavySet data and my handwritten notes should be imported.

## Source material
In `data/history/` (private, not in the repository):
- heavyset-export.csv: HeavySet export, 2019-09-25 → 2023-07-28 (copy of ~/Downloads)
- training_notes_raw.md: handwritten notes, pasted 2026-12-02, with the dates Janick gave
