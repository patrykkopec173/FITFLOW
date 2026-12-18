# FitFlow visual design system — version 0.1

**Status:** Shared foundation for the approved Home and Training Calendar visual designs. Changes to foundational tokens require review before applying them to additional screens.

## Identity

FitFlow is a useful training instrument. The workout, the user's choices and clear evidence of progress take priority over the AI. It should feel contemporary and athletic without looking like a fitness advertisement or an AI startup.

The selected palette is **Slate & Atlantic**. The supplied fitness UI screenshots inform the level of polish, organisation and information density; their neon effects, photo-heavy cards and AI marketing panels are *not* copied.

## Colour tokens

| Role | Token | Value | Application |
| --- | --- | --- | --- |
| Background | `canvas` | `#F2F4F3` | Main screen backdrop |
| Surface | `surface` | `#FFFFFF` | Navigation and restrained secondary surfaces |
| Primary ink / slate | `ink`, `slate` | `#27343B` | Text and featured workout surface |
| Main action | `atlantic` | `#356176` | Active selection, progress and primary actions |
| Action on dark | `atlanticStrong` | `#3B7792` | Visually distinct workout CTA on slate |
| Quiet | `quiet` | `#E0EAEC` | Unselected progress segments, avatar |
| Subtle text | `muted` | `#617077` | Metadata, AA-compliant on canvas |
| Dividers | `line` | `#D5DDDE` | Group separation |
| Dark-surface text | `onDark` | `#F9FBFA` | Workout panel text |
| Dark-surface metadata | `mutedOnDark` | `#CBD7D9` | Supporting detail in workout panel |

Use colours semantically. Atlantic is not a decorative flourish. Never substitute unexplained accent colours on individual screens.

## Typography

**Font:** Barlow, included in the app bundle. It has readable numerals and a purposeful athletic feel without fashion-driven ornament.

| Role | Approx. size / treatment |
| --- | --- |
| Brand | 29 px, italic bold |
| Page title | 41 px, bold |
| Workout title | 36 px, bold |
| Section title | 25 px, bold |
| Body | 16 px, regular |
| Important body / values | 16 px, semibold |
| Caption | 13 px, medium |
| Eyebrow | 11 px, semibold, letter spacing |
| Major count | 43 px, bold, tabular-looking |

Use a small, coherent hierarchy and large numbers only when a user needs to scan an actual weight, rep count, time or completion measure. Never use large generic motivational headlines. Text permits reasonable OS font scaling.

## Spatial scale

Base spacing unit: **4 px**. Prefer 8, 12, 16, 20, 24 and 32 px gaps. Mobile horizontal content padding is 20 px, reducing to 16 px on narrow screens. Content max width is 480 px on large devices. Rounding: small 8, medium 12, large 18, feature panel 23; circles are reserved for genuine circular controls.

**Home vertical rhythm:** Leave 24–32 px between primary blocks; allow a larger
gap before secondary summary content. Use a minimum 62 px main action height,
approximately 16 px vertical padding for readable exercise rows and a generous
tap target for "View all exercises." Do not compress the workout panel to fit
the whole page above the fold. Keep the main content vertically scrollable,
with fixed tab navigation and the restrained assistant button, plus enough
bottom padding to reveal every item without overlapping those controls.

## Components and their jobs

- `AppText`: controlled typography variants.
- `WeekStrip`: one-week navigation with a visible selected day and a dot only when a session exists.
- `MonthCalendar`: full Monday-first calendar, one selected date, navigation by month and direct month/year picker; check marks indicate completed sessions and dots indicate scheduled ones.
- `SelectedTrainingSession`: the selected calendar day's details and a compact high-contrast workout panel; a no-workout state uses a restrained text-and-action layout.
- `WorkoutPanel`: a single high-contrast anchor for today's training, with exercises and one principal CTA.
- `PrimaryButton`: consistent large action and arrow affordance.
- `FloatingAssistantButton`: shared, fixed universal assistant entry point; no unsolicited AI content.
- `BottomNavigation`: four fixed destinations; Home, Training, Nutrition and Progress are implemented. A minimised workout remains reachable without hijacking the active screen.
- `Progress`: one dominant data view at a time, full-width Strength/Consistency/Nutrition selection with a three-state one-swipe lock. Inside Strength, a restrained secondary selector switches Workouts / Exercises / Body weight. No floating cards or decorative graphs; tables, lines and bars only reflect actual logs.
- `ProgressLineChart`: one reusable mobile-friendly measurement chart, with muted horizontal guides, Atlantic data line, visual point selection, explicit axis bounds, date labels and text-only previous/next controls. Built from React Native views and typography for native/web consistency, with no required third-party charting library. For more than 28 points show a clearly stated recent subset; never interpolate fictional observations.
- `Nutrition` recipe feed: a muted preference summary at top, Discover/Saved controls, a simple search field, horizontal meal filters and one prominent slate recipe feature. Additional recipes appear as editorial rows divided by rules, not generic floating cards. A bottom sheet holds ingredient weights and method, with a restrained portion stepper; macro figures use the same visible approximating convention and descriptive text labels. Do not imply images or AI model output are necessary for discovering recipes.
- `NutritionDiary`: a quiet Recipes / Food diary text-tab split, a functional date navigator, one slate total-intake panel and four plain ruled meal sections. Daily macros are grouped inside a single panel, rather than separately elevated into decorative cards. Food search, gram/portion editing, date jump and confirmation before removal use the existing shared type and touch target rules. Never visualise an invented nutrition goal or calculated adherence rate.
- `Progress → Nutrition`: within the same three-state swipe view and time filter as Strength/Consistency, use two understated ruled count columns and one typographic most-recent-day measurement, then a four-option plain nutrient selector above the existing evidence-based line chart. Keep honest explanatory captions and recent-date rows; avoid decorative macro rings or new standalone cards. A full-width Atlantic action returns to the diary.
- `RecipeCustomizer`: a single bottom sheet following the existing recipe-detail composition, with two ordinary underlined text tabs: Edit ingredients / Explore a change. Line-separated ingredient rows support compact gram entry and a labelled Remove control, and a small food-search list provides Add actions. Original and changed macros sit in a compact side-by-side comparison separated by rules; suggestions use one muted inline review panel, not an AI spotlight or animated glow. Persistent Save control is separate from preview/application, and no automated dietary safety badge appears on a custom recipe.
- `AssistantSheet`: one restrained, bottom-aligned panel above the current screen. A small brand eyebrow, clear title, close/expand controls, four underlined topic labels and a compact adaptation disclosure form its hierarchy. Message history uses light ruled alignment, not inflated chat bubbles; the user's turn may have a quiet fill. Per-response uncertainty and optional Why-this-answer are plain typography. Settings use existing outlined selection buttons and one straightforward context toggle. The composer stays distinct at the bottom. **No glowing AI avatar, fake typing animation, gradients or imposed recommendations.**
- `PrototypeNotice`: honest, dismissible feedback for routes not implemented yet.

Prefer dividers and strong type hierarchy over repeated floating cards. Do not add a card just because a section exists.

## Behaviour and accessibility

- Tap targets at least 44 × 44 px wherever practical.
- Focus the Home screen on the scheduled session. Do not interrupt workouts with proactive AI prompts.
- Let users manually review, dismiss or edit significant AI suggestions before changes are applied.
- Use explicit `accessibilityLabel`, roles and selected states on meaningful controls.
- Avoid text over photos, motion-dependent understanding, hidden controls and decorative charts.
- Empty states are useful, not punitive. A guest without a plan sees **Create Your First Plan**.
- Render thoughtfully for narrow phones, large phones and tablets; scroll when content grows rather than shrinking meaningful text.
- The Training calendar is a date-selection surface, not an achievement heatmap. Keep empty days visually quiet, one marker per session state and the calendar readable without scanning a wall of card outlines.

## Anti-slop review checklist

1. Could the screen be mistaken for an unrelated product if its logo changes?
2. Is every icon, colour and chart communicating useful information?
3. Is the workout action visible before decorative content?
4. Does the screen remain credible with AI unavailable?
5. Are loading, empty, error and completed states explicit?
6. Do components maintain the same typography, spacing and roles across screens?

If any answer is concerning, revise the screen rather than adding visual effects.

## Profile visual pattern

- Use a quiet, ruled settings list instead of large repetitive cards. The single dark Slate identity area denotes the guest account status and the user's chosen name; it is not a gamified achievement panel.
- Grouped headings distinguish identity, fitness, AI controls and account privacy. Each row includes a task-specific summary and a clear, touch-sized affordance. Modal editors reuse the current Barlow scale, Atlantic selected state and compact, square-rounded controls.
- The profile's assistant controls and nutrition preferences are entry points into **one existing state each**. Preserve editable explicit-choice UI, a readable uncertainty/consent explanation and a visible save or done action.
- Never display demo user identity, fake cloud sync badges or unverified health metrics. On Home, the profile entry uses an initial, not a stock portrait.
- The app's installable web icon is a restrained F monogram on Slate, distinct from Expo starter artwork. Its horizontal accent is a flat Atlantic tone, without glow or gradients.
