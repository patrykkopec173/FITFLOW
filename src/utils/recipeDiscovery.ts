import { recipes, type DietPreference, type MealType, type Recipe } from '../data/recipes';
import { validateEntry, type DiaryEntry, type Nutrients } from './foodDiary';
import { validateCustomRecipe } from './recipeCustomization';
import { recipeMacros } from './recipeMath';
import { dateKey, systemToday } from './calendar';

export { recipeMacros } from './recipeMath';
/** Both the Nutrition editor and read-only Progress view use this on-device snapshot. */
export const NUTRITION_STORAGE_KEY = '@fitflow/nutrition/v1';

export type NutritionPreferences = { proteinTarget: number | null; calorieTarget: number | null; diet: DietPreference };
export type RecipeFilter = { query: string; meal: MealType | 'All meals'; savedOnly: boolean };
export const defaultNutritionPreferences: NutritionPreferences = { proteinTarget: null, calorieTarget: null, diet: 'All diets' };

export function meetsPreferences(recipe: Recipe, preferences: NutritionPreferences): boolean {
  const macros = recipeMacros(recipe);
  return (preferences.proteinTarget === null || macros.protein >= preferences.proteinTarget) &&
    (preferences.calorieTarget === null || macros.kcal <= preferences.calorieTarget) &&
    (preferences.diet === 'All diets' || recipe.tags.includes(preferences.diet));
}

export function filteredRecipes(preferences: NutritionPreferences, filter: RecipeFilter, savedIds: string[], additionalRecipes: Recipe[] = []): Recipe[] {
  const query = filter.query.trim().toLocaleLowerCase();
  const selection = [...additionalRecipes, ...recipes].filter((recipe) =>
    (filter.meal === 'All meals' || recipe.meal === filter.meal) &&
    (preferences.diet === 'All diets' || recipe.tags.includes(preferences.diet)) &&
    (!filter.savedOnly || savedIds.includes(recipe.id)) &&
    (!query || `${recipe.title} ${recipe.description} ${recipe.ingredients.map((item) => item.name).join(' ')}`.toLocaleLowerCase().includes(query)));
  if (preferences.proteinTarget === null && preferences.calorieTarget === null) return selection;
  return selection.sort((a, b) => {
    const score = (recipe: Recipe) => {
      const macros = recipeMacros(recipe);
      const belowProtein = preferences.proteinTarget !== null ? Math.max(0, preferences.proteinTarget - macros.protein) * 4 : 0;
      const aboveCalories = preferences.calorieTarget !== null ? Math.max(0, macros.kcal - preferences.calorieTarget) * 0.3 : 0;
      const targetProximity = preferences.proteinTarget !== null ? Math.abs(preferences.proteinTarget - macros.protein) * 0.3 : 0;
      return belowProtein + aboveCalories + targetProximity;
    };
    return score(a) - score(b);
  });
}

const safeTarget = (value: unknown, max: number): number | null => value === null || value === undefined ? null : typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= max ? value : null;
export const dietChoices: DietPreference[] = ['All diets', 'Vegetarian', 'No dairy ingredients', 'No gluten ingredients'];

export type NutritionSnapshot = { preferences: NutritionPreferences; savedIds: string[]; diaryEntries: DiaryEntry[]; customRecipes: Recipe[] };

function safeCustomRecipes(value: unknown): Recipe[] {
  if (!Array.isArray(value)) return [];
  const valid: Recipe[] = [];
  const ids = new Set<string>();
  for (const item of value.slice(-50)) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const candidate = item as Recipe;
    if (typeof candidate.id !== 'string' || ids.has(candidate.id)) continue;
    try {
      if (!validateCustomRecipe(candidate)) { valid.push(candidate); ids.add(candidate.id); }
    } catch { /* Invalid or incomplete user data are never restored as recipes. */ }
  }
  return valid;
}

function safeDiaryEntries(value: unknown): DiaryEntry[] {
  if (!Array.isArray(value)) return [];
  const today = dateKey(systemToday());
  const ids = new Set<string>();
  const valid: DiaryEntry[] = [];
  for (const item of value.slice(-1200)) {
    if (item === null || typeof item !== 'object' || Array.isArray(item)) continue;
    const entry = item as Record<string, unknown>;
    const macros = entry.perUnit;
    if (macros === null || typeof macros !== 'object' || Array.isArray(macros)) continue;
    const nutrients = macros as Record<string, unknown>;
    if (!['kcal', 'protein', 'carbs', 'fat'].every((key) => typeof nutrients[key] === 'number')) continue;
    const parsed: DiaryEntry = {
      id: typeof entry.id === 'string' ? entry.id : '',
      day: typeof entry.day === 'string' ? entry.day : '',
      meal: entry.meal as DiaryEntry['meal'], name: typeof entry.name === 'string' ? entry.name : '',
      source: entry.source as DiaryEntry['source'],
      sourceId: typeof entry.sourceId === 'string' ? entry.sourceId : null,
      quantity: typeof entry.quantity === 'number' ? entry.quantity : NaN,
      unit: entry.unit as DiaryEntry['unit'], perUnit: nutrients as Nutrients,
    };
    if (!ids.has(parsed.id) && !validateEntry(parsed, today)) { ids.add(parsed.id); valid.push(parsed); }
  }
  return valid;
}

export function decodeNutritionSnapshot(raw: string | null): NutritionSnapshot {
  if (raw === null) return { preferences: defaultNutritionPreferences, savedIds: [], diaryEntries: [], customRecipes: [] };
  const envelope = JSON.parse(raw) as { version?: unknown; data?: unknown };
  if (!envelope || envelope.version !== 1 || typeof envelope.data !== 'object' || envelope.data === null || Array.isArray(envelope.data)) throw new Error('Unreadable nutrition preferences');
  const data = envelope.data as { preferences?: Record<string, unknown>; savedIds?: unknown; diaryEntries?: unknown };
  const diet = data.preferences?.diet;
  const customRecipes = safeCustomRecipes((data as typeof data & { customRecipes?: unknown }).customRecipes);
  const validIds = new Set([...recipes.map((recipe) => recipe.id), ...customRecipes.map((recipe) => recipe.id)]);
  return {
    preferences: {
      proteinTarget: safeTarget(data.preferences?.proteinTarget, 120),
      calorieTarget: safeTarget(data.preferences?.calorieTarget, 1800),
      diet: typeof diet === 'string' && dietChoices.includes(diet as DietPreference) ? diet as DietPreference : 'All diets',
    },
    savedIds: Array.isArray(data.savedIds) ? [...new Set(data.savedIds.filter((id): id is string => typeof id === 'string' && validIds.has(id)))].slice(0, 100) : [],
    diaryEntries: safeDiaryEntries(data.diaryEntries),
    customRecipes,
  };
}

export function encodeNutritionSnapshot(preferences: NutritionPreferences, savedIds: string[], diaryEntries: DiaryEntry[] = [], customRecipes: Recipe[] = []): string {
  return JSON.stringify({ version: 1, data: { preferences, savedIds, diaryEntries, customRecipes } });
}
