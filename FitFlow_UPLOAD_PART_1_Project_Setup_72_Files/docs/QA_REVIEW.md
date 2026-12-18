# Home milestone QA review — 24 November 2026

## Universal adaptive assistant increment — 24 November 2026

- Floating AI controls on Home/Training/Nutrition/Progress now open one shared expandable bottom sheet, without overlaying the workout logger unprompted. Existing tab screens and workout flows are unchanged.
- Separate topic conversation histories and independent training/nutrition experience preferences accompany a manual explanation-depth setting and user-controlled access to actual saved fitness context. Replies expose uncertainty and optional reasoning; they are labelled guided offline responses, not Cloudflare AI.
- Saved chat/settings use a validated versioned local snapshot and cautious read/write error handling. Context comes from completed workouts, scheduled user routines and diary entries rather than demo session claims. Navigational actions return to the original approved screens; sending chat cannot edit a workout, routine or diary entry.
- `npm run test:assistant` verifies beginner-vs-experienced, depth overrides, context disabled, conservative plateau questions, health concern boundary, genuine data summaries and storage round-trips. Revalidate Expo typecheck/lint and web export; physical-device keyboard, small-screen expansion and accessibility remain owner review tasks.
- **Actual rendered web preview verified:** the assistant opened over Progress, displayed a contextual Progress conversation, expanded to near full-screen without hiding the composer, and showed an optional Why-this-answer explanation. Switching to Nutrition created a distinct topic conversation; a suggested food-diary action navigated to the real diary. Reopening from Nutrition restored that topic's previous messages, including after a full page reload. The assistant settings visibly changed training experience and context consent, and were returned to neutral/context-on after review.

## Food diary → Progress integration — 24 November 2026

- Progress → Nutrition now reads the same persisted, validated Nutrition snapshot as the Food diary on screen focus. Its date filters govern grouped logged-day totals for calories/protein/carbs/fat, without mutating food entries.
- The trend chart excludes dates without entries. Its average explicitly covers *logged dates only*, not all days in a period or a person's full daily intake. The view offers genuine entry/date counts and a link to open Nutrition directly on Food diary while ordinary Nutrition entry keeps Recipes as the default.
- UI states distinguish loading, empty selected periods and unreadable diary storage; corrupt data are not overwritten. No AI inference, target adherence percentage or model-generated nutrition plan is claimed.
- `npm run test:nutrition-progress` covers inclusive date boundaries, per-day grouping, diary entry sums, edit/removal propagation and missing-date/empty-average rules. Run typecheck, lint, diary/recipe/storage tests and production export before publication. Device/browser interaction testing should also confirm immediate refresh after logging and responsive date/chart controls.

## Verified checks

### Profile and installable-web pass — 24 November 2026

- `npm run typecheck`, `npm run lint`, `npm run test:profile`, `npm run test:assistant`, `npm run test:icons`, `npm run test:nutrition-progress`, `npm run test:storage`, `npm run test:diary` and `npm run test:recipes` passed after the Profile implementation.
- Production Expo **static web export** created separate `/profile` and existing route pages, a validated web manifest, Apple Home Screen metadata, and a FitFlow icon. Static clean-route copies were prepared for the private site.
- **Actual managed-browser check:** `/profile/` rendered guest identity, profile section rows, accessible navigational affordances and the existing four-tab navigation. Goal editor opened and accepted `Get stronger`; the saved value remained visible after a full page reload. Nutrition preferences opened its *real* existing editing sheet with current saved data. AI settings opened with separate training, nutrition, explanation and context controls. Profile back icon initially showed a fallback pictogram; its web SVG was added and visually verified as the intended arrow in the final render.
- Limitations remain: browser checks are not an iOS/Android emulator pass; PWA installation on a physical phone and native EAS builds haven't been tested. Guest data are stored locally without cloud backup or encryption, and live AI is not connected.

| Check | Result |
| --- | --- |
| TypeScript `tsc --noEmit` | Passed |
| Expo lint / ESLint | Passed |
| Expo doctor | 20/20 checks passed |
| Expo production web export | Passed; bundled Home route |
| Deterministic 390×844 design-reference image | Inspected, no clipping |
| Deterministic 360×780 design-reference image | Inspected, no clipping |
| Top and scrolled 390×844 reference states | Inspected; bottom summary is reachable by scrolling |
| Slate + canvas text contrast | 11.59:1 |
| Muted + canvas text contrast | Adjusted to 4.65:1, AA normal text |
| Atlantic + canvas text contrast | 6.09:1 |
| Light text on workout CTA | 4.95:1 |

## Visual critique and corrections

- Kept a single dominant dark-slate feature panel; reduced visual fragmentation from generic cards.
- Barlow font used consistently, with strong but restrained numeric hierarchy.
- Replaced decorative charting with a factual “1 / 3” progress ratio and matching segmented track.
- AI is available but small; it does not invent advice on the Home screen.
- Selected weekday state, exercise preview and upcoming session all correspond to real fixture data.
- Fixed muted body-label contrast while retaining the Slate & Atlantic aesthetic.
- Ensured user actions within the current screen are interactive and future routes are explicitly marked as pending.
- Increased the workout panel's internal spacing, exercise-row targets and CTA height.
- Let the page scroll under fixed navigation and AI controls; moved the calendar link to its own line so the assistant cannot obscure it.
- Preserved a clearly visible beginning of the secondary summary at the bottom of the initial reference viewport as a scroll cue.

## Outstanding validation

The environment compiled Expo for web but blocked local Chromium's Unix socket operations, so an actual **browser/emulator screenshot was not captured**. Do not treat `preview/*.png` as proof that every native layout detail was visually validated. The owner should run the Expo preview on a phone or another unrestricted browser, review the real Home screen, and request corrections before approval.

Additional validation after a device preview:

- iOS and Android text wrapping and safe-area positions.
- Dynamic text sizes and screen-reader navigation.
- Small-device scrolling when all six exercises expand.
- AI button overlap on different device aspect ratios.
- Orientation/tablet visual rhythm.

## Reusable plan builder milestone

- Added a two-path routine builder (schedule-first/workout-first), exercises with editable sets/reps, optional description-based recommendations, an individual date scheduler and saved routine edit/schedule shortcuts.
- Added independent scheduled-session snapshots to protect existing calendar occurrences when a routine is edited. Older version-1 training saves continue to restore without routine fields.
- Added visible exit controls to the **Before you start** screen: **Back to Training**, **Go to Home**, plus header back. Leaving does not start the workout.
- `npm run test:plans` covers the two paths, snapshot isolation and invalid/duplicate inputs; persistence and other training tests also pass. TypeScript and lint passed.
- Web export bundles the new `/plan` route. A real browser/emulator visual pass remains outstanding and must not be inferred from static builds or concept images.

## Static web icon fallback

The first deployed web previews rendered some Ionicons as square missing-glyph placeholders, leaving arrow-only controls ambiguous. All 29 icon names used in the current Home, Training, Plan, exercise sheets and workout logger now draw as inline SVG on web. Native Expo still uses the installed Ionicons set. `npm run test:icons` renders each web SVG server-side and asserts that it produces a path without requiring a font request. This addresses the dependency causing the reported squares, although final visual confirmation on the user's browser is still needed.

## Collaborative progression milestone

- Added `/review` from the finished workout and Training's completed-record section. Optional immediate or deferred review is under user control; a reminder can appear before a future session based on the same saved routine.
- Review explicitly separates logged evidence, uncertainty, optional proposed change, user-written context and final acceptance. No automatic routine edits or fabricated performance measures.
- The algorithm requires two suitable genuine records and a non-hard check-in before proposing one +1-rep target. Its purpose is to demonstrate explainable, permission-based agentic UX, not expert coaching.
- User-approved edits affect the reusable routine only; existing scheduled workouts are frozen snapshots. Decision state and notes persist locally.
- `npm run test:progression` and storage compatibility checks cover the main boundaries. Owner mobile/browser inspection is still required.

## Weekly schedule and clear Home finish — 24 November 2026

- After adding an optional post-workout reflection, the primary action now reads **Save workout and go Home**; optional progression review or returning to Training do not prevent completing the session. The review itself also saves notes on **Save note & go Home**, **Save note & return to Training**, or header close/back.
- The plan builder shows once / 4 / 8 / 12 weeks and all proposed dates, and rejects the entire batch if any custom scheduled date is occupied. Each occurrence has its own immutable session ID for logging; the series ID links only the repeated calendar entries.
- Training offers explicit confirmation before unscheduling an individual date or the remaining dates. Completed records, completed status and unfinished session drafts are protected. The reusable source routine remains intact.
- Typecheck, Expo lint, `test:plans`, `test:storage`, progression, calendar, exercise, request, recommendation and icon checks passed. Web static export must also pass before publication. Automated checks do **not** establish browser touch target or keyboard behaviour; device QA is still required.

## Routine continuity — 24 November 2026

- Added an expandable **Routine dates** view to each saved routine inside Training and a compact **Other dates for this routine** view on the pre-workout overview. They use one shared component and existing Slate & Atlantic tokens, with no new screen or disruptive active-workout overlay.
- Actual scheduled occurrences are grouped into previous and upcoming dates. A completed status requires a genuine workout record; an unlogged past date is labelled honestly. In-progress dates reflect the saved workout draft. Rows navigate to that date on the Training calendar and bring the selected session into view.
- `npm run test:routines` covers sorting, recorded-set summaries, unfinished drafts, past dates without records and unrelated-routine isolation. Expo typecheck/lint and static web export must pass before publication; actual browser/device interactions remain for owner confirmation.

## First Progress screen — 24 November 2026

- Progress uses a single full-width view with three named states—Strength, Consistency and Nutrition. Horizontal touch gestures can change **one** state per gesture; explicit tabs provide an accessible alternative. The scrolling view returns to the top after a state change.
- Four- and twelve-week and six-month presets use the device's actual local calendar date. Custom dates require valid YYYY-MM-DD boundaries, may not include future days, and are limited to one year.
- Strength uses actual done-set weights or reps from saved workout records, not a session's planned targets. It shows first-vs-last recorded maximum within a selected period and user-chosen weight goals, saved in the backwards-compatible local snapshot. Nutrition makes no numerical claims until food logging exists.
- Consistency counts only saved workout records, distinguishes those from scheduled sessions, and compares equal-duration periods. Activity bars plot real weekly/monthly completed-session counts.
- `npm run test:progress` covers date selection, period comparisons, filtered logged strength, schedule adherence, buckets and bodyweight fallback. Storage tests cover goal persistence and invalid goal rejection. Browser-specific touch/scroll/keyboard checks still require owner review.

## Workout, exercise and body-weight graphs — 24 November 2026

- Strength now offers Workouts / Exercises / Body weight under the approved three-state Progress navigation. The user can choose a recorded routine and graph total weighted-set volume (kg × reps) or completed-set count per actual session; scheduled routines with no logs do not count.
- An exercise graph reuses the highest completed set per session; body-weight data only come from user-entered dated kilogram readings and can be updated or removed after explicit confirmation. Both use the same restrained mobile line-chart component, with true date/value callouts and accessible preceding/following observation controls.
- The existing storage format remains backwards-compatible; entries added by an older version continue to restore and invalid/duplicate body-weight records are validated. Neither weight trends nor workout changes trigger automatic AI interpretation.
- Deterministic calculations, snapshot round-trips, TypeScript and Expo lint are verified. The live preview still needs a device review of line-chart geometry, narrow-screen buttons, secondary tab placement, editing flow, swipes, zoomed text and persistence after refresh.

## Collaborative recipe customisation increment — 24 November 2026

- Nutrition recipe details now expose **Customise this recipe** without a new destination or interrupting the underlying recipe flow. Manual editing includes grams, removal, adding from the 24-item reference food list, title, and preparation text. It updates a per-portion before/draft macro comparison without rewriting the original.
- A limited, clearly labelled local suggestion mode understands a single broad change: protein, lighter, dairy-free or meat-free. It shows what/why/trade-off and before/proposed macros before an optional **Apply to my draft**, then requires a separate **Save my version**. Compound or numeric target requests are rejected rather than hallucinated as achieved.
- Saved personal versions persist within the backwards-compatible Nutrition snapshot and feed. Their dietary safety tags are intentionally unset; original recipes and logged meals remain unaffected. `npm run test:recipes` covers nonmutation, unsupported requests, meaningful macro changes, corrupt-row rejection, saved versions and diary compatibility.
- Pending: owner visual/device review including keyboard handling, re-opened detail state, and saved version discovery under dietary filters. No live AI claims.

## Nutrition diary increment — 24 November 2026

- Nutrition still defaults to Recipes; Food diary is an explicit adjacent tab. Today, previous dates and a validated past-date jump show only logged meals. A single slate daily summary totals kcal/protein/carbs/fat and clearly distinguishes logging from nutrition targets.
- One-tap recipe logging copies the selected portion count and approximate ingredient-derived nutrient values into a dated entry. Conventional food search supports grams and visible estimates; manual entry accepts a food label's values. Breakfast/Lunch/Dinner/Snacks rows can be edited, reassigned and deleted with confirmation.
- Entries use an immutable-at-log-time nutrient snapshot, version-1-compatible local storage, deduplication and validation on restoration. `npm run test:diary` verifies macros, logging, daily grouping, invalid inputs, persisted round-trips and backward compatibility. No live AI or real branded food database is claimed.
- Still outstanding: owner device interaction review, keyboard/small-viewport layout, and connecting actual diary entries to Progress → Nutrition.

## Nutrition recipe-feed first review — 24 November 2026

- Nutrition opens on Discover, with a single slate feature and a readable editorial list of sample recipes. Search and Breakfast/Lunch/Dinner filters actually narrow the list; optional per-meal protein/calorie preferences reorder the list, and ingredient-category preference filters it.
- Each recipe shows ingredients measured in grams, visible approximate macros derived from the included ingredient table, short preparation steps, and a 1–4-portion scaler. The user can save or remove recipes, browse Saved, and return to the feed without navigating away from Nutrition.
- The versioned local preference/save format validates IDs, goals and dietary choices. Corrupted data are not silently overwritten. This initial review preceded the separately added Food diary; AI recommendations are not represented as live.
- Static maths/filter/storage checks, TypeScript, lint and export are required before deployment. Owner review should assess narrow-screen spacing, modal scrolling, saved recipe persistence and ingredient/estimate labelling on a real phone.

## Training Calendar implementation review

- Added the `/training` route, reusable monthly calendar, compact selected-session panel and month/year picker.
- All three sample session markers are derived from the existing Home fixture; no fabricated workout history.
- Home ↔ Training navigation works in-app. Remaining tabs and session workflows explicitly indicate pending development.
- The calendar concept was approved before implementation. The screenshot in `preview/training-calendar-concept.png` remains a **visual proposal**, not a live Expo screenshot.
- Expo web export includes `/` and `/training`. TypeScript and lint checks passed after route types were generated by the development server.
- `npm run test:calendar` passed month-grid, leap-year, month-boundary and demo-session-status assertions.
- Expo Doctor passed all 20 checks and a fresh production web export completed successfully.
- Headless Chromium remains unavailable in this execution environment because local Unix socket creation is denied; the remote browser cannot access the local preview server. **An actual device/browser visual QA pass is still outstanding.**

Do not develop further screens until the owner has reviewed the implemented Training Calendar.

## Design review candidate — calendar and set logger

The owner clarified that calendar-first browsing must remain available, with a week strip that swipes one week at a time. The proposed replacement moves exercise details into an optional bottom sheet and gives the selected session only a succinct title/focus/duration summary. The proposed active logger exposes every set separately, with editable reps and weight. Two new concept images are in `preview/`.

These are **image mockups only**, not runtime screenshots. The owner approved this visual direction and added requirements for adding/removing exercises and optional AI-recommended substitutions with explicit approval. Those interactions are now implemented using sample data and a clearly labelled **local example recommendation**; live AI is not yet connected.

## Week-first Training and active logger — implementation review

- Week navigation moves exactly seven days in either direction; expanded month selection remains available. Session card displays title/focus/duration, with the complete exercise list behind an explicit action.
- New `/workout` route presents a pre-workout overview before activating set logging. The active logger displays each set, editable weight/reps, completion state, and an automatic/manual rest timer. The exercise list can expand and the current exercise can be changed.
- Shared training context keeps add/remove/substitute edits and completion status consistent between Training and Home. Versioned local storage now restores these edits, custom exercises, workout drafts and completed records after reload; automated round-trip and invalid-data checks cover the persistence format, but real device/browser reload QA is still needed.
- Exercise management warns before removing logged sets; substitutions include reason/trade-off and require explicit acceptance. These are deterministic fixture recommendations, **not Cloudflare AI output**.
- TypeScript, Expo lint and calendar checks passed. Expo Doctor passed 20/20 checks. Expo web export bundled `/`, `/training`, and `/workout` successfully.
- **Visual QA still needed:** the execution environment denies headless Chromium socket creation, and its terminal server was not accessible from the preview browser. A real mobile/desktop runtime screenshot has not been captured. The concept images should not be mistaken for runtime verification.
