const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function load(relativePath, dependencies = {}) {
  const source = fs.readFileSync(path.join(__dirname, '..', relativePath), 'utf8');
  const javascript = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const holder = { exports: {} };
  new Function('module', 'exports', 'require', javascript)(holder, holder.exports, (name) => {
    if (dependencies[name]) return dependencies[name];
    throw new Error(`Unexpected import: ${name}`);
  });
  return holder.exports;
}

const data = load('src/data/recipes.ts');
const calendar = load('src/utils/calendar.ts', { '../data/home': { referenceWeek: [] } });
const diary = load('src/utils/foodDiary.ts', { './calendar': calendar });
const math = load('src/utils/recipeMath.ts');
const customization = load('src/utils/recipeCustomization.ts', { '../data/recipes': data, './recipeMath': math });
const { recipeMacros, meetsPreferences, filteredRecipes, defaultNutritionPreferences, encodeNutritionSnapshot, decodeNutritionSnapshot } = load('src/utils/recipeDiscovery.ts', { '../data/recipes': data, './foodDiary': diary, './calendar': calendar, './recipeCustomization': customization, './recipeMath': math });
const { recipes } = data;
assert.ok(recipes.length >= 8, 'feed has a useful spread of real starter meals');
for (const recipe of recipes) {
  const macros = recipeMacros(recipe);
  assert.ok(macros.kcal > 0 && macros.protein > 0 && Number.isFinite(macros.carbs));
  assert.ok(recipe.ingredients.length >= 3 && recipe.steps.length >= 3);
  assert.ok(recipe.ingredients.every((item) => item.grams > 0 && item.name.length > 2));
}
assert.deepEqual(filteredRecipes(defaultNutritionPreferences, { meal: 'All meals', savedOnly: false, query: '' }, []).map((recipe) => recipe.id), recipes.map((recipe) => recipe.id), 'optional onboarding does not hide recipes');
assert.ok(filteredRecipes(defaultNutritionPreferences, { meal: 'Breakfast', savedOnly: false, query: '' }, []).every((recipe) => recipe.meal === 'Breakfast'));
assert.deepEqual(filteredRecipes(defaultNutritionPreferences, { meal: 'All meals', savedOnly: false, query: 'salmon' }, []).map((recipe) => recipe.id), ['salmon-tray']);
assert.deepEqual(filteredRecipes(defaultNutritionPreferences, { meal: 'All meals', savedOnly: true, query: '' }, ['salmon-tray']).map((recipe) => recipe.id), ['salmon-tray']);
const vegetarian = { proteinTarget: 35, calorieTarget: 550, diet: 'Vegetarian' };
const matching = filteredRecipes(vegetarian, { meal: 'All meals', savedOnly: false, query: '' }, []);
assert.ok(matching.length >= 2 && matching.every((recipe) => recipe.tags.includes('Vegetarian')));
assert.ok(meetsPreferences(matching[0], vegetarian), 'good fits are ranked first where available');
const encoded = encodeNutritionSnapshot(vegetarian, ['salmon-tray', 'eggs-wrap']);
assert.deepEqual(decodeNutritionSnapshot(encoded), { preferences: vegetarian, savedIds: ['salmon-tray', 'eggs-wrap'], diaryEntries: [], customRecipes: [] });
assert.deepEqual(decodeNutritionSnapshot(null), { preferences: defaultNutritionPreferences, savedIds: [], diaryEntries: [], customRecipes: [] });
assert.throws(() => decodeNutritionSnapshot('{'), SyntaxError, 'corrupt data is never silently ignored');
assert.throws(() => decodeNutritionSnapshot('{"version":2,"data":{}}'), /Unreadable/);
const dirty = JSON.stringify({ version: 1, data: { preferences: { proteinTarget: -25, calorieTarget: '600', diet: 'Unknown diet' }, savedIds: ['salmon-tray', 'salmon-tray', 'not-real', 12] } });
assert.deepEqual(decodeNutritionSnapshot(dirty), { preferences: defaultNutritionPreferences, savedIds: ['salmon-tray'], diaryEntries: [], customRecipes: [] });
console.log('Nutrition checks passed: ingredient-derived estimates, live filters, targets, saved recipes and safe persistence.');
