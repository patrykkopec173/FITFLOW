const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function loadTypeScript(relativePath, dependencies = {}) {
  const source = fs.readFileSync(path.join(__dirname, '..', relativePath), 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const module = { exports: {} };
  new Function('exports', 'require', 'module', js)(module.exports, (name) => {
    if (name in dependencies) return dependencies[name];
    throw new Error(`Unexpected module: ${name}`);
  }, module);
  return module.exports;
}

const exercises = loadTypeScript('src/data/exercises.ts');
const { previewWorkoutFromDescription } = loadTypeScript('src/utils/workoutRequest.ts', { '../data/exercises': exercises });

const basic = previewWorkoutFromDescription('I want a 45 minute chest and back workout with dumbbells');
assert.ok('exercises' in basic);
assert.equal(basic.exercises.length, 4);
assert.ok(basic.exercises.every((item) => item.equipment === 'Dumbbell'));
assert.ok(basic.exercises.some((item) => item.muscles.includes('Chest')));
assert.ok(basic.exercises.some((item) => item.muscles.includes('Back')));

const fullBody = previewWorkoutFromDescription('30 min full body with only bodyweight exercises');
assert.ok('exercises' in fullBody);
assert.equal(fullBody.exercises.length, 3);
assert.ok(fullBody.exercises.every((item) => item.equipment === 'Bodyweight'));

assert.ok('error' in previewWorkoutFromDescription('I want a session but have knee pain and must avoid squats'));
assert.ok('error' in previewWorkoutFromDescription('Just surprise me with something'));
assert.ok('error' in previewWorkoutFromDescription('Back and calves with cables, machines, barbell and dumbbells but an injury limits me'));

console.log('Workout request checks passed: constraint recognition, cautious errors and reviewed local proposals.');
