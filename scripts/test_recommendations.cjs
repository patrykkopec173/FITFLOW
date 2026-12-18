const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function load(relativePath, dependencies = {}) {
  const source = fs.readFileSync(path.join(__dirname, '..', relativePath), 'utf8');
  const javascript = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const module = { exports: {} };
  new Function('exports', 'require', 'module', javascript)(module.exports, (name) => {
    if (name in dependencies) return dependencies[name];
    throw new Error(`Unexpected dependency: ${name}`);
  }, module);
  return module.exports;
}

const catalog = load('src/data/exercises.ts');
const workout = load('src/utils/workoutRequest.ts', { '../data/exercises': catalog });
const dependencies = { '../data/exercises': catalog, './workoutRequest': workout };
const bench = catalog.exerciseCatalog.find((item) => item.id === 'bench');

async function main() {
  delete process.env.EXPO_PUBLIC_FITFLOW_AI_ENDPOINT;
  const local = load('src/utils/exerciseRecommendations.ts', dependencies);
  const dumbbells = await local.suggestAlternativeExercises(bench, 'dumbbells only', []);
  assert.equal(dumbbells.source, 'local-preview');
  assert.ok(dumbbells.exercises.every((item) => item.equipment === 'Dumbbell'));
  const bodyweight = await local.suggestAlternativeExercises(bench, 'no equipment', []);
  assert.ok(bodyweight.exercises.every((item) => item.equipment === 'Bodyweight'));
  const noBarbells = await local.suggestAlternativeExercises(bench, 'without barbells', []);
  assert.ok(noBarbells.exercises.every((item) => item.equipment !== 'Barbell'));
  assert.ok('error' in await local.suggestAlternativeExercises(bench, 'knee injury', []));

  process.env.EXPO_PUBLIC_FITFLOW_AI_ENDPOINT = 'https://example.invalid/fitflow';
  const connected = load('src/utils/exerciseRecommendations.ts', dependencies);
  const originalFetch = global.fetch;
  global.fetch = async (_url, options) => {
    const data = JSON.parse(options.body);
    assert.equal(data.intent, 'alternatives');
    return { ok: true, json: async () => ({ exerciseIds: ['dumbbell-bench', 'not-a-real-movement', 'dumbbell-bench', 'cable-fly'] }) };
  };
  try {
    const result = await connected.suggestAlternativeExercises(bench, 'free weights or cables', ['cable-fly']);
    assert.equal(result.source, 'cloudflare-ai');
    assert.deepEqual(result.exercises.map((item) => item.id), ['dumbbell-bench']);
  } finally {
    global.fetch = originalFetch;
    delete process.env.EXPO_PUBLIC_FITFLOW_AI_ENDPOINT;
  }
  console.log('Recommendation checks passed: equipment constraints, safety guard, source labels, known-ID validation and exclusions.');
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
