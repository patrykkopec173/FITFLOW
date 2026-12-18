/** Dependency-free checks for deterministic calendar arithmetic and fixture lookup. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const source = fs.readFileSync(path.join(__dirname, '../src/utils/calendar.ts'), 'utf8');
const js = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const moduleRecord = { exports: {} };
const referenceWeek = [
  { date: 23, session: { status: 'completed' } },
  { date: 24, session: { status: 'scheduled' } },
  { date: 26, session: { status: 'scheduled' } },
];
const localRequire = (specifier) => {
  if (specifier === '../data/home') return { referenceWeek };
  throw new Error(`Unexpected import: ${specifier}`);
};
new Function('exports', 'require', 'module', js)(moduleRecord.exports, localRequire, moduleRecord);
const calendar = moduleRecord.exports;

const november = calendar.calendarCells(2026, 10);
assert.equal(november.length, 42, 'November 2026 spans six Monday-first rows');
assert.equal(november[6], 1, 'November 1, 2026 is Sunday');
assert.equal(november[35], 30, 'November 30, 2026 is Monday');
assert.equal(november.filter((date) => date !== null).length, 30);
assert.equal(calendar.daysInMonth(2028, 1), 29, 'Leap year February has 29 days');
assert.equal(calendar.daysInMonth(2027, 1), 28, 'Common year February has 28 days');
assert.deepEqual(calendar.moveMonth({ year: 2027, month: 0, day: 31 }, 1), { year: 2027, month: 1, day: 28 });
assert.deepEqual(calendar.moveMonth({ year: 2026, month: 0, day: 31 }, -1), { year: 2025, month: 11, day: 31 });
assert.equal(calendar.sessionForDate({ year: 2026, month: 10, day: 23 })?.status, 'completed');
assert.equal(calendar.sessionForDate({ year: 2026, month: 10, day: 24 })?.status, 'scheduled');
assert.equal(calendar.sessionForDate({ year: 2026, month: 10, day: 26 })?.status, 'scheduled');
assert.equal(calendar.sessionForDate({ year: 2026, month: 10, day: 25 }), undefined);
assert.equal(calendar.sessionForDate({ year: 2027, month: 10, day: 24 }), undefined);

const week = calendar.weekDates({ year: 2026, month: 10, day: 24 });
assert.deepEqual(week[0], { year: 2026, month: 10, day: 23 }, 'Week begins on Monday');
assert.deepEqual(week[6], { year: 2026, month: 10, day: 29 }, 'Week ends on Sunday');
assert.deepEqual(calendar.addDays(week[0], 7), { year: 2026, month: 10, day: 30 }, 'One swipe advances one week');
assert.deepEqual(calendar.addDays(week[0], -7), { year: 2026, month: 10, day: 16 }, 'Reverse swipe returns one week');
assert.deepEqual(calendar.weekDates({ year: 2026, month: 11, day: 1 })[0], { year: 2026, month: 10, day: 30 }, 'Week crosses month boundary');
assert.equal(calendar.dateKey({ year: 2026, month: 10, day: 4 }), '2026-11-04');

console.log('Calendar checks passed: layout, week navigation, leap years, month changes and demo session markers.');
