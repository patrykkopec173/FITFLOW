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
const diary = load('src/utils/foodDiary.ts', { './calendar': calendar });
const assistant = load('src/utils/assistantConversation.ts', { './foodDiary': diary });
const workout = { sessionId: 'session-1', sessionTitle: 'Upper A', completedAt: '2026-11-22T09:00:00.000Z', difficulty: 'About right', logs: {}, exercises: [], notes: {}, gym: '', reflection: '' };
const planned = [{ dateKey: '2026-11-27', routineId: 'routine-a', session: { id: 'session-2', title: 'Lower A' } }];
const foods = [diary.manualDiaryEntry('Homemade rice bowl', { kcal: 720, protein: 82, carbs: 54, fat: 17 }, 'Lunch', '2026-11-24')];
const context = assistant.buildAssistantContext([workout], [{ id: 'routine-a' }], planned, foods, '2026-11-24');
assert.equal(context.completedCount, 1);
assert.equal(context.nextPlanned.title, 'Lower A');
assert.deepEqual(context.mostRecentNutrition, { day: '2026-11-24', kcal: 720, protein: 82, entryCount: 1 });

const profile = {
  name: 'Jamie', ageYears: 29, heightCm: 178, activityLevel: 'Mostly seated', goal: 'Build muscle', goalDetail: 'Stronger pull-ups',
  trainingDays: 3, sessionMinutes: 45, equipment: 'Limited gym', preferredGym: 'Local gym', exercisePreferences: 'Avoid deadlifts',
  dietaryRestrictions: 'Avoid peanuts', foodPreferences: 'Simple rice dishes', weeklyFoodBudgetEuros: 55,
};
const personalContext = assistant.buildAssistantContext([workout], [{ id: 'routine-a' }], planned, foods, '2026-11-24',
  profile, [{ day: '2026-11-22', kg: 82 }, { day: '2026-11-24', kg: 80 }],
  { diet: 'Vegetarian', proteinTarget: 35, calorieTarget: 650 });
assert.deepEqual(personalContext.lastBodyWeight, { day: '2026-11-24', kg: 80 });
const personalTraining = assistant.guidedAssistantReply('Plan my next workout', 'Training', { ...assistant.defaultAssistantSettings, trainingExperience: 'Regular' }, personalContext);
assert.match(personalTraining.text, /build muscle|3 training days|45 minutes|limited gym|avoid deadlifts/i);
assert.match(personalTraining.reason, /profile/);
const personalMeal = assistant.guidedAssistantReply('How can I improve my protein intake?', 'Nutrition', assistant.defaultAssistantSettings, personalContext);
assert.match(personalMeal.text, /Avoid peanuts|€55|Vegetarian|80 kg|age 29|height 178 cm|35 g protein|650 kcal/);
assert.match(personalMeal.text, /not daily intake targets/);
const personalProgress = assistant.guidedAssistantReply('What about my body weight progress?', 'Progress', assistant.defaultAssistantSettings, personalContext);
assert.match(personalProgress.text, /80 kg.*2026-11-24/);
assert.match(personalProgress.text, /One reading does not show a trend/);
const noProfile = { ...assistant.defaultAssistantSettings, useFitnessContext: false };
for (const [topic, question] of [['Training','Plan my next workout'], ['Nutrition','How much protein do I need?'], ['Progress','My body weight progress']]) {
  const privateResponse = assistant.guidedAssistantReply(question, topic, noProfile, personalContext);
  assert.doesNotMatch(privateResponse.text + privateResponse.reason, /Jamie|80 kg|178 cm|29|€55|peanuts|3 training days|45 minutes|vegetarian/i);
}
const minorContext = { ...personalContext, profile: { ...profile, ageYears: 17 } };
assert.match(assistant.guidedAssistantReply('Suggest a calorie target', 'Nutrition', assistant.defaultAssistantSettings, minorContext).text, /under 18.*not suggest calorie restriction/);

const base = assistant.defaultAssistantSettings;
const novice = { ...base, trainingExperience: 'New', nutritionExperience: 'New' };
const experienced = { ...base, trainingExperience: 'Experienced', nutritionExperience: 'Experienced' };
const beginnerReply = assistant.guidedAssistantReply('Help me plan a workout', 'Training', novice, context);
const expertReply = assistant.guidedAssistantReply('Help me plan a workout', 'Training', experienced, context);
assert.match(beginnerReply.text, /practise technique/);
assert.match(expertReply.text, /weekly exposure/);
assert.equal(beginnerReply.action, 'open-training');
assert.match(beginnerReply.text, /Lower A/);

const beginnerFood = assistant.guidedAssistantReply('Tell me about protein', 'Nutrition', novice, context);
const experiencedFood = assistant.guidedAssistantReply('Tell me about protein', 'Nutrition', experienced, context);
assert.match(beginnerFood.text, /helps your muscles recover/);
assert.match(experiencedFood.text, /protein distribution/);
assert.match(beginnerFood.text, /720 kcal/);
assert.equal(beginnerFood.uncertainty, 'From your logs');
const noContext = { ...experienced, useFitnessContext: false, explanationDepth: 'Simple' };
const privateReply = assistant.guidedAssistantReply('Tell me about protein', 'Nutrition', noContext, context);
assert.doesNotMatch(privateReply.text, /720|2026-11-24|82 g/);
assert.doesNotMatch(assistant.guidedAssistantReply('Help me plan a workout', 'Training', noContext, context).text, /Lower A/);
assert.doesNotMatch(assistant.guidedAssistantReply('How am I progressing?', 'Progress', noContext, context).text, /1 saved completed/);
assert.doesNotMatch(assistant.guidedAssistantReply('Help me plan a workout', 'Training', noContext, context).text, /weekly exposure/, 'simple wording overrides expert default');

const plateau = assistant.guidedAssistantReply('I am stuck on bench press', 'Progress', novice, context);
assert.equal(plateau.uncertainty, 'Limited information');
assert.match(plateau.text, /Which exercise/);
assert.equal(plateau.action, 'review-workout');
assert.equal(plateau.sessionId, 'session-1');
const safety = assistant.guidedAssistantReply('I have sharp pain in my knee', 'Training', experienced, context);
assert.equal(safety.uncertainty, 'Requires professional assessment');
assert.equal(safety.action, undefined, 'health concern does not lead to workout change');
const unknown = assistant.guidedAssistantReply('Please handle something unrelated', 'General', novice, context);
assert.equal(unknown.uncertainty, 'Limited information');
assert.match(unknown.reason, /offline preview/);

const saved = { settings: novice, messages: [
  { id: 'user-1', topic: 'Training', role: 'user', text: 'Help me train', at: 1 },
  { id: 'reply-1', topic: 'Training', role: 'assistant', text: beginnerReply.text, at: 2, reason: beginnerReply.reason, uncertainty: beginnerReply.uncertainty, action: beginnerReply.action },
] };
assert.deepEqual(assistant.decodeAssistantSnapshot(assistant.encodeAssistantSnapshot(saved)), saved);
assert.deepEqual(assistant.decodeAssistantSnapshot(null), { settings: assistant.defaultAssistantSettings, messages: [] });
assert.throws(() => assistant.decodeAssistantSnapshot('{bad'), SyntaxError);
assert.throws(() => assistant.decodeAssistantSnapshot(JSON.stringify({ version: 9, data: {} })), /Unreadable/);
const withInvalid = JSON.parse(assistant.encodeAssistantSnapshot(saved));
withInvalid.data.messages.push({ id: '', topic: 'Fake', role: 'assistant', text: 'Invalid', at: 3 });
assert.equal(assistant.decodeAssistantSnapshot(JSON.stringify(withInvalid)).messages.length, 2);

console.log('Assistant checks passed: profile and weight context, youth safety, context opt-out, expertise, uncertainty, safety, logs and persistent topic history.');
