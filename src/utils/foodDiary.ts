import { parseDateKey } from './calendar';
import type { Recipe } from '../data/recipes';

export const mealSlots = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'] as const;
export type MealSlot = typeof mealSlots[number];
export type Nutrients = { kcal: number; protein: number; carbs: number; fat: number };
export type DiarySource = 'recipe' | 'food' | 'manual';
export type DiaryEntry = {
  id: string;
  day: string;
  meal: MealSlot;
  name: string;
  source: DiarySource;
  sourceId: string | null;
  quantity: number;
  unit: 'portion' | 'g' | 'serving';
  /** Historical reference amounts remain attached to the log, so later catalog edits do not rewrite history. */
  perUnit: Nutrients;
};

export const zeroNutrients = (): Nutrients => ({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
const fields: (keyof Nutrients)[] = ['kcal', 'protein', 'carbs', 'fat'];
export const scaleNutrients = (value: Nutrients, amount: number): Nutrients => ({
  kcal: Math.round(value.kcal * amount), protein: Math.round(value.protein * amount * 10) / 10,
  carbs: Math.round(value.carbs * amount * 10) / 10, fat: Math.round(value.fat * amount * 10) / 10,
});
export function entryNutrients(entry: DiaryEntry): Nutrients { return scaleNutrients(entry.perUnit, entry.quantity); }
export function nutritionTotals(entries: DiaryEntry[]): Nutrients {
  const sums = entries.reduce((acc, entry) => {
    for (const key of fields) acc[key] += entry.perUnit[key] * entry.quantity;
    return acc;
  }, zeroNutrients());
  return scaleNutrients(sums, 1);
}
export const dayEntries = (entries: DiaryEntry[], day: string): DiaryEntry[] => entries.filter((entry) => entry.day === day);
export const mealEntries = (entries: DiaryEntry[], meal: MealSlot): DiaryEntry[] => entries.filter((entry) => entry.meal === meal);
export function validQuantity(unit: DiaryEntry['unit'], quantity: number): boolean {
  return Number.isFinite(quantity) && quantity > 0 && quantity <= (unit === 'g' ? 3000 : 20);
}
export function validateEntry(entry: DiaryEntry, today: string): string | null {
  if (!entry.id || entry.id.length > 100 || !parseDateKey(entry.day) || entry.day > today) return 'Choose a real date that is not in the future.';
  if (!mealSlots.includes(entry.meal) || !entry.name.trim() || entry.name.length > 120) return 'Choose a valid food and meal.';
  if ((entry.source === 'recipe' && entry.unit !== 'portion') || (entry.source === 'food' && entry.unit !== 'g') || (entry.source === 'manual' && entry.unit !== 'serving')) return 'The entry measurement does not match the food.';
  if (!validQuantity(entry.unit, entry.quantity)) return 'Choose a valid portion or gram quantity.';
  if (!['recipe', 'food', 'manual'].includes(entry.source)) return 'Unknown food source.';
  if (!fields.every((key) => Number.isFinite(entry.perUnit[key]) && entry.perUnit[key] >= 0 && entry.perUnit[key] <= (key === 'kcal' ? 10000 : 2000))) return 'Nutritional values must be positive, finite numbers.';
  return null;
}

export const makeEntryId = (): string => `entry-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
export function recipeDiaryEntry(recipe: Recipe, macros: Nutrients, portions: number, day: string): DiaryEntry {
  return { id: makeEntryId(), day, meal: recipe.meal, name: recipe.title, source: 'recipe', sourceId: recipe.id,
    quantity: portions, unit: 'portion', perUnit: macros };
}
export function foodDiaryEntry(food: CatalogFood, grams: number, meal: MealSlot, day: string): DiaryEntry {
  return { id: makeEntryId(), day, meal, name: food.name, source: 'food', sourceId: food.id,
    quantity: grams, unit: 'g', perUnit: {
      kcal: food.per100.kcal / 100, protein: food.per100.protein / 100,
      carbs: food.per100.carbs / 100, fat: food.per100.fat / 100,
    } };
}
export function manualDiaryEntry(name: string, nutrients: Nutrients, meal: MealSlot, day: string): DiaryEntry {
  return { id: makeEntryId(), day, meal, name: name.trim(), source: 'manual', sourceId: null,
    quantity: 1, unit: 'serving', perUnit: nutrients };
}

export type CatalogFood = { id: string; name: string; per100: Nutrients; note?: string };
/** Compact conventional food list for the first MVP; not a certified brand or allergen database. */
export const foodCatalog: CatalogFood[] = [
  { id: 'chicken', name: 'Chicken breast, cooked', per100: { kcal: 165, protein: 31, carbs: 0, fat: 3.6 } },
  { id: 'rice', name: 'White rice, cooked', per100: { kcal: 130, protein: 2.7, carbs: 28.2, fat: 0.3 } },
  { id: 'oats', name: 'Rolled oats, dry', per100: { kcal: 389, protein: 16.9, carbs: 66, fat: 6.9 } },
  { id: 'eggs', name: 'Whole egg', per100: { kcal: 143, protein: 13, carbs: 1, fat: 10 } },
  { id: 'whites', name: 'Egg whites', per100: { kcal: 52, protein: 11, carbs: 1, fat: 0.2 } },
  { id: 'milk', name: 'Semi-skimmed milk', per100: { kcal: 47, protein: 3.5, carbs: 4.8, fat: 1.7 } },
  { id: 'yoghurt', name: 'Greek yoghurt, 0% fat', per100: { kcal: 59, protein: 10, carbs: 3.6, fat: 0.4 } },
  { id: 'cottage', name: 'Cottage cheese, low-fat', per100: { kcal: 82, protein: 11, carbs: 3.4, fat: 1.5 } },
  { id: 'banana', name: 'Banana', per100: { kcal: 89, protein: 1.1, carbs: 23, fat: 0.3 } },
  { id: 'apple', name: 'Apple', per100: { kcal: 52, protein: 0.3, carbs: 14, fat: 0.2 } },
  { id: 'potato', name: 'Potato, baked', per100: { kcal: 93, protein: 2.5, carbs: 21, fat: 0.1 } },
  { id: 'sweetpotato', name: 'Sweet potato, cooked', per100: { kcal: 90, protein: 2, carbs: 21, fat: 0.1 } },
  { id: 'salmon', name: 'Salmon fillet', per100: { kcal: 208, protein: 20, carbs: 0, fat: 13 } },
  { id: 'tuna', name: 'Tuna in spring water, drained', per100: { kcal: 116, protein: 26, carbs: 0, fat: 1 } },
  { id: 'beef', name: 'Lean beef, cooked', per100: { kcal: 217, protein: 28, carbs: 0, fat: 11 } },
  { id: 'turkey', name: 'Lean turkey mince, cooked', per100: { kcal: 170, protein: 27, carbs: 0, fat: 7 } },
  { id: 'tofu', name: 'Firm tofu', per100: { kcal: 130, protein: 14, carbs: 2, fat: 8 } },
  { id: 'broccoli', name: 'Broccoli', per100: { kcal: 34, protein: 2.8, carbs: 7, fat: 0.4 } },
  { id: 'oliveoil', name: 'Olive oil', per100: { kcal: 884, protein: 0, carbs: 0, fat: 100 } },
  { id: 'bread', name: 'Wholemeal bread', per100: { kcal: 247, protein: 13, carbs: 41, fat: 4.2 } },
  { id: 'wrap', name: 'Wheat tortilla', per100: { kcal: 312, protein: 8, carbs: 52, fat: 8 } },
  { id: 'beans', name: 'Kidney beans, drained', per100: { kcal: 110, protein: 7, carbs: 20, fat: 0.5 } },
  { id: 'almonds', name: 'Almonds', per100: { kcal: 579, protein: 21, carbs: 22, fat: 50 } },
  { id: 'raspberries', name: 'Raspberries', per100: { kcal: 52, protein: 1.2, carbs: 12, fat: 0.7 } },
];

export function searchFoods(query: string): CatalogFood[] {
  const text = query.trim().toLocaleLowerCase();
  return foodCatalog.filter((food) => !text || food.name.toLocaleLowerCase().includes(text));
}
