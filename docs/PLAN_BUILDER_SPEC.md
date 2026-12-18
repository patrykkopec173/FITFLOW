# FitFlow plan builder — 24 November 2026

## Goal

Create a reusable weight-training routine without making AI mandatory. Keep the flow recognisably FitFlow: restrained Slate & Atlantic typography, simple lists, meaningful controls, minimal cards and no generated imagery.

## Implemented journey

1. From Training **+**, **Create new**, an empty date's **Schedule workout**, or Home's empty state, open `/plan`.
2. For a new plan, choose **Schedule first** or **Workout first**. Schedule-first exposes a monthly date picker before routine details; workout-first can save an unscheduled routine or enable optional date selection.
3. Name the routine, enter its focus, select a duration, and add at least one exercise through the shared exercise finder. Search/filter by muscle, equipment and lift type, or create a custom exercise.
4. Adjust per-exercise sets and reps directly in the list. A natural-language workout request is optional and uses the existing reviewed suggestion flow. Suggestions are added only when accepted; live Cloudflare AI is not yet connected.
5. **Save routine** persists it for later use. **Save routine and schedule** places a snapshot on the selected date, or one weekly occurrence for **4, 8 or 12 weeks**. The dates and range are displayed before saving. The user cannot schedule two custom workouts on the same date, and one conflict rejects the entire series rather than partially saving it. A custom workout may visually supersede a sample fixture without erasing it.
6. In Training's **Your routines**, use **Edit** or **Schedule**. Editing the source routine does not silently rewrite previously scheduled workouts or completed history. Further dates can be scheduled independently. On a selected scheduled date, **Remove this date** or (for a weekly series) **Stop remaining repeats** opens a confirmation before removing dates. Completed history and any unfinished workout are protected, including when cancelling later repeats.
7. **Close**, **Cancel** and the back arrow show an unsaved-work confirmation after entering the builder. The first-choice page can be exited directly.

## Before-workout exit

An immediately visible **Close** button is also provided in the pre-workout header for small screens where lower controls may require scrolling.

On `/workout` while **Before you start** is visible, the header back arrow, **Back to Training** and **Go to Home** all leave without beginning or finishing the workout. The chosen routine remains available. After a workout begins, cross-navigation minimises the active draft and preserves progress for Resume.

## Model and persistence

- `WorkoutRoutine`: a reusable named workout with duration, focus and exercises.
- `PlannedWorkout`: `dateKey`, `routineId`, an optional linked `seriesId`, and a frozen `TrainingSession` occurrence with an independent ID. Weekly repeats are finite materialised dates, not an indefinite recurrence rule.
- Both live in the existing cautious, versioned AsyncStorage training snapshot, maintaining compatibility with older saves lacking the two arrays.
- Validation covers name uniqueness, exercise uniqueness, sane sets/reps and duration, valid dates and date collisions. Existing workouts are never silently replaced.
- Weekly schedules are limited to once or 4/8/12 weeks; users may safely remove one uncompleted occurrence or the remaining uncompleted repeats. Indefinite recurring rules, drag-and-drop bulk calendar edits, accounts and cloud backup are not yet built.

## Review and QA

The builder, storage decoder and date validator have automated tests. Typecheck, lint and static Expo web export are required before publication. Device/browser interaction, physical screen-size checks, keyboard occlusion, and accessibility remain owner-review items. No AI output should be represented as professionally verified.
