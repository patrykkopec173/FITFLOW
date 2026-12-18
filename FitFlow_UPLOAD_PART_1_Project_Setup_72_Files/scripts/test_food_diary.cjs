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
    throw new Error(`Unexpected module import: ${name}`);
  });
  return holder.exports;
}

const calendar = load('src/utils/calendar.ts', { '../data/home': { referenceWeek: [] } });
const recipeData = load('src/data/recipes.ts');
const diary = load('src/utils/foodDiary.ts', { './calendar': calendar });
const math = load('src/utils/recipeMath.ts');
const customization = load('src/utils/recipeCustomization.ts', { '../data/recipes': recipeData, './recipeMath': math });
const discovery = load('src/utils/recipeDiscovery.ts', { '../data/recipes': recipeData, './foodDiary': diary, './calendar': calendar, './recipeCustomization': customization, './recipeMath': math });
const day = '2026-11-24';
const rice = diary.foodCatalog.find((food) => food.id === 'rice');
const cookedRice = diary.foodDiaryEntry(rice, 160, 'Dinner', day);
assert.equal(cookedRice.unit, 'g');
assert.equal(diary.entryNutrients(cookedRice).kcal, 208);
assert.equal(diary.entryNutrients(cookedRice).protein, 4.3);
assert.equal(diary.searchFoods('rice').length, 1);
const chickenRecipe = recipeData.recipes.find((recipe) => recipe.id === 'chicken-rice');
const recipeMacros = discovery.recipeMacros(chickenRecipe);
const loggedRecipe = diary.recipeDiaryEntry(chickenRecipe, recipeMacros, 2, day);
assert.deepEqual(diary.entryNutrients(loggedRecipe), diary.scaleNutrients(recipeMacros, 2), 'one click logs exactly selected portions');
const manual = diary.manualDiaryEntry('Homemade sandwich', { kcal: 420, protein: 28, carbs: 41, fat: 15 }, 'Lunch', day);
assert.equal(diary.dayEntries([cookedRice, loggedRecipe, manual], day).length, 3);
assert.deepEqual(diary.mealEntries([cookedRice, loggedRecipe, manual], 'Lunch'), [loggedRecipe, manual]);
const summary = diary.nutritionTotals([cookedRice, loggedRecipe, manual]);
assert.equal(summary.kcal, 208 + 2 * recipeMacros.kcal + 420);
assert.ok(summary.protein > 100 && summary.fat > 0);
assert.equal(diary.validateEntry(cookedRice, day), null);
assert.match(diary.validateEntry({ ...cookedRice, quantity: 0 }, day), /valid portion/);
assert.match(diary.validateEntry({ ...cookedRice, day: '2026-11-25' }, day), /real date/);
assert.match(diary.validateEntry({ ...cookedRice, unit: 'portion' }, day), /measurement/);
assert.match(diary.validateEntry({ ...cookedRice, perUnit: { ...cookedRice.perUnit, protein: Infinity } }, day), /positive/);

const fullSave = discovery.encodeNutritionSnapshot(discovery.defaultNutritionPreferences, ['chicken-rice'], [cookedRice, loggedRecipe, manual]);
assert.deepEqual(discovery.decodeNutritionSnapshot(fullSave).diaryEntries, [cookedRice, loggedRecipe, manual], 'diary records and meal assignments survive reload');
const oldSave = JSON.stringify({ version: 1, data: { preferences: discovery.defaultNutritionPreferences, savedIds: ['chicken-rice'] } });
assert.deepEqual(discovery.decodeNutritionSnapshot(oldSave).diaryEntries, [], 'old recipe feed saves load unchanged');
const corrupted = JSON.parse(fullSave);
corrupted.data.diaryEntries = [cookedRice, { ...cookedRice, id: 'other', quantity: -10 }, { ...cookedRice, id: 'other', day: '2026-02-31' }, cookedRice];
assert.deepEqual(discovery.decodeNutritionSnapshot(JSON.stringify(corrupted)).diaryEntries, [cookedRice], 'invalid and duplicate rows never become diary records');
console.log('Diary checks passed: recipe quick logging, foods by grams, manual entries, daily totals, editing constraints and backward-compatible saves.');
