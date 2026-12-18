import type { Recipe } from '../data/recipes';

/** Approximations from each ingredient's general per-100g reference, never verified product labels. */
export function recipeMacros(recipe: Recipe) {
  const sum = recipe.ingredients.reduce((values, item) => ({
    kcal: values.kcal + item.grams * item.per100.kcal / 100,
    protein: values.protein + item.grams * item.per100.protein / 100,
    carbs: values.carbs + item.grams * item.per100.carbs / 100,
    fat: values.fat + item.grams * item.per100.fat / 100,
  }), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
  return { kcal: Math.round(sum.kcal), protein: Math.round(sum.protein), carbs: Math.round(sum.carbs), fat: Math.round(sum.fat) };
}
