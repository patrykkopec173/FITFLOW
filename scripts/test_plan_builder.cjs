const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function load(relativePath, dependencies = {}) {
  const source = fs.readFileSync(path.join(__dirname, '..', relativePath), 'utf8');
  const javascript = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const module = { exports: {} };
  new Function('module', 'exports', 'require', javascript)(module, module.exports, (name) => {
    if (name in dependencies) return dependencies[name];
    throw new Error(`Unexpected dependency ${name}`);
  });
  return module.exports;
}

const calendar = load('src/utils/calendar.ts', { '../data/home': { referenceWeek: [] } });
const { savePlanModel, removeScheduledOccurrences } = load('src/utils/planModel.ts', { './calendar': calendar });
const squat = { id: 'squat', name: 'Goblet squat', sets: 3, reps: '10' };
const row = { id: 'row', name: 'Row', sets: 3, reps: '10' };
const input = { title: 'Lower A', focus: 'Legs', durationMinutes: 45, exercises: [squat] };
let index = 0;
const id = (prefix) => `${prefix}-test${++index}`;

const a = savePlanModel([], [], input, {}, id);
assert.ok(!('error' in a));
assert.equal(a.routines.length, 1);
assert.equal(a.plannedWorkouts.length, 0, 'workout-first should allow saving without a date');
assert.equal(a.routines[0].id, 'routine-test1');

const b = savePlanModel(a.routines, a.plannedWorkouts, input, { routineId: a.routineId, scheduleDate: '2026-12-04' }, id);
assert.ok(!('error' in b));
assert.equal(b.plannedWorkouts.length, 1);
assert.equal(b.plannedWorkouts[0].session.id, 'planned-test2');
assert.equal(b.plannedWorkouts[0].session.exercises[0].name, 'Goblet squat');

const revised = { ...input, exercises: [row], title: 'Lower A Revised' };
const c = savePlanModel(b.routines, b.plannedWorkouts, revised, { routineId: a.routineId }, id);
assert.ok(!('error' in c));
assert.equal(c.routines[0].exercises[0].name, 'Row');
assert.equal(c.plannedWorkouts[0].session.exercises[0].name, 'Goblet squat', 'scheduled workout must be a frozen snapshot');
assert.equal(b.routines[0].title, 'Lower A', 'saving an edit must not mutate the old object');

assert.ok('error' in savePlanModel(c.routines, c.plannedWorkouts, input, { scheduleDate: '2026-12-04' }, id), 'duplicate date should be rejected');
assert.ok('error' in savePlanModel(c.routines, c.plannedWorkouts, { ...input, title: 'Lower A Revised' }, {}, id), 'duplicate name should be rejected');
assert.ok('error' in savePlanModel([], [], { ...input, exercises: [] }, {}, id), 'empty routine should be rejected');
assert.ok('error' in savePlanModel([], [], { ...input, exercises: [squat, squat] }, {}, id), 'duplicate exercise should be rejected');
assert.ok('error' in savePlanModel([], [], input, { scheduleDate: '2026-02-31' }, id), 'invalid date should be rejected');

const repeated = savePlanModel([], [], { ...input, title: 'Weekly Lower A' }, { scheduleDate: '2026-12-04', repeatWeeks: 4 }, id);
assert.ok(!('error' in repeated));
assert.deepEqual(repeated.plannedWorkouts.map((item) => item.dateKey), ['2026-12-04', '2026-12-11', '2026-12-18', '2026-12-25']);
assert.equal(new Set(repeated.plannedWorkouts.map((item) => item.session.id)).size, 4, 'each week must keep its own session log and notes');
assert.equal(new Set(repeated.plannedWorkouts.map((item) => item.seriesId)).size, 1, 'repeat dates should be linked as a series');
assert.ok(repeated.plannedWorkouts[0].seriesId?.startsWith('series-'));
const collision = savePlanModel([], [repeated.plannedWorkouts[2]], { ...input, title: 'Clashing Upper A' }, { scheduleDate: '2026-12-04', repeatWeeks: 4 }, id);
assert.ok('error' in collision && collision.error.includes('2026-12-18'), 'a colliding repeat must reject the complete plan');
assert.equal(repeated.plannedWorkouts.length, 4, 'failed save must not mutate existing dates');

const removedOnce = removeScheduledOccurrences(repeated.plannedWorkouts, { dateKey: '2026-12-11', scope: 'single' });
assert.ok(!('error' in removedOnce));
assert.deepEqual(removedOnce.plannedWorkouts.map((item) => item.dateKey), ['2026-12-04', '2026-12-18', '2026-12-25']);
assert.equal(removedOnce.removedCount, 1);
const removedFuture = removeScheduledOccurrences(repeated.plannedWorkouts, { dateKey: '2026-12-11', scope: 'remaining' });
assert.ok(!('error' in removedFuture));
assert.deepEqual(removedFuture.plannedWorkouts.map((item) => item.dateKey), ['2026-12-04']);
assert.equal(removedFuture.removedCount, 3);
const protectedId = repeated.plannedWorkouts[2].session.id;
const removedAroundHistory = removeScheduledOccurrences(repeated.plannedWorkouts, { dateKey: '2026-12-11', scope: 'remaining', protectedSessionIds: [protectedId] });
assert.ok(!('error' in removedAroundHistory));
assert.deepEqual(removedAroundHistory.plannedWorkouts.map((item) => item.dateKey), ['2026-12-04', '2026-12-18']);
assert.equal(removedAroundHistory.removedCount, 2, 'completed history remains while other scheduled dates can be removed');
assert.ok('error' in removeScheduledOccurrences(repeated.plannedWorkouts, { dateKey: '2026-12-18', scope: 'single', protectedSessionIds: [protectedId] }));
assert.ok('error' in removeScheduledOccurrences(repeated.plannedWorkouts, { dateKey: '2026-12-05', scope: 'single' }));
assert.ok('error' in removeScheduledOccurrences(b.plannedWorkouts, { dateKey: '2026-12-04', scope: 'remaining' }));

const overYearEnd = savePlanModel([], [], { ...input, title: 'Year End' }, { scheduleDate: '2026-12-18', repeatWeeks: 4 }, id);
assert.ok(!('error' in overYearEnd));
assert.deepEqual(overYearEnd.plannedWorkouts.map((item) => item.dateKey), ['2026-12-18', '2026-12-25', '2027-01-01', '2027-01-08']);

console.log('Plan builder checks passed: frozen routines, weekly series, collision safety, single/future removal with history protection and year rollover.');
