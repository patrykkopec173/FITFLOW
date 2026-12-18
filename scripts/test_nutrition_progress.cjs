const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function load(relativePath, dependencies = {}) {
  const source = fs.readFileSync(path.join(__dirname, '..', relativePath), 'utf8');
  const javascript = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const holder = { exports: {} };
  new Function('module', 'exports', 'require', javascript)(holder, holder.exports, (name) => {
    if (name in dependencies) return dependencies[name];
    throw new Error(`Unexpected module import: ${name}`);
  });
  return holder.exports;
}

const calendar = load('src/utils/calendar.ts', { '../data/home': { referenceWeek: [] } });
const diary = load('src/utils/foodDiary.ts', { './calendar': calendar });
const progress = load('src/utils/nutritionProgress.ts', { './foodDiary': diary });
const rice = diary.foodCatalog.find((food) => food.id === 'rice');
const chicken = diary.foodCatalog.find((food) => food.id === 'chicken');
const meals = [
  diary.foodDiaryEntry(rice, 100, 'Dinner', '2026-11-21'),
  diary.foodDiaryEntry(chicken, 200, 'Dinner', '2026-11-21'),
  diary.manualDiaryEntry('Breakfast', { kcal: 390, protein: 27, carbs: 40, fat: 14 }, 'Breakfast', '2026-11-24'),
  diary.manualDiaryEntry('Earlier meal', { kcal: 777, protein: 10, carbs: 33, fat: 12 }, 'Lunch', '2026-10-15'),
];
const range = { start: '2026-11-21', end: '2026-11-24' };
const days = progress.loggedNutritionDays(meals, range);
assert.deepEqual(days.map((d) => d.day), ['2026-11-21', '2026-11-24'], 'in-range dates are sorted, never padded with zero days');
assert.equal(days[0].entryCount, 2, 'entries in one day aggregate');
assert.equal(days[0].kcal, 460);
assert.equal(days[0].protein, 64.7);
assert.equal(days[1].kcal, 390);
assert.equal(progress.nutritionLoggedDayAverage(days, 'kcal'), 425, 'average uses two logged dates rather than four calendar days');
assert.equal(progress.nutritionLoggedDayAverage(days, 'protein'), 45.9);
assert.deepEqual(progress.nutritionChartPoints(days, 'kcal'), [
  { id: '2026-11-21', day: '2026-11-21', value: 460 },
  { id: '2026-11-24', day: '2026-11-24', value: 390 },
]);
assert.deepEqual(progress.loggedNutritionDays(meals, { start: '2026-11-22', end: '2026-11-23' }), []);
assert.equal(progress.nutritionLoggedDayAverage([], 'kcal'), null, 'empty range is unknown, not a zero-calorie day');
const edited = meals.map((meal) => meal.id === meals[0].id ? { ...meal, quantity: 300 } : meal);
assert.equal(progress.loggedNutritionDays(edited, range)[0].kcal, 720, 'editing grams updates derived progress');
assert.equal(progress.loggedNutritionDays(meals.filter((meal) => meal.id !== meals[1].id), range)[0].kcal, 130, 'deleting food removes it from progress');
assert.deepEqual(progress.loggedNutritionDays(meals, { start: '2026-11-24', end: '2026-11-24' }).map((d) => d.day), ['2026-11-24'], 'range boundaries are inclusive');

console.log('Nutrition progress checks passed: saved-entry totals, date selection, honest sparse days, macro averages, graphs, edits and removals.');
