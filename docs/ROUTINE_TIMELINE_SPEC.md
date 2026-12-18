# FitFlow — routine continuity

## User need

Recurring routines such as Upper A should be easy to revisit. The user needs to know when they last completed a routine, what was actually logged, and when they have it planned next, without being forced to interpret a decorative chart or ask an AI assistant.

## Interaction

1. In **Training → Your routines**, tap a saved routine to expand **Routine dates**. **Edit routine** and **Schedule** remain explicit controls.
2. Dates are divided into **Previous dates** (newest first) and **Upcoming dates** (soonest first). Show up to three per section initially, with an accessible expand/collapse control for more.
3. Every date row identifies whether the workout was **Completed**, **Not logged**, **Unfinished**, or **Planned**. Completed rows show the actual count of completed sets and a gym name only if the user supplied one. Planned rows show exercise count and approximate duration; no invented performance is displayed.
4. Tapping a date selects it in the Training calendar and moves the view to the top. A completed record's details are available in the existing completed-workout section.
5. On **Before you start** for a scheduled saved routine, a separate optional related-dates section appears below **Begin workout** and the existing leave controls. The active logger remains unchanged and unblocked.
6. If a reusable routine has no scheduled dates, show a clear, quiet empty state with a prompt to use **Schedule**.

## Rules and boundaries

- Derive timeline dates from `PlannedWorkout` occurrences for the selected `routineId` only. Do not display sample fixtures as if they were saved training history.
- Count a date as completed only if a `WorkoutRecord` exists for its unique `sessionId`; do not infer completion from passage of time or from a planned session alone.
- Past unlogged dates display **Not logged**, not a failure or missed-goal judgement. In-progress workout drafts are identified separately.
- Do not mutate routine targets, session logs, notes, or scheduled occurrences when browsing the timeline. Navigation must preserve an unfinished draft.
- This is a local continuity feature, not AI-generated analysis or cloud sync.

## Review

Check on a narrow phone: long workout names, labels in two-line date rows, expanding more than six dates, tapping a completed occurrence, returning to the pre-workout overview and preserving the active draft. Automated model tests and static export cannot substitute for these visual and gesture checks.
