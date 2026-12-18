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

const data = load('src/data/recipes.ts');
const math = load('src/utils/recipeMath.ts');
const customization = load('src/utils/recipeCustomization.ts', { '../data/recipes': data, './recipeMath': math });
const calendar = load('src/utils/calendar.ts', { '../data/home': { referenceWeek: [] } });
const diary = load('src/utils/foodDiary.ts', { './calendar': calendar });
const discovery = load('src/utils/recipeDiscovery.ts', { '../data/recipes': data, './recipeMath': math, './recipeCustomization': customization, './calendar': calendar, './foodDiary': diary });
const bowl = data.recipes.find((r) => r.id === 'chicken-rice');
const beef = data.recipes.find((r) => r.id === 'beef-noodles');
const initial = JSON.stringify(bowl);

const protein = customization.suggestRecipeChange(bowl, 'More protein');
assert.ok(protein.suggestion, 'protein increase produces a reviewable suggestion');
assert.ok(math.recipeMacros({ ...bowl, ingredients: protein.suggestion.ingredients }).protein > math.recipeMacros(bowl).protein);
assert.match(protein.suggestion.tradeOff, /calories/);
assert.equal(JSON.stringify(bowl), initial, 'suggestion cannot mutate the original recipe');
const lighter = customization.suggestRecipeChange(bowl, 'Lighter meal');
assert.ok(lighter.suggestion);
assert.ok(math.recipeMacros({ ...bowl, ingredients: lighter.suggestion.ingredients }).kcal < math.recipeMacros(bowl).kcal);
const dairy = customization.suggestRecipeChange(bowl, 'No dairy');
assert.ok(dairy.suggestion.ingredients.some((item) => item.name === 'Plain unsweetened soy yoghurt'));
const vegetarian = customization.suggestRecipeChange(beef, 'Vegetarian option');
assert.ok(vegetarian.suggestion.ingredients.some((item) => item.name === 'Firm tofu'));
assert.ok(!vegetarian.suggestion.ingredients.some((item) => /beef/i.test(item.name)));
assert.equal(customization.suggestRecipeChange(bowl, 'More protein without increasing calories').suggestion, null, 'cannot pretend to solve competing constraints');
assert.equal(customization.suggestRecipeChange(bowl, '50g protein for 600 kcal').suggestion, null, 'cannot claim numerical target optimisation');
assert.equal(customization.suggestRecipeChange(bowl, 'Make it more spicy').suggestion, null, 'unsupported intents are explicit');

const version = customization.newCustomRecipe(bowl, 'My bigger chicken bowl', protein.suggestion.ingredients, 'Cook rice\nCook chicken');
assert.equal(customization.validateCustomRecipe(version), null);
assert.ok(version.id.startsWith('custom-'));
assert.deepEqual(version.tags, [], 'changed ingredients do not inherit dietary safety labels');
assert.match(customization.validateCustomRecipe({ ...version, ingredients: [{ ...version.ingredients[0], grams: -5 }] }), /weight/);
assert.match(customization.validateCustomRecipe({ ...version, tags: ['Vegetarian'] }), /dietary/);

const saved = discovery.encodeNutritionSnapshot(discovery.defaultNutritionPreferences, [version.id], [], [version]);
const restored = discovery.decodeNutritionSnapshot(saved);
assert.deepEqual(restored.customRecipes, [version]);
assert.deepEqual(restored.savedIds, [version.id], 'custom saved versions restore alongside starter saves');
assert.deepEqual(discovery.filteredRecipes(discovery.defaultNutritionPreferences, { meal: 'All meals', savedOnly: true, query: '' }, restored.savedIds, restored.customRecipes), [version], 'the created recipe is discoverable under Saved');
const logged = diary.recipeDiaryEntry(restored.customRecipes[0], math.recipeMacros(version), 2, '2026-11-24');
assert.equal(diary.entryNutrients(logged).protein, 2 * math.recipeMacros(version).protein, 'custom recipe is loggable with its own macro estimate');
const corrupted = JSON.parse(saved);
corrupted.data.customRecipes = [{ ...version, ingredients: [{ ...version.ingredients[0], grams: -5 }] }, version];
assert.deepEqual(discovery.decodeNutritionSnapshot(JSON.stringify(corrupted)).customRecipes, [version], 'invalid entries are discarded');
assert.deepEqual(discovery.decodeNutritionSnapshot(JSON.stringify({ version: 1, data: { preferences: discovery.defaultNutritionPreferences, savedIds: ['chicken-rice'] } })).customRecipes, [], 'prior snapshots are compatible');
console.log('Recipe customisation checks passed: non-mutating proposals, meaningful before/after estimates, unsupported requests, saved personal versions and diary compatibility.');
