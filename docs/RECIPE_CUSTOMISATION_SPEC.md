# FitFlow — collaborative recipe customisation

Status: first working manual and limited rule-based suggestion flow. Owner mobile review pending. No connected model is represented as live.

## Entry and structure

- Open **Nutrition → Recipes → any recipe → Customise this recipe**. The ingredient editor and suggestion review share one bottom sheet; there is no extra app tab or AI dashboard.
- **Edit ingredients** opens first. The original ingredients are an editable draft: quantity in grams, remove, search common reference foods to add; recipe title and preparation steps are also editable.
- The review includes original versus draft approximate kcal/protein/carbs/fat per portion, calculated from the retained ingredient reference values. Inputs are checked (1–3,000g each, 1–20 ingredients, a named recipe, sensible method).
- **Save my version** creates a separately named saved recipe, never overwrites a sample or another user version. The user may revisit it from Saved and log chosen portions in the usual diary flow. Existing logged meals retain their earlier nutrient snapshot.
- Edited versions receive **no automatic diet/allergen labels**. Active dietary filters may hide saved versions; the UI explains that instead of silently claiming suitability.

## Optional collaborative suggestion review

- **Explore a change** lets the user type a request or select More protein, Lighter meal, No dairy, or Vegetarian option. These are deterministic, limited local examples, **not Cloudflare AI** or nutrition-professional assessment.
- The matching rule targets one broad change only: increase a suitable protein ingredient, reduce a less protein-dense high-energy ingredient, replace yoghurt with soy yoghurt, or replace one meat/fish ingredient with tofu where possible.
- If the request is unsupported, combines different constraints, or specifies numerical macro targets, say so directly instead of pretending to fulfil it. Cases without a reasonable one-step candidate also receive an explanation.
- A suggestion shows the ingredient change, a stated rationale, its trade-off, and **before-versus-proposed** approximate macro amounts. **Apply to my draft** is a separate explicit action; **Dismiss** discards it. Saving remains another deliberate step after reviewing ingredients and preparation method.
- Cancel closes the editor without changing the original recipe or saved versions. Nothing is changed during an active workout or added to the diary automatically.

## Persistence and scope

- Nutrition snapshot version 1 remains compatible with older preferences, saves and diary entries, adding a validated `customRecipes` array (max 50 loaded).
- Custom recipe ingredient quantities, macro reference values, name and preparation steps persist on this browser/device via AsyncStorage. No account sync or verified branded nutrient library exists.
- Current suggestions do not guarantee calorie, protein or budget goals; a future Cloudflare AI integration can use the same explicit change-preview contract, after safety and prompt-injection checks.

## Acceptance criteria

1. Opening and cancelling customisation does not mutate the recipe, nutrition log, or saved list.
2. Ingredient changes visibly recalculate the draft estimate; unreasonable numeric input blocks saving.
3. Unsupported and multi-constraint requests admit their limitations. Supported proposals include relevant trade-offs and explicit Apply/Dismiss, never silent changes.
4. A saved version is distinct from its source, available under Saved (unless a dietary filter hides it), and loggable through the existing recipe control.
5. Refreshing preserves saved versions and existing diary and recipe preferences; corrupt or conflicting IDs do not become trusted custom recipes.
6. Mobile sheets scroll with keyboard open, minimum touch targets remain 44px, and labels explain estimated macros and lack of live AI.

Next separate milestones: connect actual diary totals to Progress and then explore meal preparation/repetition, as previously agreed.
