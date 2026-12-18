import { recipes, type Recipe, type RecipeIngredient } from '../data/recipes';
import { recipeMacros } from './recipeMath';

export type RecipeSuggestion = {
  title: string;
  explanation: string;
  tradeOff: string;
  ingredientName: string;
  before: number;
  after: number;
  ingredients: RecipeIngredient[];
};
export type SuggestionResponse = { suggestion: RecipeSuggestion | null; message: string };

const dairy = /yoghurt|yogurt|cottage cheese|\bmilk\b|\bcream\b|\bcheese\b/i;
const meat = /chicken|turkey|beef|salmon|tuna|\bpork\b|\bbacon\b/i;
const soyYoghurt: RecipeIngredient = { name: 'Plain unsweetened soy yoghurt', grams: 100, per100: { kcal: 48, protein: 4, carbs: 2.5, fat: 2.5 } };
const firmTofu: RecipeIngredient = { name: 'Firm tofu', grams: 200, per100: { kcal: 130, protein: 14, carbs: 2, fat: 8 } };

export function suggestRecipeChange(recipe: Recipe, request: string): SuggestionResponse {
  const query = request.trim().toLowerCase();
  if (!query) return { suggestion: null, message: 'Describe one change, or choose a starting point.' };
  const wantsProtein = /protein|muscle/.test(query);
  const wantsLighter = /calori|lighter|less energy|lower fat/.test(query);
  const wantsDairyFree = /dairy.free|no dairy|without dairy/.test(query);
  const wantsVegetarian = /vegetarian|meat.free|without meat|no meat/.test(query);
  const matched = [wantsProtein, wantsLighter, wantsDairyFree, wantsVegetarian].filter(Boolean).length;
  if (matched !== 1 || /\d+\s*(g|gram|kcal|calor)/.test(query)) return { suggestion: null, message: 'This local example handles one broad change at a time, not exact macro targets or combined constraints. You can edit quantities yourself, or try a single starting point.' };

  let index = -1;
  let replacement: RecipeIngredient | null = null;
  let title = '';
  let explanation = '';
  let tradeOff = '';
  if (wantsProtein) {
    const ranked = recipe.ingredients.map((ingredient, i) => ({ i, protein: ingredient.grams * ingredient.per100.protein / 100, density: ingredient.per100.protein / Math.max(ingredient.per100.kcal, 1) }));
    const best = ranked.filter((item) => item.density >= 0.07).sort((a, b) => b.protein - a.protein)[0];
    if (best) {
      index = best.i;
      const item = recipe.ingredients[index];
      replacement = { ...item, grams: Math.min(item.grams + 60, 3000) };
      title = 'Add a little more protein';
      explanation = `Increase ${item.name.toLowerCase()} by ${replacement.grams - item.grams} g. Its reference values make it a relatively protein-rich ingredient.`;
      tradeOff = 'Portion size and calories also increase; this is not an exact protein-target calculation.';
    }
  } else if (wantsLighter) {
    const candidates = recipe.ingredients.map((ingredient, i) => ({ i, energy: ingredient.grams * ingredient.per100.kcal / 100, density: ingredient.per100.protein / Math.max(ingredient.per100.kcal, 1) }));
    const best = candidates.filter((item) => item.density < 0.12 && recipe.ingredients[item.i].grams >= 10).sort((a, b) => b.energy - a.energy)[0];
    if (best) {
      index = best.i;
      const item = recipe.ingredients[index];
      replacement = { ...item, grams: Math.max(1, Math.round(item.grams * 0.75)) };
      title = 'Try a lighter serving';
      explanation = `Reduce ${item.name.toLowerCase()} by ${item.grams - replacement.grams} g to bring down this recipe's estimated calories.`;
      tradeOff = 'The meal may be smaller or less filling, and other macros can change.';
    }
  } else if (wantsDairyFree) {
    index = recipe.ingredients.findIndex((item) => dairy.test(item.name));
    if (index >= 0 && /yoghurt|yogurt/i.test(recipe.ingredients[index].name)) {
      const item = recipe.ingredients[index];
      replacement = { ...soyYoghurt, grams: item.grams };
      title = 'Try a dairy-free swap';
      explanation = `Replace ${item.name.toLowerCase()} with the same weight of plain soy yoghurt.`;
      tradeOff = 'Flavour, thickness and protein will differ. Check the exact product for allergens and suitability.';
    } else index = -1;
  } else if (wantsVegetarian) {
    index = recipe.ingredients.findIndex((item) => meat.test(item.name));
    if (index >= 0) {
      const item = recipe.ingredients[index];
      replacement = { ...firmTofu, grams: Math.max(150, Math.min(250, item.grams + 50)) };
      title = 'Explore a meat-free swap';
      explanation = `Replace ${item.name.toLowerCase()} with firm tofu as the main protein ingredient.`;
      tradeOff = 'Texture, seasoning, cooking time and protein content change. Review all other ingredients and the method.';
    }
  }
  if (index < 0 || !replacement || replacement.grams === recipe.ingredients[index].grams && replacement.name === recipe.ingredients[index].name) {
    return { suggestion: null, message: 'I cannot make a responsible simple swap for this recipe. Try editing the ingredients manually instead.' };
  }
  const ingredients = recipe.ingredients.map((item, i) => i === index ? replacement : { ...item });
  const suggested = { ...recipe, ingredients };
  const original = recipeMacros(recipe);
  const updated = recipeMacros(suggested);
  return {
    message: `Estimated change: ${updated.kcal - original.kcal >= 0 ? '+' : ''}${updated.kcal - original.kcal} kcal and ${updated.protein - original.protein >= 0 ? '+' : ''}${updated.protein - original.protein} g protein per portion.`,
    suggestion: { title, explanation, tradeOff, ingredientName: recipe.ingredients[index].name, before: recipe.ingredients[index].grams, after: replacement.grams, ingredients },
  };
}

export function validateCustomRecipe(recipe: Recipe): string | null {
  if (!recipe.id.startsWith('custom-') || recipe.id.length > 100 || recipes.some((item) => item.id === recipe.id)) return 'Invalid recipe identity.';
  if (!recipe.title.trim() || recipe.title.length > 85 || recipe.description.length > 240) return 'Recipe title or description is too long.';
  if (!['Breakfast', 'Lunch', 'Dinner'].includes(recipe.meal) || !Number.isFinite(recipe.minutes) || recipe.minutes < 1 || recipe.minutes > 240) return 'Invalid meal or preparation time.';
  if (!Array.isArray(recipe.tags) || recipe.tags.length !== 0) return 'Edited recipes cannot claim automatic dietary labels.';
  if (!Array.isArray(recipe.ingredients) || recipe.ingredients.length < 1 || recipe.ingredients.length > 20) return 'Keep between 1 and 20 ingredients.';
  for (const item of recipe.ingredients) {
    if (!item || typeof item.name !== 'string' || !item.name.trim() || item.name.length > 95 || !Number.isFinite(item.grams) || item.grams < 1 || item.grams > 3000 || !item.per100) return 'Each ingredient needs a name and a weight between 1 and 3,000 g.';
    const values = [item.per100.kcal, item.per100.protein, item.per100.carbs, item.per100.fat];
    if (values.some((value, i) => typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > (i === 0 ? 1000 : 100))) return 'Ingredient estimates are not valid.';
  }
  if (!Array.isArray(recipe.steps) || recipe.steps.length < 1 || recipe.steps.length > 12 || recipe.steps.some((step) => typeof step !== 'string' || !step.trim() || step.length > 800)) return 'Review the preparation instructions.';
  return null;
}

export function newCustomRecipe(original: Recipe, title: string, ingredients: RecipeIngredient[], method: string): Recipe {
  return {
    id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: title.trim(),
    description: `Your adaptation of ${original.title}. Ingredients and macros are approximate.`,
    meal: original.meal,
    minutes: original.minutes,
    tags: [], // No automatic diet/allergen label when ingredients change.
    ingredients: ingredients.map((item) => ({ ...item, per100: { ...item.per100 } })),
    steps: method.split('\n').map((step) => step.trim()).filter(Boolean),
  };
}
