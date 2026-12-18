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
const { presetRange, validateProgressRange, completedInRange, availableExercises, exerciseTrend, previousEqualRange, consistencySummary, activityBuckets, availableWorkouts, workoutTrend, bodyWeightInRange, validateBodyWeightEntry } = load('src/utils/progressMetrics.ts', { './calendar': calendar });
const exercise = { id: 'bench', name: 'Bench press', sets: 2, reps: '8' };
const makeRecord = (sessionId, completedAt, weight, reps = '8') => ({
  sessionId, sessionTitle: 'Upper A', completedAt, exercises: [exercise],
  logs: { bench: [{ weight: String(weight), reps, done: true }, { weight: String(weight + 5), reps, done: false }] },
  notes: {}, gym: '', reflection: '', difficulty: 'About right',
});
const records = [
  makeRecord('old', '2026-10-14T12:00:00.000Z', 45),
  makeRecord('one', '2026-11-07T12:00:00.000Z', 50),
  makeRecord('two', '2026-11-14T12:00:00.000Z', 55),
  makeRecord('three', '2026-11-20T12:00:00.000Z', 60),
];
const today = { year: 2026, month: 10, day: 24 };
assert.deepEqual(presetRange('4w', today), { start: '2026-10-28', end: '2026-11-24' });
assert.equal(presetRange('12w', today).start, '2026-09-02');
assert.equal(presetRange('6m', today).start, '2026-05-24');
assert.equal(validateProgressRange('2026-11-01', '2026-11-24', '2026-11-24'), null);
assert.match(validateProgressRange('2026-02-31', '2026-11-24', '2026-11-24'), /YYYY/);
assert.match(validateProgressRange('2026-11-24', '2026-11-01', '2026-11-24'), /start/);
assert.match(validateProgressRange('2026-11-24', '2026-12-01', '2026-11-24'), /today/);
assert.match(validateProgressRange('2025-01-01', '2026-11-01', '2026-11-24'), /one year/);
const range = presetRange('4w', today);
assert.deepEqual(completedInRange(records, range).map((record) => record.sessionId), ['one', 'two', 'three']);
assert.deepEqual(availableExercises(records), [{ id: 'bench', name: 'Bench press' }]);
const trend = exerciseTrend(records, 'bench', range);
assert.equal(trend.metric, 'weight');
assert.deepEqual(trend.points.map((point) => point.value), [50, 55, 60], 'only completed weights should contribute');
assert.equal(exerciseTrend(records, 'bench', { start: '2026-11-21', end: '2026-11-24' }).points.length, 0);
assert.deepEqual(previousEqualRange(range), { start: '2026-09-30', end: '2026-10-27' });
const planned = [
  { dateKey: '2026-11-07', routineId: 'routine-a', session: { id: 'one' } },
  { dateKey: '2026-11-14', routineId: 'routine-a', session: { id: 'not-finished' } },
];
assert.deepEqual(consistencySummary(records, planned, range), {
  completedSessions: 3, activeDays: 3, previousSessions: 1, plannedSessions: 2, completedPlanned: 1,
});
const buckets = activityBuckets(records, range);
assert.equal(buckets.unit, 'week');
assert.equal(buckets.buckets.reduce((sum, item) => sum + item.count, 0), 3);
assert.equal(activityBuckets(records, presetRange('6m', today)).unit, 'month');
assert.equal(activityBuckets(records, presetRange('6m', today)).buckets.reduce((sum, item) => sum + item.count, 0), 4);
const bodyweight = { ...makeRecord('bw', '2026-11-20T12:00:00.000Z', 0, '15'), logs: { bench: [{ weight: '', reps: '15', done: true }] } };
assert.equal(exerciseTrend([bodyweight], 'bench', range).metric, 'reps');
assert.equal(exerciseTrend([bodyweight], 'bench', range).points[0].value, 15);

const routineOccurrences = [
  { dateKey: '2026-11-07', routineId: 'routine-upper', session: { id: 'one' } },
  { dateKey: '2026-11-14', routineId: 'routine-upper', session: { id: 'two' } },
  { dateKey: '2026-11-20', routineId: 'routine-other', session: { id: 'three' } },
];
const routines = [{ id: 'routine-upper', title: 'Upper A' }, { id: 'routine-other', title: 'Upper A (different)' }];
assert.deepEqual(availableWorkouts(records, routineOccurrences, routines), [
  { id: 'routine:routine-other', title: 'Upper A (different)' },
  { id: 'routine:routine-upper', title: 'Upper A' },
  { id: 'title:upper a', title: 'Upper A' },
], 'saved routines group by routine identity, even when titles are similar');
const upperHistory = workoutTrend(records, routineOccurrences, 'routine:routine-upper', range);
assert.deepEqual(upperHistory.map((point) => point.volume), [400, 440], 'only completed weighted sets contribute to workout volume');
assert.deepEqual(upperHistory.map((point) => point.completedSets), [1, 1]);
assert.deepEqual(workoutTrend(records, routineOccurrences, 'routine:routine-other', range).map((point) => point.sessionId), ['three']);
const mixedRecord = { ...makeRecord('mixed', '2026-11-23T12:00:00.000Z', 45), exercises: [exercise, { id: 'pushup', name: 'Push-up', sets: 2, reps: '10' }], logs: { bench: [{ weight: '45', reps: '10', done: true }, { weight: '100', reps: '6', done: false }], pushup: [{ weight: '', reps: '15', done: true }] } };
assert.deepEqual(workoutTrend([mixedRecord], [], 'title:upper a', range).map(({ volume, completedSets }) => ({ volume, completedSets })), [{ volume: 450, completedSets: 2 }], 'bodyweight and uncompleted lifts are omitted from volume');
assert.equal(availableWorkouts([{ ...mixedRecord, logs: {} }], [], []).length, 0, 'empty logged sessions are excluded');

const weights = [{ day: '2026-10-20', kg: 74 }, { day: '2026-11-22', kg: 72.6 }, { day: '2026-11-17', kg: 72.9 }];
assert.deepEqual(bodyWeightInRange(weights, range), [{ day: '2026-11-17', kg: 72.9 }, { day: '2026-11-22', kg: 72.6 }]);
assert.equal(validateBodyWeightEntry('2026-11-22', 72.5, '2026-11-24'), null);
assert.match(validateBodyWeightEntry('2026-11-25', 72.5, '2026-11-24'), /future/);
assert.match(validateBodyWeightEntry('2026-02-31', 72.5, '2026-11-24'), /real date/);
assert.match(validateBodyWeightEntry('2026-11-22', 0, '2026-11-24'), /between 10 and 500/);

console.log('Progress checks passed: real logged exercise/workout graphs, weighted volume, routine identity, body-weight validation, date filters and consistency.');
