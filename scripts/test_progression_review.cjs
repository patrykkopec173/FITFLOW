const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function load(relativePath, dependencies = {}) {
  const source = fs.readFileSync(path.join(__dirname, '..', relativePath), 'utf8');
  const javascript = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const moduleHolder = { exports: {} };
  new Function('module', 'exports', 'require', javascript)(moduleHolder, moduleHolder.exports, (name) => {
    if (name in dependencies) return dependencies[name];
    throw new Error(`Unexpected dependency: ${name}`);
  });
  return moduleHolder.exports;
}

const { buildProgressionReview } = load('src/utils/progressionReview.ts');
const { applyApprovedRepChange } = load('src/utils/planModel.ts', { './calendar': { parseDateKey: () => ({ year: 2026, month: 10, day: 24 }) } });

const exercise = { id: 'row', name: 'Seated Row', sets: 3, reps: '10', muscles: ['Back'] };
const routine = { id: 'routine-row', title: 'Back A', focus: 'Back', durationMinutes: 45, exercises: [exercise] };
const sets = (reps = '10', count = 3) => Array.from({ length: count }, () => ({ reps, weight: '40', done: true }));
const record = (sessionId, date, overrides = {}) => ({
  sessionId, sessionTitle: 'Back A', completedAt: date, exercises: [exercise],
  logs: { row: sets() }, notes: {}, gym: '', reflection: '', difficulty: 'Easy', ...overrides,
});
const oldRecord = record('session-old', '2026-11-10T10:00:00.000Z');
const latest = record('session-new', '2026-11-24T10:00:00.000Z');

assert.equal(buildProgressionReview(latest, [latest], routine).proposal, null, 'one workout is insufficient evidence');
const review = buildProgressionReview(latest, [latest, oldRecord], routine);
assert.deepEqual([review.proposal?.currentReps, review.proposal?.proposedReps], [10, 11]);
assert.match(review.proposal.evidence, /two separate sessions/);
assert.equal(review.observations[0].previous, '3 sets in previous recorded session');
assert.equal(buildProgressionReview(latest, [latest, oldRecord]).proposal, null, 'sample sessions have no editable routine');
assert.equal(buildProgressionReview({ ...latest, difficulty: 'Hard' }, [oldRecord], routine).proposal, null, 'hard check-in suppresses increase');
assert.equal(buildProgressionReview({ ...latest, reflection: 'Sharp pain in shoulder' }, [oldRecord], routine).proposal, null, 'injury or pain language suppresses increase');
assert.equal(buildProgressionReview({ ...latest, logs: { row: sets('10', 2) } }, [oldRecord], routine).proposal, null, 'incomplete work does not trigger a target increase');

const planned = [{ dateKey: '2026-12-01', routineId: routine.id, session: { id: 'planned-row', title: routine.title, type: 'Strength', focus: routine.focus, durationMinutes: 45, status: 'scheduled', exercises: [exercise] } }];
const change = applyApprovedRepChange([routine], { routineId: routine.id, exerciseId: exercise.id, expectedReps: 10, requestedReps: 11 });
assert.equal(change.routines[0].exercises[0].reps, '11', 'approved change updates source routine');
assert.equal(routine.exercises[0].reps, '10', 'old routine remains immutable');
assert.equal(planned[0].session.exercises[0].reps, '10', 'existing calendar occurrence remains unchanged');
assert.match(applyApprovedRepChange([routine], { routineId: routine.id, exerciseId: exercise.id, expectedReps: 9, requestedReps: 11 }).error, /changed since/);
assert.match(applyApprovedRepChange([routine], { routineId: routine.id, exerciseId: exercise.id, expectedReps: 10, requestedReps: 0 }).error, /whole-number/);
assert.match(applyApprovedRepChange([routine], { routineId: routine.id, exerciseId: exercise.id, expectedReps: 10, requestedReps: 10 }).error, /same as/);

console.log('Progression checks passed: evidence threshold, cautious limits, editable approval and frozen scheduled occurrences.');
