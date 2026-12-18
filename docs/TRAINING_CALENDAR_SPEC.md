# Training Calendar and Active Workout — implementation milestone

> **Implemented from approved concepts (24 November 2026):** Training is now week-first with one-week swipe/arrow navigation, full-month expansion, compact selected workout summary, an optional complete exercise-list bottom sheet, and a separate pre-workout/active-workout route. The images in `preview/` remain **concept art**, not runtime captures. Device-level visual approval is outstanding.

## Calendar interaction

- Default Training view: seven-day Monday-first strip; horizontal swipe moves exactly one week at a time.
- Show month/year context and an explicit way to open a full-month view for date selection.
- Selecting a day updates a compact summary using the routine name (for example **Upper A**) and training focus, not individual exercise rows.
- A secondary **View exercises** action opens a dismissible, scrollable bottom sheet with the complete routine. Simply selecting a date never opens a popup or obscures the calendar.
- Primary **Start workout** action is separate from previewing exercises.
- **Start workout** navigates away from the calendar to a pre-workout overview. **Begin workout** opens the dedicated logger. The logger displays every set for the selected exercise with independent, editable weight/reps and completion state.

## Exercise management and substitutions — approved requirements

- Users can **add and remove exercises** from the workout; these actions should be available when reviewing the exercise list and while managing an active session, without interrupting logging.
- AI can optionally recommend **exercise substitutions** when the user requests one or when a relevant issue arises (for example, unavailable equipment). Each recommendation should give a concrete reason and relevant trade-offs, not just agree blindly.
- An AI suggestion is **not applied automatically**. The user can accept, edit or dismiss the proposed substitute.
- Exercise replacements and session-level additions/removals change **the current workout only** by default. Updating a reusable routine after the session is a later milestone and is not yet represented as functional.
- Keep AI suggestions quiet during active lifting and surface them only when requested or at an appropriate break.

## Why the screen exists

Users need to find past sessions, review today's plan and schedule future workouts without an AI takeover. The Training tab opens on a weekly calendar, with one-tap expansion to the complete month.

## Layout

1. Screen title and plus action.
2. Weekly strip with previous/next week arrows and one-week horizontal swipe; optional full-month calendar with month arrows, month/year picker and a Today shortcut.
3. Monday-first dates. Completed sessions show a check; planned sessions show an Atlantic dot. The selected day is filled Atlantic, not a second floating card.
4. A compact selected-day heading and relevant session details, or a helpful unscheduled state.
5. Saved routines area follows below the primary calendar task.
6. Fixed navigation and universal assistant, with scroll padding protecting lower content.

On a narrow screen, allow vertical scrolling instead of compressing the month grid or workout details. Calendar date cells each keep a minimum practical touch target, even on 360 px phones.

## Behaviour currently implemented

| Element | Behaviour |
| --- | --- |
| Previous / next week | Advances exactly seven days, preserving the weekday across month/year boundaries |
| Horizontal swipe on week | Advances or retreats by one week per gesture |
| Month view toggle | Expands the familiar full-month date picker; selecting a day returns to week view |
| Previous / next month (expanded) | Advances one month; retains the selected day where valid, otherwise clamps to month end |
| Month and year heading | Opens accessible modal with year arrows and a twelve-month chooser |
| Today | Jumps to the **device's actual local date** |
| Date cell | Selects that date, updates heading and workout content |
| Completed / scheduled marks | Derived from actual demo session status for that calendar date; unassigned days are unmarked |
| Home / Training tabs | Change between the two implemented routes |
| View exercises | Opens the full scrollable exercise list in a dismissible sheet |
| Add / remove exercises | Edits the current sample session, with removal confirmation |
| Substitute exercise | Shows a local example suggestion, reason and trade-off; requires acceptance. **Not connected to live AI yet** |
| Start workout | Opens the full-screen pre-workout overview and active set-by-set logger |
| Rest timer | 90-second countdown; Auto or Manual mode, pause/resume/reset |
| Finish workout | Confirms, shows logged-set summary and optional difficulty rating, and saves completed status and a workout record locally |
| Plus / Schedule workout / Create routine / AI | Explicit prototype notice; these flows are not built yet |
| Your routines | Honest empty state until a reusable routine model exists |

The first render is deliberately anchored to the **illustrative 24 November 2026** fixture so the preview matches the approved concept and the Home sample. This is not actual user data. The Today action inside the expanded month uses the real device date even when it differs from the fixture. Exercise edits, completed statuses, set logs, custom exercises and drafts now persist locally on the same device/browser. Reusable plan creation, account sync and live AI remain future milestones.

## QA requirements

- November 2026 begins on Sunday, includes days 1–30 and renders six Monday-first weeks.
- Only Monday 23 is completed; Tuesday 24 and Thursday 26 are scheduled in the sample dataset.
- February 2028 / February 2027 and month-end transitions show the correct days.
- Selecting a day without a workout yields a meaningful empty state, not the previous day's workout.
- Scroll content and modal remain usable on 360, 390 and 430 px widths; no tab, assistant or status element covers the last content item.
- Planned, completed and empty-state actions never falsely claim an unbuilt flow is functional.
- The approved concept images are visual targets, not actual runtime screenshots.
- A substitution never applies without user action, and a removal or substitution with logged sets warns that those sets will be discarded.
- The active logger remains readable at 360, 390 and 430 px, with independently editable set rows and scrollable exercise management.
