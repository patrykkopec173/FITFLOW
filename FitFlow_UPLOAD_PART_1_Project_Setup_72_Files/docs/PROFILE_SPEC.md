# FitFlow — Profile & phone access

## Purpose

The Profile is a user-controlled source of personalisation, not an AI status dashboard. It should be useful without account creation and must not imply that a changed goal automatically alters a workout. The approved Slate & Atlantic visual language applies: one dark identity surface, ruled settings rows, small and readable control groups, no imagery or effects.

## Route and interactions

- Home profile button opens `/profile`; it shows the user's initial when a name exists, otherwise **G** for Guest. A back action returns Home; the established four bottom tabs remain accessible and an unobtrusive assistant control is available.
- An identity region states **Guest access · This device only**. No misleading sign-up control appears.
- **Personal details:** optional name, age (16–100 years) and height (cm). These do not independently produce a calorie, training-load or medical estimate. Body weight is read from the existing dated **Progress → Strength → Body weight** log, with a deep link rather than a duplicated input or conflicting snapshot.
- **Primary goal:** one optional high-level fitness goal and an optional free-text definition of success. It has no silent effect on existing routines, workouts or progress records.
- **Training setup:** optional typical days/week, duration, equipment access, gym and preferred exercises to avoid. These are preferences to inform future suggestions; workout-specific gym location remains a separate log field.
- **Food & lifestyle:** optional activity outside training, free-text dietary restrictions/allergies, food likes/dislikes and a weekly euro food budget. Nutrition's existing per-meal macro targets stay separate; free-text restrictions are always displayed in the recipe view with a notice that recipes have not been allergen-screened.
- **Nutrition preferences:** deep link to the existing Nutrition recipe preference sheet. Profile does **not** store a conflicting second protein/calorie target; any existing values remain in the Nutrition snapshot.
- **AI collaboration:** controls the existing persistent assistant training knowledge, nutrition knowledge, explanation depth and permission to use saved **profile, weight, workout and nutrition** context. These are the **same state**, not duplicated settings. Explanation style is never a substitute for safety assessment.
- **Data & account:** explain that account creation and cloud sync are not connected. Data persists in device/browser-local, unencrypted AsyncStorage, with a warning if previous data cannot be read or changes cannot be stored.

## Data and validation

- Profile snapshot key remains `@fitflow/profile/v1`, with current envelope `{ version: 2, profile }`. Valid saved version 1 profiles are migrated in memory without losing their previous name, goal or gym setup; a later writable save persists the expanded format.
- Strictly validate known field types, length and numeric ranges before accepting saved data. An unreadable/unknown-version saved snapshot blocks writes instead of replacing it with empty data. Defaults are intentionally blank, with no personal examples filled in.
- Edits to name, goal and training preferences use a local draft and explicit **Save changes**. Closing the sheet discards unsaved changes. AI controls change and persist immediately through the shared assistant provider.
- Nothing is uploaded to a model or cross-device account in this preview. Before live AI integration, review what profile data are actually relevant to each request and allow users to withhold them.
- Age, height and last recorded body weight are relevant to some nutritional questions, not to every exercise suggestion. FitFlow uses only applicable details and never calculates a precise calorie or macro prescription from anthropometrics alone. For users under 18 the guided local response avoids calorie-restriction advice.
- Saved movement exclusions are displayed beside described-workout suggestions, but the **local matching prototype cannot validate them**. A manual review is still required; the app does not claim to have screened suggestions for an injury or medical condition.

## Installable web preview (not a native binary)

- The Expo web export includes a web app manifest, custom HTML metadata, a restrained FitFlow monogram icon and Apple Home Screen metadata. iOS Safari and Android Chrome can add FitFlow to the Home Screen; it launches as a standalone browser-based web app when supported.
- Requires an internet connection to load the private preview; there is **no offline service worker**. Browsers may isolate an installed app's storage from other browsers, so existing browser-local workouts may not transfer automatically. No cloud sync currently exists.
- A separately signed Android APK or iOS/TestFlight native build requires an EAS/Expo build setup and platform-specific signing/account access. The icon assets are configured for native builds, but **no APK/IPA has been produced**.
- Phone install directions for the owner are recorded in `INSTALL_ON_PHONE.md`.

## QA requirements

- Empty guest profile and longer user-supplied names render without clipping on narrow devices.
- Create, cancel, save, reload and edit each profile section. Verify the local name initial updates on Home.
- Nutrition deep link opens the existing preference sheet after loading stored values.
- AI controls must stay in sync with assistant settings, survive reload and still honour context opt-out.
- Corrupt profile snapshots must not be silently overwritten.
- Inspect the exported HTML manifest links, icons, static route refresh and both desktop and mobile viewport layouts.
