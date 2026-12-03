# 02 Specification

Status: passed the 3-point check 2026-12-03; build 1 done (see 03_build.md). Started 2026-12-02. Built by vibecoding from this spec
(What / Edge cases / Constraints; no step-by-step HOW).

## 1. Why
Own workout tracker that stays mine: no subscription, no account. Replaces HeavySet
(paid full version, later turned SaaS).

## 2. Constraints
- Runs on Janick's iPhone.
- Works fully offline (flight mode); all data stays on the phone.
- No subscription, no login, no cloud required.
- Platform: web app installed to the iPhone home screen (decided 2026-12-03).
  Why: the portfolio value for the career change (AI enablement / business engineering)
  is the process (spec, edge cases, decisions, wireframes, data migration), the same on
  both platforms; a web app can be opened by anyone via a link; no USD 99/year.
  Accepted limits: no vibration (sound "ding" only), data safety on the phone less
  certain → manual CSV export is MVP.
  Next step after the prototype (interview story): native iOS app via App Store.

## 3. What (features, MVP = all of them)
1. Exercise library to pick from (each exercise has a type: weight lift, bodyweight
   (+ added weight), block lift, block hold, repeaters, max hang, timed hold; the type
   sets the timer sequence, 1RM yes/no and whether body weight counts. Type picker when
   an exercise is created; imported exercises get their type from a list Janick checks
   once): exercises from the HeavySet import, plus the
   exercises from his handwritten notes, plus own ones (created while building a
   workout). No separate extra list (decided 2026-12-03).
2. Logging per exercise: sets, reps, weight; hang time for hangboard.
   Each logged set shows its amount lifted (reps × weight).
3. Progress per exercise over time (from HeavySet), shown as:
   - heaviest weight per session (chart)
   - estimated 1-rep max, so sets with different reps are comparable (chart)
   - volume per exercise per session: sets × reps × weight (chart)
   While logging: one chart of the last 20 sessions, default = heaviest weight, switchable
   to volume or estimated 1RM. The y-axis spans only the lowest to highest value
   ("squashed"), so small changes stay visible. Touching the chart highlights the
   nearest workout and shows its date, value and sets.
   Stats row while logging, for the current exercise in this session: total lifted
   volume, estimated 1RM (the highest estimate from any set; a rough indicator only),
   max weight (the heaviest weight logged today; rises with every ramp set), sets done,
   total reps done.
   - personal records, marked when they happen (weight, reps at a weight, 1RM): the
     record set gets a star and a light yellow background.
   - Records tab on Home (no wireframe): a simple list by exercise with its records;
     sorted by the most recent record first, then by the number of completed sets of
     the exercise (most first).
4. Total weight lifted per session (sets × reps × weight), all exercises including
   bodyweight ones (body weight + added weight). Body weight = one stored value in the
   settings, changed by hand.
   During a session the running total is always visible ("total session weight lifted")
   and grows with each logged set.
5. Hangboard / fingerboard:
   - Repeaters (e.g. 7 s hang / 3 s rest × 6, then a longer break, several sets)
   - Max hangs (e.g. 10 s with added weight, 2–3 min break)
   - Block lifts (portable fingerboard/block): logged like a lift: sets, reps, weight.
     Current preference.
   - Block holds: lift the block, hold, drop; one hand, then the other. Pressing
     "next rep" opens the block-hold modal; pressing "start" in it runs, counting down:
     10 s preparation → hold hand 1 → 15 s side switch → hold hand 2.
     The modal also has "Adjust timer settings": prep, side switch and hold (one hold
     value, used for both hands); saved per exercise.
   - Timer modal (one modal for all hangboard and block timing): shows the current
     phase's time counting down and "upcoming: <next step>". Tap to start (10 s prep),
     tap again to pause. The sequence depends on the exercise:
     block holds: prep → hold hand 1 → side switch → hold hand 2;
     repeaters: prep → (hang / rest) × reps → set break, × sets (e.g. 7 s / 3 s × 6);
     max hangs: prep → hang (e.g. 10 s) → rest (2–3 min), × sets.
     All durations and counts are set in "Adjust timer settings", saved per exercise.
     When the sequence ends, the modal waits; "FINISH SET" (bottom right) logs the set
     (reps = completed reps/hangs, duration = hang time, weight from the kg field) and
     closes the modal.
     Hold duration is a setting per
     exercise, from 5 s upward in 1 s steps (default 5 s, Janick is assessing; research notes 2026-12-02: C4HP
     recruitment pulls 3–5 s, Lattice block test 7 s, López max hangs ~10 s). At the end of hand 2's hold: signal; FINISH SET logs the hold as
     one set (kg × 1, hold time): holds are one hold per set, unlike block lifts (sets
     of 1–5 reps, logged with LOG). Modal closes,
     then an 80 s rest countdown in the exercise timer field (80 s + 10 s prep = 1:30); when it ends, the field turns into the
     "next rep" button and waits.
   - Rest (exercise rest timer): block lifts 1:30; block holds 80 s (+ 10 s prep).
     Block lifts: only the rest timer. Block holds: see above (timer field → "next rep").
   - Exercise rest timer: per exercise; tapping the timer field opens a modal to change
     it (on/off, length). Only block work uses it by default; all other exercises rely on
     the global 30 s timer.
   - Hangboard notes like "20mm 41,5 kg 7/7/7/7" = reps of a pull on the edge per set.
     Logged with sets, reps, weight.
6. Always-running 30 s timer: starts with the session, restarts every 30 s, short
   sound ("ding", no vibration: web app limit) at each 30 s mark, so pauses can be counted in 30 s steps.
   Shows the 30 s countdown and the total session time (min:sec); colour changes from dark
   orange to red at every 30 s mark. Mute button and pause button.
7. Import of old HeavySet data: data/history/heavyset-export.csv
   - one row per set; columns: Date (with time), Workout Name, Exercise Name, Reps,
     Weight (kg), Weight (lb), Notes (always empty), Duration (seconds, for holds)
   - 2019-09-25 → 2023-07-28, 1919 sets, 105 training days, 56 exercise names,
     7 workout names (e.g. "Full Body 2", "Monday", "Climbing Antagonists")
   - 137 sets with weight 0 (bodyweight or warm-up), 8 with 0 reps
   - name variants of the same exercise exist (e.g. "Triceps Extension" / "Tricep
     Extension", "Lat Pulldown" / "Pulldowns", "Military Press" / "Overhead Press" / "Press")
     → merged once before import (mapping list in data/history/), no merge screen in
     the app.
8. Janick's handwritten training notes (data/history/training_notes_raw.md), imported once (converted by Claude into the
   HeavySet CSV format, checked by Janick before import):
   - "Kraft restart" lifting: Tag 1 = 17.11.2026, Tag 2 = 24.11.2026, Tag 3 = 02.12.2026
   - block holds (pocket): Tag 1 = 24.11.2026, Tag 2 = 27.11.2026, Tag 3 = 30.11.2026
     (Tag 3: ramp table, working sets 3 × 60 kg with 3, 4, 4 reps; imported as block lifts "Block Lift Pocket": the notes said holds, but they were lifts)
   - older notes: rough dates 2024–2025 (newest on top; "Oct / Nov / Base phase: Dec"
     markers); exact spacing proposed by Claude, checked by Janick
   - Conversion done 2026-12-03: data/history/training_notes_import.csv (371 sets,
     53 sessions) + training_notes_review.md (questions marked ⚠️); script
     data/history/convert_notes.py. Accepted by Janick as "roughly good enough";
     pocket holds Tag 1 + 2 dropped (reps not remembered).
9. Notes per set/exercise ("limit", "too much", "go 75?").
   While logging an exercise, the app always shows the previous 4 sessions of that
   exercise (sets, reps, weight, notes), so intensity can be built up from them.
   Notepad per exercise below the log row. The note from the last session of this
   exercise appears under the exercise name, as a message to the future self
   ("go +2 kg on pull-up", "add a set"). No planned targets in the app.
   Suggestions: the kg and reps fields show last session's values of the same set number
   in grey (set 1 last time → set 1 today); typing replaces them, LOG without typing
   takes them over. "Last session" = the most recent session of that exercise in all data,
   imports included (e.g. Tag 3 of the handwritten notes). Sets beyond last session's
   count stay empty. An exercise with no history at all: empty fields. The set number is selectable (to log or fix a specific set).
10. Reps with decimals (3.75, 6.5) for partial reps.
11. Warm-up ramp: from the working weight, proposes warm-up sets with %, load
    (rounded to 2.5 kg) and the plate combination, e.g.
    30 = 20+10 | 40 = 20+20 | 50 = 20+20+10 | 55 = 20+20+15 | 60 = 20+20+15+5.
    The +0.5 kg block pin is ignored in the warm-up. For fingerboarding it is only displayed, not logged.
    Lifting: the combined barbell movement prep is never logged; every exercise is done
    as a ramp of increasing intensity, and all ramp sets are logged as normal sets.
    Opens as a modal behind a list icon in the training navigation.
    Ramp = Janick's table: 50 % × 8, 67 % × 5, 83 % × 5, 92 % × 5, then working sets
    (100 %); rest after: 30–60 s, ~1 min, 1–2 min, 3 min, 3–5 min.
12. Workouts: Home lists all workouts with an Edit button each, plus "empty workout"
    and "Create a workout".
    Workout builder (Create a workout / Edit): workout name; list of selected exercises
    with sets and reps each (scrollable); "Add exercise" with search by name and
    suggestions; if no exercise matches, a new one is created in the exercise library.
    The "sets, reps" next to each exercise are read-only: the sets of its most recent
    session (a reminder, e.g. to repeat the same ramp when the note said "stay"); empty
    for exercises never done.
    Exercises can be reordered by drag and drop (handle: ☰ icon) and removed (delete
    button per exercise).
    "empty workout": starts training without a saved workout; exercises are added
    during training (navigation: "Add exercise").
    Free timer on Home: a start button (bottom, thumb reach) runs the 30 s timer without
    a workout and without logging. Starting a workout hands over to the training screen's
    timer, and the total time carries over.
    Selecting a workout on Home first opens its last result (same layout as the summary,
    feature 13) with START (starts the workout) and BACK (to Home).
13. Workout summary ("Finished training" page) at the end of each session: workout name;
    date, finish time and duration; chart of total weight lifted per workout over time
    (squashed y-axis); every exercise with sets, reps, weights, total weight and notes;
    the past 4 sessions of this workout. Tapping a past session shows the same summary for
    it and highlights it; today's session is then at the top of the list.
    BACK returns to training (at the last logged set); FINISH stores the session and goes
    to Home. "Delete this workout" removes the shown session after a confirm dialog.
    "Change date / time" button: opens a simple modal in iOS standard style (native
    iOS date and time pickers) with SAVE and BACK/CLOSE. Used to file a forgotten
    session into the backlog: it is sorted in chronologically, everything (charts,
    past 4 sessions, records, suggestions) follows its new date.
Not in scope (decided 2026-12-02): left/right hand test values (block holds alternate
hands, but one rep = both hands at the same weight, logged once; any difference
between hands goes into the notepad if wanted).

Units: kg only. Dates without weekday (02.12.2026). No zoom in the app.
All block lifts (all edges and blocks) are one exercise: "20mm Edge Lift" (decided 2026-12-03).

## 4. Edge cases
- Phone locks, a call comes in or another app opens during a timer: timers show the
  correct time on return; no signal while locked; the session is unchanged.
- Phone lost or app deleted: an "Export" button (MVP) saves all data as CSV: the
  HeavySet columns plus extra columns (workouts, exercise type, per-exercise notes,
  body weight per session, timer settings), so nothing is lost; that file can be
  imported again, and the old HeavySet file still imports too. Automatic export after each session is nice-to-have, not MVP.
- Body weight changed in the settings: each session keeps the body weight it was logged
  with; only new sessions use the new value.
- Set logged wrong: any set can be edited or deleted, also in past sessions; the last
  action can be undone right away.
- Session forgotten: a session can be created afterwards with a chosen date (finished
  training page → "Change date / time"). Date in the future: not allowed. All sets of
  the session move with it, keeping their order. A backlog session older than the
  newest one does not become "last session" for suggestions and notes.
- 30 s timer and an exercise timer signal at the same moment: both signal with clearly
  different sounds (simple iOS-style "ding"; vibration not needed).
- Exercise renamed or two merged: the whole history follows; charts continue as one line.
- Estimated 1RM: only from sets with up to 10 reps; holds never show a 1RM.
- Import of a file whose sets are already in the app (same file twice, overlapping
  backup): a set with the same date/time, exercise, reps and weight is skipped.
- Bodyweight exercise but no body weight stored yet: the app asks for it once, before
  the first bodyweight set.
- Block hold: taps during prep, holds or side switch are ignored. Tapping "next rep"
  during the 80 s rest skips the rest and opens the modal.
- Session never ended: ends automatically 3 h after the last logged set.
- Two different pauses: "pause" in the timer bar only pauses the timer; "pause and
  exit workout" (navigation) saves the unfinished workout and goes to Home, where it is
  shown highlighted at the top of the workout list; tapping it re-enters the workout.
- (more to collect)

## 5. Screens (wireframes in docs/wireframes/)
- Source of truth: liftrack_app_V03.xd (Adobe XD; V01/V02 = older versions). Italic
  text in the .xd = functionality hints (like comments), not UI text. The .xd files
  no longer contain the HeavySet screenshot (checked 2026-12-03). PNGs v1/v2 still do →
  private only.
- Home: logo, workout list with Edit per workout, empty workout, Create a workout,
  Records, free-timer start button, settings wheel (body weight, Export, Import; no
  wireframe).
- Workout builder, previously finished workout (with START), finished training page:
  see features 12 and 13. Both summary pages have Edit and Delete per exercise, so
  sets of past sessions can be corrected there.
- Training: global timer bar (total time, 30 s countdown, mute, pause); navigation
  (exercise list, add exercise, edit workout, edit/delete set, pause and exit, warm-up
  ramp icon);
  total session weight; exercise title; progress chart; previous 4 sessions; stats row;
  note from last session; exercise timer (block work) / "next rep"; set (selectable) /
  kg / reps + store button; notepad. Artboard "hangboard Timer" = same with the timer
  modal open (block holds, repeaters, max hangs).
- No separate progress view: progress lives in the training screen (switchable chart
  of the last 20 sessions + previous 4 sessions), shown while logging.
- No more screens to draw (Records and Settings are simple lists, no wireframe).

## 6. Risks to test on the iPhone in the first prototype (assumptions, not verified)
- Sound while the iPhone's silent switch is on: a web app may be muted.
- Screen stays awake during a session (no auto-lock while training).
- Data kept long term in a home-screen web app (export is the safety net).

## 7. Open questions
- Exercise merge list and type list: Janick checks them once (data/history/).
