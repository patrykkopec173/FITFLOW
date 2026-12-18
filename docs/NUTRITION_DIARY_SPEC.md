# FitFlow Nutrition — daily diary review

Status: implemented as the next, owner-requested Nutrition increment; pending owner visual/device review.

## Position in the product

- Opening **Nutrition** still shows the approved **Recipes** feed. An adjacent **Food diary** tab opens logging, without a takeover screen or extra navigation destination.
- The diary is for food the user chooses to record, not AI-defined intake targets. The day header steps backward/forward by one date; tapping the date supports a validated date jump. Future dates are unavailable.
- Daily **kcal, protein, carbohydrate and fat** are totals of actual locally logged entries. There are no fake rings, invented calorie targets or completion percentages.
- Each date has Breakfast, Lunch, Dinner and Snacks, shown in that order. Each meal offers an **Add** control and lists its food names, quantities and approximate contribution. A logged row opens an editor for amount/meal and a confirm-before-remove action.

## Add food

- Recipe details offer **Log N portions to today’s diary** after the user reviews portions and approximate macro totals. One tap adds a recipe entry with the selected number of portions and takes the user to the diary; no additional confirmation is needed for this directly requested, reversible action.
- Diary **Add food** supports a searchable starter list of 24 common foods. Reference nutrition is per 100g; user enters grams consumed. It is **not** a branded food database.
- **Manual entry** accepts a named meal and its eaten-serving kcal/protein/carbs/fat; useful for packaging labels and foods absent from the starter reference list.
- Both paths let the user select which meal to assign; no inferred mealtime or silent changes.

## Storage, truthfulness, and limits

- Uses the existing local, version-1 Nutrition storage key and extends its contents backward-compatibly with `diaryEntries`. Existing recipe preferences/saves load intact; entries are individually validated and duplicate IDs excluded at hydration.
- The nutrients associated with a log are **snapshotted at logging time**. Later recipe edits will not retroactively change historic intake.
- Meal energy and macronutrient data are approximations, and manual entries rely on the user. No live AI, barcode scanning, verified branded nutrient lookup, micronutrient calculations, or Cloudflare inference are available.
- Saved diary entries now feed **Progress → Nutrition**, re-read on focus. That view groups logged food by date, supports period filters and charts calories/protein/carbs/fat with genuine recorded values. An explicit link opens the diary directly; ordinary Nutrition navigation still defaults to Recipes. Dates with no logged foods do not become zero-intake values.
- Unreadable storage shows a warning and prevents unsafe overwrite. Data live on this device/browser, not a secure cloud account.

## Review criteria

1. Recipes remain the Nutrition default, and the Food diary is reachable without leaving the section or interrupting an ongoing workout.
2. Date changes, all four meal groups, add/edit/delete and empty-date states work on narrow phones and with a keyboard open.
3. Logging a recipe with more than one portion yields the displayed values and navigates to the correct date.
4. The food-search path updates estimates when grams change. Manual foods retain the user-entered eaten-serving values.
5. Reloading restores existing recipe preferences, saved recipes, and dated diary entries. Invalid rows cannot become food history.
6. All figures have meaningful units and source/approximation disclosure. No AI or recommended calorie target is implied.

## Next reviewed steps — not implemented here

Explore collaboratively agreed daily targets (separate from existing per-meal recipe preferences), meal-prep plans, improved food catalog coverage and eventual AI-backed assistance. Do not infer a daily goal or complete intake from partial logs.
