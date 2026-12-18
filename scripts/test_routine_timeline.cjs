const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const source = fs.readFileSync(path.join(__dirname, '../src/utils/routineTimeline.ts'), 'utf8');
const javascript = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const holder = { exports: {} };
new Function('module', 'exports', 'require', javascript)(holder, holder.exports, () => { throw new Error('Unexpected runtime import'); });
const { buildRoutineTimeline } = holder.exports;

const occurrence = (dateKey, id, routineId = 'routine-upper') => ({
  dateKey, routineId, seriesId: 'series-upper', session: {
    id, title: 'Upper A', focus: 'Upper body', type: 'Strength', durationMinutes: 50,
    status: 'scheduled', exercises: [{ id: 'row', name: 'Row', sets: 3, reps: '8' }],
  },
});
const scheduled = [
  occurrence('2026-12-04', 'planned-one'),
  occurrence('2026-12-02', 'planned-missed'),
  occurrence('2026-12-11', 'planned-two'),
  occurrence('2026-12-18', 'planned-three'),
  occurrence('2026-12-25', 'planned-four'),
  occurrence('2026-12-04', 'unrelated', 'routine-lower'),
];
const record = {
  sessionId: 'planned-one', sessionTitle: 'Upper A', completedAt: '2026-12-04T18:00:00.000Z',
  exercises: [], logs: { row: [{ weight: '50', reps: '8', done: true }, { weight: '55', reps: '8', done: true }, { weight: '55', reps: '8', done: false }] },
  notes: {}, gym: 'Southside Gym', reflection: '', difficulty: 'About right',
};
const draft = { sessionId: 'planned-two', phase: 'active' };
const a = buildRoutineTimeline('routine-upper', scheduled, [record], '2026-12-10', draft);
assert.equal(a.completedCount, 1);
assert.deepEqual(a.past.map((entry) => entry.dateKey), ['2026-12-04', '2026-12-02'], 'past dates should display newest first');
assert.deepEqual(a.past.map((entry) => entry.status), ['completed', 'not-logged']);
assert.equal(a.past[0].description, '2 sets logged · Southside Gym', 'actual completed sets and optional gym are shown');
assert.deepEqual(a.upcoming.map((entry) => entry.dateKey), ['2026-12-11', '2026-12-18', '2026-12-25']);
assert.deepEqual(a.upcoming.map((entry) => entry.status), ['in-progress', 'scheduled', 'scheduled']);
assert.match(a.upcoming[0].description, /Resume available/);
assert.match(a.upcoming[1].description, /1 exercise ·/);
assert.equal(scheduled.length, 6, 'timeline must not alter saved schedule');
assert.equal(buildRoutineTimeline('routine-missing', scheduled, [record], '2026-12-10').past.length, 0);
const b = buildRoutineTimeline('routine-upper', scheduled, [], '2026-12-10');
assert.equal(b.completedCount, 0, 'scheduled sessions must never be counted as completed');
assert.equal(b.past[0].status, 'not-logged', 'past sessions without records must not be fabricated as completed');

console.log('Routine timeline checks passed: actual completion, past/future order, drafts, missing logs, and isolation by routine.');
