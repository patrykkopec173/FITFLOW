const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const source = fs.readFileSync(path.join(__dirname, '../src/utils/profile.ts'), 'utf8');
const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const holder = { exports: {} };
new Function('module', 'exports', output)(holder, holder.exports);
const { defaultProfile, encodeProfile, decodeProfile, isValidProfile, hasProfileContext, goalChoices, equipmentChoices, activityChoices } = holder.exports;

assert.deepEqual(decodeProfile(null), defaultProfile);
assert.ok(isValidProfile(defaultProfile));
assert.equal(hasProfileContext(defaultProfile), false);
const complete = { ...defaultProfile, name: 'Jamie', ageYears: 32, heightCm: 180, activityLevel: activityChoices[1], goal: goalChoices[0], goalDetail: 'Feel stronger',
  trainingDays: 3, sessionMinutes: 60, preferredGym: 'Local gym', equipment: equipmentChoices[0], exercisePreferences: 'No deadlifts',
  dietaryRestrictions: 'Avoid peanuts', foodPreferences: 'Rice and chicken', weeklyFoodBudgetEuros: 65 };
assert.deepEqual(decodeProfile(encodeProfile(complete)), complete);
assert.equal(hasProfileContext(complete), true);
const oldProfile = Object.fromEntries(Object.entries(complete).filter(([key]) => !['ageYears','activityLevel','dietaryRestrictions','foodPreferences','weeklyFoodBudgetEuros'].includes(key)));
assert.deepEqual(decodeProfile(JSON.stringify({ version: 1, profile: oldProfile })), { ...defaultProfile, ...oldProfile }, 'Existing saved guest profile migrates without losing data');
assert.throws(() => decodeProfile('{invalid'), SyntaxError);
assert.throws(() => decodeProfile('{"version":2,"profile":{}}'), /Unrecognised/);
assert.throws(() => decodeProfile(JSON.stringify({ version: 1, profile: { ...complete, trainingDays: 20 } })), /Unrecognised/);
assert.throws(() => decodeProfile(JSON.stringify({ version: 1, profile: { ...complete, name: 47 } })), /Unrecognised/);
assert.throws(() => decodeProfile(JSON.stringify({ version: 1, profile: { ...complete, goal: 'Get shredded yesterday' } })), /Unrecognised/);
assert.throws(() => decodeProfile(JSON.stringify({ version: 1, profile: { ...complete, heightCm: 0 } })), /Unrecognised/);
for (const invalid of [
  { ageYears: 12 }, { ageYears: 109 }, { activityLevel: 'Athlete' }, { weeklyFoodBudgetEuros: 1001 },
  { dietaryRestrictions: 'X'.repeat(241) }, { foodPreferences: 'X'.repeat(241) },
]) assert.throws(() => decodeProfile(JSON.stringify({ version: 2, profile: { ...complete, ...invalid } })), /Unrecognised/);
console.log('Profile checks passed: guest defaults, v1 migration, round-trip persistence, age/activity/food range validation and corrupt/unknown save protection.');
