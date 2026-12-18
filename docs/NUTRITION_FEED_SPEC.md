# FitFlow Nutrition — recipe-feed review

## Scope

The first Nutrition implementation opens directly on an ingredient-led recipe feed. An owner-requested **Food diary** has subsequently been added as a secondary tab; see `NUTRITION_DIARY_SPEC.md`. Recipe details also offer manually editable personal versions and a bounded, rule-based suggestion flow; see `RECIPE_CUSTOMISATION_SPEC.md`. There is still no meal-prep schedule, user macro calculator, fakeaway generator or live AI recipe chat.

## Layout and interaction

- Match existing Slate & Atlantic tokens and Barlow typography. Use one purposeful slate feature for the first eligible recipe, with the rest as divider-separated text rows; no food stock imagery, neon effects or generic stacked cards.
- Start without a forced calorie or protein target. Opening **Meal preferences** lets a user choose an optional per-meal protein target, maximum estimated calories and a dietary ingredient-category preference. All values can be cleared. These preferences **reorder** starter recipes by a deterministic score and filter the dietary tags; they do not impose or infer a daily calorie requirement.
- Discover and Saved are separate states of the same screen. Users can search recipes and ingredient names, filter by meal category, and save/unsave recipes. The exact choice and saved IDs persist in versioned device-local storage. A recipe detail opens as a dismissible bottom sheet, displaying ingredients in grams, approximate kcal/protein/carbs/fat and a short method; 1–4 portions scale ingredient amounts and indicated totals.
- Empty saved/search/diet states offer a clear way back to discovery without discarding persistent preferences. During an unfinished workout, Nutrition remains accessible and keeps the existing Resume banner.

## Honesty and safety

- This is a curated sample set of eight high-protein-leaning everyday recipes, **not live AI output**. Ingredient values are illustrative typical per-100g nutrition averages; all macros are computed from ingredient amounts, marked as approximations and not treated as verified branded labels.
- Do not label ingredient tags as an allergen guarantee or certified free-from claim. Users must check labels for allergies and dietary needs, especially sauces and processed products.
- Because the user is in control of macro targets, there is no automatically assigned optimal diet, calorie deficit, ideal weight or gym adjustment. The assistant button remains clearly not connected.
- No completion rates or nutrition progress scores may be generated from sample meals. The new Food diary records only explicit user-logged foods with stored estimates; Progress integration is a later step.

## Verification

- Unit tests cover ingredient math, search, meal and dietary filters, order-by-preference behaviour, saved-only mode, persistence and corrupted data rejection. TypeScript and lint must pass, and Expo web export must include `/nutrition`.
- A live mobile review should check low-width wrap of the feed tabs, sheet scrolling with the keyboard, saves surviving reload, ingredient amounts scaling, display of empty states, touch targets, and preserving the active workout.
