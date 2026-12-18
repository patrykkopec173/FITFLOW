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
    throw new Error(`Unexpected runtime dependency: ${name}`);
  });
  return moduleHolder.exports;
}
const calendar = load('src/utils/calendar.ts', { '../data/home': { referenceWeek: [] } });
const { emptyTrainingSnapshot, encodeTrainingSnapshot, decodeTrainingSnapshot } = load('src/utils/trainingStorage.ts', { './calendar': calendar });

const movement = { id: 'custom-landmine', name: 'Landmine row', sets: 3, reps: '10', muscles: ['Back'], equipment: 'Other', movement: 'Horizontal pull', liftType: 'Compound' };
const history = {
  sessionId: 'upper-a', sessionTitle: 'Upper A', completedAt: '2026-11-24T10:45:00.000Z',
  exercises: [movement], logs: { 'custom-landmine': [{ weight: '45', reps: '10', done: true }] },
  notes: { 'custom-landmine': 'Keep elbows tucked' }, gym: 'Local gym',
  reflection: 'Prioritise back next session', difficulty: 'Moderate',
};
const draft = {
  sessionId: 'lower-a', phase: 'active', currentId: 'squat',
  logs: { squat: [{ weight: '60', reps: '8', done: false }] },
  elapsed: 120, restSeconds: 45, restMode: 'Manual', restRunning: true,
  notes: { squat: 'Focus on depth' }, gym: 'Local gym', reflection: '',
  difficulty: null, savedAt: 1795517100000,
};

const original = {
  exerciseOverrides: { 'upper-a': [movement] }, statusOverrides: { 'upper-a': 'completed' },
  customExercises: [movement], records: [history], draft,
  routines: [{ id: 'routine-upper', title: 'Upper A', focus: 'Back', durationMinutes: 50, exercises: [movement] }],
  plannedWorkouts: [{ dateKey: '2026-12-04', routineId: 'routine-upper', seriesId: 'series-upper', session: {
    id: 'planned-upper', title: 'Upper A', type: 'Strength', focus: 'Back', durationMinutes: 50,
    status: 'scheduled', exercises: [movement],
  } }],
  reviewDecisions: { 'upper-a': 'deferred', 'lower-a': 'accepted' },
  progressGoals: { 'custom-landmine': 65 },
  bodyWeightEntries: [{ day: '2026-11-20', kg: 73.6 }, { day: '2026-11-24', kg: 73.2 }],
};
const result = decodeTrainingSnapshot(encodeTrainingSnapshot(original));
assert.deepEqual(result, original, 'full training snapshot should survive JSON round-trip');
assert.deepEqual(decodeTrainingSnapshot(null), emptyTrainingSnapshot(), 'new guest should start empty');
assert.throws(() => decodeTrainingSnapshot('{'), SyntaxError, 'corrupt JSON should never be silently discarded');
assert.throws(() => decodeTrainingSnapshot('{"version":2,"data":{}}'), /Unsupported/, 'future schema should not be overwritten');

const dirty = JSON.stringify({ version: 1, data: {
  exerciseOverrides: { 'upper-a': [movement, { id: '', name: '', sets: 0 }] },
  statusOverrides: { 'upper-a': 'completed', 'lower-a': 'not-a-real-status' },
  customExercises: [movement, { ...movement, id: 'bench' }],
  records: [history, { completedAt: 'invalid' }], draft: { ...draft, restSeconds: -1 },
} });
const cleaned = decodeTrainingSnapshot(dirty);
assert.equal(cleaned.exerciseOverrides['upper-a'].length, 1);
assert.deepEqual(cleaned.statusOverrides, { 'upper-a': 'completed' });
assert.equal(cleaned.customExercises.length, 1);
assert.equal(cleaned.records.length, 1);
assert.equal(cleaned.draft.restSeconds, 90);
assert.equal(cleaned.records[0].notes['custom-landmine'], 'Keep elbows tucked');
assert.deepEqual(cleaned.routines, [], 'old v1 saves without routines remain readable');
assert.deepEqual(cleaned.plannedWorkouts, [], 'old v1 saves without planned workouts remain readable');
assert.deepEqual(cleaned.reviewDecisions, {}, 'old saves without review decisions remain readable');
assert.deepEqual(cleaned.progressGoals, {}, 'old saves without strength goals remain readable');
assert.deepEqual(cleaned.bodyWeightEntries, [], 'old saves without body-weight readings remain readable');
const oldPlanned = JSON.parse(encodeTrainingSnapshot(original));
delete oldPlanned.data.plannedWorkouts[0].seriesId;
assert.equal(decodeTrainingSnapshot(JSON.stringify(oldPlanned)).plannedWorkouts[0].seriesId, undefined, 'older one-off plans without series metadata remain readable');

const invalidDecision = JSON.parse(encodeTrainingSnapshot(original));
invalidDecision.data.reviewDecisions = { 'upper-a': 'accepted', 'lower-a': 'guess', 'session-3': 'deferred' };
assert.deepEqual(decodeTrainingSnapshot(JSON.stringify(invalidDecision)).reviewDecisions, { 'upper-a': 'accepted', 'session-3': 'deferred' });
const invalidGoals = JSON.parse(encodeTrainingSnapshot(original));
invalidGoals.data.progressGoals = { bench: 100, row: -5, curl: '70', squat: 5000 };
assert.deepEqual(decodeTrainingSnapshot(JSON.stringify(invalidGoals)).progressGoals, { bench: 100 }, 'invalid or unreasonable goals are rejected');
const invalidBodyWeight = JSON.parse(encodeTrainingSnapshot(original));
invalidBodyWeight.data.bodyWeightEntries = [{ day: '2026-11-24', kg: 72.3 }, { day: '2026-02-31', kg: 72 }, { day: '2026-11-22', kg: 0 }, { day: '2026-11-24', kg: 72.1 }, { day: '2026-11-23', kg: '72' }];
assert.deepEqual(decodeTrainingSnapshot(JSON.stringify(invalidBodyWeight)).bodyWeightEntries, [{ day: '2026-11-24', kg: 72.1 }], 'invalid dates, invalid weights and duplicate days are handled');

const invalidDate = JSON.parse(encodeTrainingSnapshot(original));
invalidDate.data.plannedWorkouts[0].dateKey = '2026-02-31';
assert.equal(decodeTrainingSnapshot(JSON.stringify(invalidDate)).plannedWorkouts.length, 0, 'invalid dates are not scheduled');

console.log('Training persistence checks passed: full round-trip, guest empty state, corrupt/versioned data safety and input validation.');
