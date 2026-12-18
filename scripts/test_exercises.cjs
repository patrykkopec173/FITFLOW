/** Simple dependency-free checks for curated sample substitutions. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const source = fs.readFileSync(path.join(__dirname, '../src/data/exercises.ts'), 'utf8');
const js = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const record = { exports: {} };
new Function('exports', 'require', 'module', js)(record.exports, () => { throw new Error('Unexpected runtime dependency'); }, record);
const { exerciseCatalog, sampleSubstitution, filterExercises, substitutionOptions } = record.exports;

const bench = sampleSubstitution({ id: 'bench', name: 'Bench press', sets: 3, reps: '8' });
assert.equal(bench.alternative.id, 'dumbbell-bench');
assert.equal(bench.alternative.sets, 3);
assert.ok(bench.why.includes('pushing'));
assert.ok(bench.tradeoff.length > 20);

const squat = sampleSubstitution({ id: 'squat', name: 'Goblet squat', sets: 4, reps: '10' });
assert.equal(squat.alternative.id, 'hack-squat');
assert.equal(squat.alternative.sets, 4);

for (const item of exerciseCatalog) {
  const recommendation = sampleSubstitution(item);
  assert.notEqual(recommendation.alternative.id, item.id, `${item.name} must not substitute itself`);
  assert.ok(recommendation.why && recommendation.tradeoff, 'Recommendations must explain why and what changes');
}

assert.ok(exerciseCatalog.length >= 40, 'The demo finder should cover a useful range of movements');
for (const muscle of ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Core']) {
  assert.ok(exerciseCatalog.filter((entry) => entry.muscles.includes(muscle)).length >= 8, `${muscle} needs at least eight distinct catalog exercises`);
}
const filtered = filterExercises(exerciseCatalog, { query: '', muscles: ['Chest'], liftType: 'Compound', equipment: ['Dumbbell'] });
assert.ok(filtered.length > 0);
assert.ok(filtered.every((exercise) => exercise.muscles.includes('Chest') && exercise.liftType === 'Compound' && exercise.equipment === 'Dumbbell'));
assert.ok(filterExercises(exerciseCatalog, { query: 'pulldown', muscles: [], liftType: '', equipment: [] }).some((exercise) => exercise.id === 'lat'));
assert.ok(substitutionOptions(exerciseCatalog.find((exercise) => exercise.id === 'bench')).length >= 3, 'Bench should have several alternatives');
assert.ok(substitutionOptions(exerciseCatalog.find((exercise) => exercise.id === 'bench'), ['dumbbell-bench']).every((option) => option.alternative.id !== 'dumbbell-bench'));
assert.ok(substitutionOptions({ id: 'press', name: 'Leg press', sets: 3, reps: '10' }).length >= 2, 'Fixture aliases should still have alternatives');

console.log('Exercise checks passed: filtering, multiple alternatives, unique replacements and explanations.');
