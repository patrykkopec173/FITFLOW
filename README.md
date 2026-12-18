## New: device PIN and profile impact review (prototype)

The Profile → Data and backup screen now offers a local **four-digit PIN** for reopening the HTTPS web app, plus a clear warning that it is not an authenticated account or cloud backup. Profile editors now open a **Save changes → Review impact** dialog that explains possible consequences and links to the relevant plan without changing it automatically. See [docs/ACCOUNT_PIN_AND_PROFILE_REVIEW.md](docs/ACCOUNT_PIN_AND_PROFILE_REVIEW.md). Real email verification, account recovery and secure cross-device login remain future backend work.

# FitFlow

FitFlow is a training-first fitness app that treats AI as a **collaborative partner**, not as the main attraction. This Expo / React Native / TypeScript prototype includes Home, a week-first Training calendar, reusable routine builder, pre-workout overview and active workout logger, based on designs reviewed by the owner.

## Preview

Requirements: Node.js and npm.

```bash
npm install
npx expo start
```

Open the Expo Go preview on a phone or press `w` for the web preview. Expo Router powers the route structure. To view the skippable-onboarding empty state on web, visit `/?preview=no-plan`. The separate [phone-install guide](INSTALL_ON_PHONE.md) explains how the hosted preview can be added to an iPhone or Android Home Screen; this is an installable **web app**, not a signed APK/IPA.

Checks:

```bash
npm run typecheck
npm run lint
npm run test:calendar
npm run test:exercises
npm run test:workout-request
npm run test:recommendations
npm run test:storage
npm run test:plans
npm run test:icons
npm run test:progression
npm run test:progress
npm run test:nutrition
npm run test:diary
npm run test:nutrition-progress
npm run test:assistant
npm run test:profile
npm run test:recipes
```

The Home screen is interactive: selecting weekdays updates the session, expanding the exercise list reveals remaining exercises, and selecting “Up next” changes the day selection. **Swipe up to scroll** past the featured workout to weekly progress. The Training tab opens a **weekly calendar**: swipe horizontally or use the week arrows to move by exactly one week, select a day, or switch to a full-month calendar. Tap **View exercises** for the exercise finder; it has search, muscle, compound/isolation and equipment filters, an 80+ movement sample reference, **Create your own exercise**, exercise details and multiple curated alternatives with trade-offs. The substitute picker also lets users describe their needs; recommendations appear at the top of that **same exercise list** and a replacement requires approval. From a scheduled Training session, tap **Describe a workout** to enter a natural-language request, review suggestions and explicitly **add selected non-duplicate exercises** to the current list (existing exercises stay). **Start workout** opens a dedicated pre-workout overview, followed by the active logger. Each set has editable weight and reps, a completion control, a reopen action and a rest timer. Each exercise can keep a session-only note. The gym name and post-workout reflection are optional. From an active workout, Home, Training and the Nutrition recipe feed can be browsed without finishing; use the **Resume workout** banner to return. Completed session records appear in Training and are restored after reopening the app. The current exercise is prominent; the remaining exercises are accessible from a collapsible list.

**Data and AI limitations:** all scheduled sample sessions and exercise metadata remain illustrative. Training changes, custom exercises, notes, completed workouts, progress records and unfinished workouts are saved to **local device/browser storage** using AsyncStorage, with a versioned format and cautious restoration. This storage is unencrypted, device/browser-specific, and can be erased if app data is cleared or the app is uninstalled; it is **not cloud backup or cross-device sync**. The app shows a warning if stored training data cannot be read or changes cannot be saved, instead of silently overwriting existing unreadable data. **The published preview has no Cloudflare AI connection**, so substitution suggestions and natural-language workout proposals currently use labelled local matching, not AI or safety guidance. The optional AI adapter can connect to an authenticated/rate-limited HTTPS Cloudflare Worker through `EXPO_PUBLIC_FITFLOW_AI_ENDPOINT`: request `{ intent, description, original?, candidates }`, response `{ exerciseIds: string[] }`. The Worker must keep its AI binding/secrets server-side; the client only accepts known catalog IDs. Nutrition now includes a locally stored food diary with approximate reference macros, but AI-generated meals, cloud syncing and a verified comprehensive food database are not yet built. No account is connected yet.

For a visual review without starting Expo, compare [`preview/home-scroll-top-390x844.png`](preview/home-scroll-top-390x844.png) and [`preview/home-scroll-scrolled-390x844.png`](preview/home-scroll-scrolled-390x844.png). These show the same viewport before and after a downward content scroll, keeping the assistant and navigation fixed. They are **deterministic design-reference renders** generated from the same colour tokens, Barlow font and screen copy; they are **not emulator/browser screenshots of the React Native runtime**. The 360×780 version checks a narrower composition. Run Expo to see the real UI, which may vary slightly due to platform font metrics and safe-area behaviour.

The owner-approved Training and logger concepts are [`preview/training-weekly-calendar-and-exercise-sheet-concept.png`](preview/training-weekly-calendar-and-exercise-sheet-concept.png) and [`preview/active-workout-set-logger-concept.png`](preview/active-workout-set-logger-concept.png). They are **AI-generated design mockups, not runtime screenshots**. The implemented screens use the same shared palette and components; exact text metrics and layout may vary by device.

## Newly implemented: plan builder and safe exit

Open **Training → +** to create a plan. Choose **Schedule first** to pick the calendar day first, or **Workout first** to build an unscheduled reusable routine. Enter a name, focus and duration, then use the shared exercise finder to add/filter/create movements and adjust their sets and reps. Optional described-workout suggestions require explicit approval. Save the routine with or without a selected date; scheduled workouts can repeat **once, or weekly for 4, 8 or 12 weeks**. The individual dates are shown before saving; an occupied custom date blocks the full schedule rather than silently replacing it. Saved routines appear under **Your routines** with Edit and Schedule controls. Editing the routine does not silently modify workouts already scheduled from it. In Training, remove an individual upcoming occurrence or stop its remaining repeats after explicit confirmation; completed workout history and unfinished sessions are protected. Repeats are finite, not indefinite calendar rules, and are stored on this device.

**Routine continuity:** In **Training → Your routines**, tap a routine's title to expand a date-by-date timeline of previous and upcoming occurrences. It distinguishes completed logs, past dates without logs, unfinished sessions and planned workouts using actual local records. Each date is tappable and moves the calendar to that session. **Edit routine** and **Schedule** remain available as separate actions. When opening a saved scheduled workout, **Before you start** also offers an optional **Other dates for this routine** section below the main workout controls; the active set logger remains focused on the current session. There are no fabricated achievements or inferred workout completions.

**Progress charts:** The **Progress** tab remains navigable while a workout is minimised. It has three screen-width views—**Strength**, **Consistency** and **Nutrition**—changed by a deliberate one-state horizontal swipe or the visible selector. In Strength, choose **Workouts** to view a line graph for a saved routine or repeated workout (total completed lifted weight × reps or completed sets), **Exercises** to graph the heaviest completed set or most reps, or **Body weight** to manually add, update and remove dated readings and see a weight graph. Saved routine occurrences are grouped by routine identity; sample plans do not produce fake records. Every chart uses real saved data, shows explicit dates and values, and declares metric limitations. Choose **4 weeks**, **12 weeks**, **6 months** or a validated custom range. Strength retains user-set exercise weight goals. Consistency shows completed workouts, active days, the preceding equal-length period, calendar-plan completion and meaningful count bars. **Nutrition** now reads saved food diary entries, shows logged-day counts and genuine calorie/protein/carbs/fat trends, and opens the diary directly for review. Unlogged dates are not counted as zero intake; averages are per logged day and never imply a fully tracked diet. All readings and goals are stored locally, not sent to an AI model; no Cloudflare AI or automated goal changes are enabled. See [`docs/PROGRESS_SCREEN_SPEC.md`](docs/PROGRESS_SCREEN_SPEC.md).

**Nutrition recipe feed, diary and customisation:** The **Nutrition** tab still opens on the working recipe feed. Browse eight clearly identified starter meals, search by ingredients, choose Breakfast/Lunch/Dinner, specify optional per-meal protein/calorie and dietary preferences, or save recipes for later. Tapping a recipe opens its ingredient weights, approximate ingredient-derived macros, steps and adjustable portions. The detail screen has a **Log N portions to today’s diary** action that records precisely those chosen portions. The adjacent **Food diary** tab provides day selection, Breakfast/Lunch/Dinner/Snacks sections, daily logged kcal/protein/carbs/fat, a conventional starter food search by grams and manual label-value entry. Logs can be changed or deleted, with confirmation before deletion. **Customise this recipe** opens a manual ingredient/gram and method editor, or a labelled local suggestion review for one broad goal (more protein, lighter, no dairy or meat-free). Suggestions show changes, reasons, trade-offs and before/proposed macro estimates; **Apply** changes only the draft, while **Save my version** creates a new saved personal recipe. It can be reopened and logged into the diary, while the original remains intact. Preferences, saved recipes, custom versions and dated entries persist on the same device/browser. Food values are approximate and there is no comprehensive food database, live AI or automated recommended target. See [`docs/NUTRITION_FEED_SPEC.md`](docs/NUTRITION_FEED_SPEC.md), [`docs/NUTRITION_DIARY_SPEC.md`](docs/NUTRITION_DIARY_SPEC.md) and [`docs/RECIPE_CUSTOMISATION_SPEC.md`](docs/RECIPE_CUSTOMISATION_SPEC.md).

**Universal assistant interaction:** The floating **AI** control now opens a mobile bottom sheet that expands to near full-screen. Training, Nutrition, Progress and General conversations are separated by topic and saved locally. Explanations adapt to independently selected training and nutrition experience and a separate Simple/Balanced/Detailed preference. Actual saved workout and food data can inform replies, with a user-controlled context toggle; users can reveal the reason and uncertainty behind an answer. Supported requests give conservative, read-only guided responses and point to the already implemented Training, Food diary or post-workout review screens when relevant. No routine or meal is changed through chat. **The chat is an honest offline, rule-based experience—no generative Cloudflare AI is connected yet.** This stage validates interaction design before backend integration. See [`docs/ASSISTANT_INTERACTION_SPEC.md`](docs/ASSISTANT_INTERACTION_SPEC.md).

**Profile-aware recommendations milestone:** Profile now supports optional age, height, primary goal, days and session length, equipment, activity outside training, exercise exclusions, dietary restrictions, food preferences and weekly food budget. Current weight uses the single dated Progress weight log. The guided assistant can use these details, logged workouts and saved per-meal Nutrition preferences as context when relevant, and explains which evidence it used; turning context off excludes personal data from new replies. Recipes surface a restriction notice, and the workout-request flow warns that local suggestions cannot reliably assess saved movement exclusions. Saved version 1 guest profiles migrate to version 2 without resetting previous data. These details **do not automatically set calories, diagnose injuries or change routines**. Cloudflare AI and cloud account backup still require separate service credentials and development; free hosting/usage is a bounded MVP target, not a guarantee of unlimited free inference.

On **Before you start**, use the header back arrow, **Back to Training** or **Go to Home** to leave without starting the workout. Navigation from an already active session still minimises the session and keeps Resume available.

See [`docs/PLAN_BUILDER_SPEC.md`](docs/PLAN_BUILDER_SPEC.md) for behaviour, validation and known limitations.

## Icon reliability

The published web preview renders navigation and action icons as inline vector shapes. They do not depend on downloading an icon font, preventing missing-glyph square placeholders on browsers where font requests are blocked. Native Expo builds retain the same icon names through their native renderer. The buttons also provide accessible labels, and the bottom navigation continues to display Home, Training, Nutrition and Progress as text.

## Collaborative progression review

After finishing a workout, write optional notes and tap the prominent **Save workout and go Home** button; there is no requirement to open a progression review. **Review now** and **Save and review later** are alternatives, and completed sessions in Training history also link to `/review`. The review shows actual sets logged, comparisons where genuine prior data exists, optional feedback notes and a transparent next-session suggestion when conservative criteria are met. **Save note & go Home** and **Save note & return to Training** both preserve the reflection. You can edit the proposed rep target, accept it, dismiss it or defer it. Only an explicit approval updates the reusable routine; already-scheduled workouts and history remain unchanged. If the record lacks sufficient evidence, the app states that plainly. This is a **rule-based demonstration**, not live Cloudflare AI. See [`docs/PROGRESSION_REVIEW_SPEC.md`](docs/PROGRESSION_REVIEW_SPEC.md).

## Source of truth

- [`docs/PRODUCT_DECISIONS.md`](docs/PRODUCT_DECISIONS.md) — established UX and product decisions.
- [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) — colours, type, spacing, components and visual rules.
- [`docs/HOME_SCREEN_SPEC.md`](docs/HOME_SCREEN_SPEC.md) — structure, behaviour, states and acceptance criteria.
- [`docs/TRAINING_CALENDAR_SPEC.md`](docs/TRAINING_CALENDAR_SPEC.md) — calendar states, controls and acceptance criteria.
- [`docs/TRAINING_EXPANSION_SPEC.md`](docs/TRAINING_EXPANSION_SPEC.md) — expanded finder, substitutions, notes, continuity and post-workout feedback.
- [`docs/PLAN_BUILDER_SPEC.md`](docs/PLAN_BUILDER_SPEC.md) — plan creation, scheduling, persistence and exit controls.
- [`docs/PROGRESSION_REVIEW_SPEC.md`](docs/PROGRESSION_REVIEW_SPEC.md) — actual-data review, cautious suggestions and explicit approval.
- [`docs/ROUTINE_TIMELINE_SPEC.md`](docs/ROUTINE_TIMELINE_SPEC.md) — routine date history, status rules and navigation.
- [`docs/PROGRESS_SCREEN_SPEC.md`](docs/PROGRESS_SCREEN_SPEC.md) — strength/consistency/nutrition measurements, three-view swipe control and evidence-based charts.
- [`docs/NUTRITION_FEED_SPEC.md`](docs/NUTRITION_FEED_SPEC.md) — first ingredient-led recipe feed, saved preferences, estimation limitations and acceptance criteria.
- [`docs/NUTRITION_DIARY_SPEC.md`](docs/NUTRITION_DIARY_SPEC.md) — daily macro diary, reversible recipe/food logging, persisted history and limitations.
- [`docs/RECIPE_CUSTOMISATION_SPEC.md`](docs/RECIPE_CUSTOMISATION_SPEC.md) — manual ingredient editing, limited collaborative suggestions and explicit preview/approval.
- [`docs/ASSISTANT_INTERACTION_SPEC.md`](docs/ASSISTANT_INTERACTION_SPEC.md) — adaptive expertise, topic chats, context consent, uncertainty and permission-aware assistant actions.
- [`docs/QA_REVIEW.md`](docs/QA_REVIEW.md) — verified checks and outstanding runtime preview limitations.
- [`src/design/tokens.ts`](src/design/tokens.ts) — authoritative design tokens in code.
- [`src/components`](src/components) — reusable building blocks for future screens.
- [`src/app/index.tsx`](src/app/index.tsx) — Home route.
- [`src/app/training.tsx`](src/app/training.tsx) — Training Calendar route.
- [`src/app/workout.tsx`](src/app/workout.tsx) — Pre-workout overview and active logger.
- [`src/app/plan.tsx`](src/app/plan.tsx) — Reusable plan creation and routine editor.
- [`src/app/review.tsx`](src/app/review.tsx) — Collaborative post-workout review and explicit target-change approval.
- [`src/components/RoutineTimeline.tsx`](src/components/RoutineTimeline.tsx) — Shared, date-based routine history and upcoming occurrences.
- [`src/app/progress.tsx`](src/app/progress.tsx) — Swipeable Progress with workout and exercise graphs, manual body-weight log, and goals.
- [`src/app/nutrition.tsx`](src/app/nutrition.tsx) — Recipe discovery, saved meals, preference filtering, recipe logging and diary switch.
- [`src/components/NutritionDiary.tsx`](src/components/NutritionDiary.tsx) — Daily diary, measured food search, manual food logging and history editing.
- [`src/components/RecipeCustomizer.tsx`](src/components/RecipeCustomizer.tsx) — In-place manual ingredient editor and suggestion review with explicit draft/save actions.
- [`src/components/AssistantSheet.tsx`](src/components/AssistantSheet.tsx) — Adaptive topic-based bottom sheet, explanation controls and local chat composer.
- [`src/state/AssistantContext.tsx`](src/state/AssistantContext.tsx) — Shared assistant launcher, context hydration and conversation preferences/persistence.
- [`src/utils/assistantConversation.ts`](src/utils/assistantConversation.ts) — Bounded, testable guided responses and versioned conversation schema.
- [`src/utils/recipeCustomization.ts`](src/utils/recipeCustomization.ts) — Bounded rule-based suggestions, validation and safe personal recipe creation.
- [`src/utils/foodDiary.ts`](src/utils/foodDiary.ts) — Food reference data, logging validation, nutrient maths and date grouping.
- [`src/components/ProgressLineChart.tsx`](src/components/ProgressLineChart.tsx) — Shared, data-backed line chart for native/web.
- [`src/state/TrainingContext.tsx`](src/state/TrainingContext.tsx) — local storage hydration, ordered saves, session edits and completion states.
- [`src/utils/trainingStorage.ts`](src/utils/trainingStorage.ts) — versioned training snapshot schema and cautious validation.
- [`src/data/home.ts`](src/data/home.ts) — clearly labelled illustrative session data.

## Scope boundary

Do **not** expand Nutrition into meal-prep planning, live Cloudflare AI, or more screens without the owner's review. Manual and **rule-based** recipe customisation is a third review candidate; Progress nutrition analytics do not yet consume diary totals.

## Planned implementation sequence

1. Review Training Calendar, plan builder and active logger implementation on a device.
2. Review the finite weekly schedule and safe removal flow on a real mobile browser; consider longer-term repeating rules only after owner feedback.
3. Improve plan management and training progression recommendations based on owner feedback.
4. Review the Strength/Consistency/Nutrition swipe experience and goal setting in Progress on mobile; revise from owner feedback before additional Progress features.
5. Review the Food diary and recipe customisation on mobile, including saved personal versions, before/after macro estimates, and deliberate application of suggestions. Then connect genuine nutrition logs to Progress.
6. Cloudflare Workers AI integration once the relevant local interactions are stable.

## Notes

- The installable web icon and native build icons now use a restrained FitFlow F monogram. A launch/splash experience has not been separately designed.
- Initial example dates and workouts are illustrative fixtures. User-created routines and scheduled dates are persisted locally.
- This is an interactive design review milestone, not a production-ready workout logger.


## Local profiles and live AI (new, not yet deployed)

See `docs/LOCAL_PROFILES_AND_CLOUDFLARE_AI.md` for the separated-PIN profile prototype, opt-in context sharing, Wrangler AI endpoint, constraints and Cloudflare deployment instructions. Do not equate the local PIN with account authentication.
