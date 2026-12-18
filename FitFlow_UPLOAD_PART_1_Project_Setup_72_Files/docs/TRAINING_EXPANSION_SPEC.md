# FitFlow — Training expansion requirements (24 November 2026)

**Status:** Requirements captured and an interactive build pass implemented. **Visual review is still required**; guest-first persistence, reusable routine creation and individual calendar-date scheduling have been added. A fully validated production exercise database, automatic recurring scheduling, optional sync and real AI remain outstanding. Preserve Slate & Atlantic visual restraint and the workout-first experience.

## 1. Find and add an exercise

- One exercise picker shared by routine creation, pre-workout editing and active workouts.
- Search by exercise name; filters can combine:
  - **Body part / target muscles:** e.g. chest, shoulders, back, arms, quadriceps, hamstrings, glutes, calves, core. A user can choose multiple.
  - **Lift type:** compound or isolation. This describes multi-joint vs primarily single-joint exercises, not intensity or expertise.
  - **Equipment:** e.g. barbell, dumbbell, cable, machine, Smith machine, kettlebell, resistance band, bodyweight; allow more than one.
- Show selected filters, result count and an obvious **Clear filters** control. Use a simple list, not another large grid of decorative cards.
- Exercise rows include the name, primary muscles, equipment and lift type. Selecting a row opens a concise **exercise detail** before adding, with a direct add action available for experienced users.
- A small optional **Help me choose** action asks what the user wants to target and their constraints, then offers ranked suggestions. Suggestions are not silently added or labelled AI-generated until an actual model is connected.
- The catalog must contain enough well-labelled entries to offer meaningful choice and several genuinely suitable substitutions for common lifts. Prioritise accurate metadata and quality over filling the list with near-duplicates.
- Include **Create your own exercise** as a visible path from the finder. Validate required details and duplicate names, then allow users to save it to their personal library with or without immediately adding it to the workout. Custom entries should never be misrepresented as professionally verified. Production storage should persist them beyond an app restart.
- The expanded local reference should cover at least eight tagged options for each listed body area; the final production library should undergo exercise metadata review before being represented as authoritative.

## Natural-language workout proposals

- A **Describe a workout** entry point belongs in Training and the unified plan builder, not as an interruption during set logging.
- Users can explain goals, duration, equipment, and constraints in everyday language. Cloudflare AI should use relevant plan history, ask targeted follow-up questions where information is missing, and give a reasoned recommendation.
- The proposal is shown as a **review screen** with the selected focus, included exercises, what will change and controls to edit, accept or dismiss. Accepting the proposal **appends the chosen, non-duplicate exercises to the current list** without replacing existing exercises. The model cannot silently assign or replace a workout.
- In the current prototype, a clearly-labelled local rule-based preview handles only obvious muscle, equipment and time terms; it declines to interpret injury/rehabilitation restrictions. This must not be confused with a live AI or safety assessment.

## 2. Substitute an exercise

- Show **multiple alternatives** when available, ranked using muscle/movement similarity, selected equipment and constraints.
- Each option explains what is preserved, what changes, and any meaningful trade-off; communicate uncertainty when appropriate.
- Users can filter substitution results by equipment, body part and lift type, inspect an alternative's detail, then **accept/edit/dismiss**.
- Replacements affect the current workout only, with an optional explicit decision to update the saved routine later.
- An optional inline natural-language request can ask for alternatives based on equipment or preferences. Once retrieved, the candidates are merged and prioritised in the **same substitution list**; no new recommendations dashboard. The user can select one, inspect a reason/trade-off and approve the single replacement.
- If a replacement would discard logged sets or notes, preview the loss and require confirmation. Prefer retaining historical records wherever feasible.

## 3. Exercise details and historical progression

- Tapping an exercise name opens an **Exercise detail** screen/sheet with primary/secondary muscles, movement pattern, required equipment and concise technique/context information.
- A **Progression** section shows actual logged performance over time (e.g. weight × reps by date, estimated volume or best set), with time filters and a link to corresponding completed workout records.
- Empty history shows “No sessions logged yet”; never create decorative or fictitious progress data.
- Exercise-specific free-text notes are attached to a single workout occurrence. Previous notes can be read when reviewing that workout, distinct from general exercise information.

## 4. Repeated routines, gym and workout history

- The Training section includes quick access to recurring routines such as Workout A/Upper A. A routine detail can show the next scheduled occurrence and recent completed occurrences, without forcing calendar navigation.
- At the beginning or end of a session, the user may select an existing **gym** or enter a new name. The gym field is optional and is stored on the completed workout, not automatically copied to every future workout.
- Completed workouts retain timestamp, routine name, gym if entered, exercise set logs, per-exercise notes, overall reflection and any approved changes.
- Completed records are now kept in a versioned local store, including a frozen list of the exercises used so subsequent routine changes do not rewrite past history. Optional cloud backup remains a later stage.

## 5. Active workout recovery and multitasking

- A user can **reopen/restart an exercise** marked finished accidentally. Preserve existing reps, weights and notes by default; offer a separate explicit Reset sets option if they truly want to start over.
- Leaving the workout for Home, Training, Nutrition or Progress should **minimise**, not finish, the session. An always-accessible **Resume workout** strip/button displays a short active-state summary.
- The timer, draft entries and exercise selection stay intact while browsing. Return to the exact point the user left, with no surprise AI messages or modal interruptions.
- Back navigation, app backgrounding and reopening should be handled without accidental workout loss. Only an explicit Finish or Discard action ends the session; Discard warns about unsaved data.
- Not-yet-built destinations should be clearly marked as pending in the prototype rather than presenting fake nutrition or progress screens.

## 6. Post-workout reflection and AI collaboration

- After Finish, show optional difficulty check-in plus a short **free-text reflection**: “Anything to consider for your next sessions?”
- Examples can include body parts to prioritise, equipment problems, fatigue, time constraints or other personal preferences. This is open text, not a prescriptive questionnaire.
- Save the reflection as part of the completed workout and make it accessible from its history detail.
- AI can later reference it when considering future workouts. It should summarise how the feedback influenced a recommendation, express uncertainty where appropriate, and show a structured **change preview** before modifying the reusable plan.
- Empty or skipped feedback does not block completing a workout. No silent programme changes.

## Proposed design-review order

1. **Exercise finder + substitution selection** (filters and multi-option recommendations).
2. **Exercise details + progression + session notes** (including honest empty/history states).
3. **Workout minimisation + recurring routine access + gym field** (navigation and continuity).
4. **Finished-workout reflection + reviewable AI proposals** (no automatic changes).

## Current implementation boundary

The updated review build now has a searchable local example catalog with more than 80 movements and at least eight entries tagged to each listed body area, combinable body-part/lift-type/equipment filters, **user-created exercise entries**, multi-option curated substitutions, exercise metadata, a genuine empty progression state, per-exercise notes, an optional gym field, post-workout reflection, a reopen-last-set action, sample routine shortcuts, and a minimised workout that can be resumed across Home, Training and a clearly marked Nutrition navigation shell. Training also offers a **Describe a workout** request and a reviewable suggestion list for a scheduled example session. Approving this list adds non-duplicate movements to the existing workout. The substitute picker has an inline request control that brings matching alternatives into its existing results; each replacement still requires separate approval. **Session edits, custom exercises, active drafts and completed records now survive app reload on the same device** through versioned AsyncStorage, with restoration and write-failure warnings. Each completed record keeps the original exercise details. This is unencrypted local device/browser data, not a sync/backup system. Historical progression reflects only actually logged sets, never fabricated data. **Cloudflare AI is not connected in the published preview**; a validated HTTPS Worker response can be connected later via `EXPO_PUBLIC_FITFLOW_AI_ENDPOINT`. These designs still need owner review and testing on mobile devices.

### AI recommendation connection contract

- The React Native app optionally posts `{ intent: 'workout' | 'alternatives', description, original?, candidates }` to the HTTPS Worker URL provided in `EXPO_PUBLIC_FITFLOW_AI_ENDPOINT`.
- The Worker uses its own private Cloudflare AI binding, safeguards, authentication and rate-limits, and returns `{ exerciseIds: string[] }`. **Never ship a Cloudflare API key in Expo public variables or app code.**
- The app matches returned IDs against the supplied local catalog, removes unknown/duplicate IDs, limits the result size and preserves the user approval step. Without a configured/reachable endpoint it runs a **clearly identified local matcher**, not a simulated AI response.
