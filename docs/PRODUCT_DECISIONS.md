# FitFlow product decisions — approved to date

This is the product reference for future work. Keep these decisions intact unless the owner explicitly revises them.

## Positioning

- Weight-training-first fitness app for people who want helpful AI without feature overload.
- Free, guest-first portfolio project; optional account for cloud backup and sync.
- AI must be useful and appropriately sceptical, able to explain recommendations and uncertainty, never blindly agreeing.
- AI is available as a collaborator. It is not the workout, and its presence must not interfere with training flow.
- Major AI changes require explicit approval after a structured preview of what, why, and accept/edit/dismiss options.

## Primary navigation

1. **Home** opens on today's workout. If no plan exists, show “Create Your First Plan.”
2. **Training** opens on the calendar.
3. **Nutrition** opens on a personalised recipe feed.
4. **Progress** opens on overview, showing one of Strength / Consistency / Nutrition, advancing *one view* per deliberate horizontal swipe. Preset time ranges and optional custom ranges. Strength uses actual completed-set and workout records and optional manually specified strength goals; Nutrition now derives graphs and per-logged-day summaries from the saved food diary without invented targets or missing-day zeros.
5. **AI assistant** is universal, context-sensitive and user-controlled, opens as an expandable bottom sheet and can become a full-screen topic-organised conversation.
   - **Current assistant increment:** The floating button opens a working guided bottom sheet with Training/Nutrition/Progress/General topic histories, local persistence, optional actual fitness context, user-selected per-domain experience (training ≠ nutrition), separate explanation depth, explicit reasons/uncertainty and navigation into existing reviewed actions. No unsolicited interruption or silent routine mutation. It is labelled offline rule-based guidance until Cloudflare AI is connected. See `ASSISTANT_INTERACTION_SPEC.md`.

## Workout planning and sessions

- Short, skippable onboarding.
- Unified plan builder with a choice of schedule-first or workout-first; optional AI guidance.
- AI suggestions are quiet, contextual and shown in inline suggestion cards.
- Plans save as reusable routines, optionally scheduled on the calendar once or for 4, 8 or 12 consecutive weeks on the chosen weekday. Users preview the affected dates and must explicitly confirm removal of an individual date or remaining repeats. Completed records and unfinished drafts are protected. The routine editor preserves already-scheduled session snapshots; indefinite recurrence remains a later feature.
- The pre-workout **Before you start** overview has explicit **Back to Training** and **Go to Home** exits, plus a header back control; merely opening or leaving it never starts a workout.
- Training calendar interaction refinement: keep workout titles such as **Upper A** or **Leg Day** visible with a compact workout-type summary. Swiping horizontally navigates between weeks, with a way to expand to a full month. The full exercise list appears only when the user chooses **View exercises** in an optional dismissible bottom sheet.
- Starting a session opens a pre-workout overview.
- Active logger: current exercise prominent, full workout collapsible, one-tap set logging with editable prefilled values.
- During an active workout, every set of the current exercise must be visible as its own row, with independently editable reps and weight and a clear completed state.
- Users can add or remove exercises from a workout, including during the session. The UI must keep set logging clear and uninterrupted.
- Optional AI-assisted substitutions must explain why an alternative fits and what changes. Users review and approve the replacement; no silent substitutions.
- Rest timer user-configurable as automatic or manual.
- Exercise replacements affect only the current session; offer to update the saved routine afterwards.
- End of workout: optional difficulty check-in and comments; AI progression suggestions can be reviewed now or deferred to the next workout.
- The prototype now offers an actual-data **progression review** after finishing or from session history, with a conservative rule-based proposal only when enough evidence is present, contextual uncertainty, edit/accept/dismiss/defer choices, and explicit approval before a reusable routine target is changed. It is not live AI or a professional coaching assessment.
- The exercise picker must support **body-part focus**, **compound vs isolation** movement type, and **equipment** filters, alongside search. Optional contextual AI can help narrow choices, but never auto-add exercises.
- The exercise finder must offer **Create your own exercise** when a movement is missing. Users supply a name, primary muscle focus, movement type, equipment and default sets/reps; the entry becomes reusable in their personal exercise library and remains distinguishable from the curated catalog.
- The production exercise database must offer a broad, accurately tagged selection for **every major body part**, not a handful of examples. Search and filters should work equally well for built-in and user-created exercises, without fabricating professional validation for custom entries.
- Users can **describe a desired workout in natural language**, including target muscles, available equipment, time and personal constraints. Future Cloudflare AI should ask clarifying questions when needed, propose a workout with rationale, uncertainty and a change preview, and require user approval before assigning it to a routine or session. Until AI is connected, any local demonstration must be explicitly identified as rule-based.
- The substitution experience should draw from a broad, well-tagged exercise library, show multiple viable alternatives with explanations and trade-offs, and respect selected equipment and user constraints.
- AI-assisted workout and substitution recommendations should **appear as ordinary entries in the existing exercise list**, not a separate AI dashboard or disruptive popup. The user reviews and approves before anything is added or replaced. A suggested workout appends selected, non-duplicate exercises to the current session; it never silently erases the existing list. A substitute still replaces only the user-selected exercise after a change preview.
- A completed workout stores **which gym** it took place in, if the user wishes to specify one.
- Exercise notes belong to a **specific workout occurrence**, stay attached to that record, and are reviewable later. They do not automatically change the reusable routine.
- Repeated routines such as **Workout A** must be quickly accessible in Training and during workouts, with a path to prior and upcoming occurrences.
- A saved routine expands in Training to show real previous dates and upcoming planned dates, with completed/not-logged/unfinished status based only on actual saved records. Tapping a date navigates the calendar to it. The pre-workout overview may show the same optional related-date list below the primary start and leave controls; do not interrupt the active set logger.
- Tapping an exercise opens its detail view (muscle focus, equipment, movement information) and its **logged progression**, not a decorative or invented chart.
- The user can reopen/restart an exercise completed accidentally. This must not silently erase logged weights, reps, or notes.
- A workout stays active when the user temporarily navigates to Home, Nutrition, Progress or Training. Provide a persistent **Resume workout** affordance; navigation is not equivalent to finishing the session.
- After finishing, offer an optional free-text reflection covering muscles to prioritise, constraints, or anything the user wishes the assistant to consider. AI may use it as context for **future proposed changes**, but must explain the interpretation and ask approval before changing the plan.
- After writing an optional reflection, the user must have a prominent **Save workout and go Home** action. The progression review must offer a **Save note & go Home** exit too; exploring or declining AI proposals never blocks navigation.

## Nutrition

- Manual macro/calorie targets, optional collaborative setup, or skip.
- Personalised recipe feed; recipes support direct ingredient editing and optional AI modification.
- Comprehensive nutrition diary; one-tap exact-as-recommended / meal-prep logging.
- Conventional food search plus optional AI-assisted logging.
- AI recipe ingredients and macros must be clearly approximate and editable; do not pretend exact calculations.
- Later: high-protein fakeaway recipes, meal prep constrained by preferences, dietary restrictions, budget, macro density, repeated meals and user-selected strict/flexible budget.
- **Nutrition recipe feed:** Recipe feed opens by default, with eight clearly sample, ingredient-led meals, optional user-chosen per-meal protein/calorie/diet preferences, search, meal filters, saved recipes, and a bottom-sheet ingredient/method view with portion scaling. The feed sorts by preferences without asserting personalised medical advice. Approximate macros are computed from illustrative ingredient averages and explicitly labelled; saved recipes and preferences persist locally.
- **Current Nutrition Diary increment:** A Food diary tab provides day navigation, real user-logged daily kcal/protein/carbs/fat totals, four meal groups, editable/removable entries, 24 common food reference items searched and weighed by grams, and manual food/label entry. From a recipe detail the user can log the exact displayed portions to today's diary in one tap. No fake targets, AI-initiated logging or silent food additions. Local entries snapshot nutrition at logging time and are backward-compatible with the existing recipe persistence. Recipe feed remains the default; Progress → Nutrition now derives actual dated charts, logged-day averages and a diary deep-link from these saved records. Live AI and meal prep remain future work. See `NUTRITION_DIARY_SPEC.md`.
- **Recipe customisation under review:** An existing recipe's detail sheet opens a shared manual/guided editor. Users can change gram weights, add/remove ingredients from a small reference list, and edit recipe name/method. A bounded suggestion mode supports one change at a time and reviews what/why/trade-off/approximate macro comparison with explicit Apply or Dismiss. Saving creates a **new** personal version available in Saved and loggable as usual; originals and historical food entries do not change. Custom versions do not inherit dietary-safety tags. Local rules are labelled clearly, with no pretence of live AI or reliable exact-goal optimisation. See `RECIPE_CUSTOMISATION_SPEC.md`.

## Progress and AI

- Strength, Consistency and Nutrition have equal conceptual weight, with drill-down detail.
- Compare past performance *and* personal goals.
- In Progress, an optional exercise weight goal is chosen and changed by the user, not an AI model. Comparisons must use completed sets and describe the period; calendar plans alone cannot count as completed workouts. The Strength view now contains three subviews: graphs for repeated completed workouts, graphs for each logged exercise, and a manual body-weight log/graph. Workout performance may be displayed as total completed weighted-set load × reps or completed-set count, with metric limitations explained. Body-weight readings are user-entered, locally stored, date-filtered, editable and removable with confirmation; no target weight is imposed.
- Plateau insight should start a collaborative investigation, not assert an unsupported cause.
- AI has full fitness context by default, with user-visible privacy and permission controls.
- Contextual uncertainty labels with optional explanation.

## MVP boundary

First MVP: training-first, a connected plan → log → progression experience, functional assistant, recipe discovery/customisation and nutrition tracking, trend/goal comparisons and contextual AI. The **Home design, revised Training Calendar concept and active set logger visual direction have been approved**. The week-first Training route, routine builder and set logger now have guest-first local persistence for saved routines, finite weekly repeated workouts, exercise library, unfinished session and workout records. **Indefinite recurrence, cloud backup and real AI remain outstanding.** No unrelated product screen should be developed without approval.

## Profile and mobile installability — November 2026

- Home's former placeholder profile affordance now opens a real `/profile` route. It is editable and guest-first, with locally saved personal details, primary fitness goal, typical training schedule and equipment/gym preferences.
- Profile reuses the existing Nutrition preference editor and the existing AI knowledge/explanation/context controls. It does **not** create conflicting duplicate AI or macro settings. Profile edits don't silently reconfigure workouts, and no account sign-up is falsely presented as functional.
- The web review now exports as a static Expo web app with an installable manifest and FitFlow monogram; a private browser-based Home Screen install is possible, but it requires connectivity and does not constitute a native signed APK or IPA. See `PROFILE_SPEC.md` and `../INSTALL_ON_PHONE.md`.
