import type { FitFlowProfile } from './profile';
import type { AssistantSettings } from './assistantConversation';

export type ReviewImpact = { heading: string; changed: string; meaning: string; next: string; category: 'training' | 'nutrition' | 'general' };
export type ChangeReview = { impacts: ReviewImpact[]; hasTraining: boolean; hasNutrition: boolean };

const display = (value: string | number | null): string => value === null || value === '' ? 'Not set' : String(value);

const info: { key: keyof FitFlowProfile; label: string; meaning: string; next: string; category: ReviewImpact['category'] }[] = [
  { key: 'name', label: 'Name', meaning: 'FitFlow will use your updated name in profile displays.', next: 'No workout change is needed.', category: 'general' },
  { key: 'ageYears', label: 'Age', meaning: 'Age can affect how future training and nutrition guidance is explained, but it does not determine your targets on its own.', next: 'Review recommendations alongside your experience, activity and goals.', category: 'general' },
  { key: 'heightCm', label: 'Height', meaning: 'Height may matter for exercise setup and future nutritional estimates. It does not automatically change your plan.', next: 'Use this with current body weight and your activity when reviewing requirements.', category: 'general' },
  { key: 'goal', label: 'Primary goal', meaning: 'Future workout and nutrition suggestions should prioritise the new goal.', next: 'Review your existing routine before deciding whether the exercise focus or progression should change.', category: 'training' },
  { key: 'goalDetail', label: 'Goal details', meaning: 'The added detail helps FitFlow understand what progress means to you.', next: 'Review current workout structure against your stated goal.', category: 'training' },
  { key: 'trainingDays', label: 'Training days', meaning: 'Your available weekly sessions may change how training volume could be distributed.', next: 'Consider whether your schedule and recovery fit the new number of training days.', category: 'training' },
  { key: 'sessionMinutes', label: 'Workout duration', meaning: 'A different session length may affect exercise selection and rest periods.', next: 'Review whether your existing sessions fit your available time.', category: 'training' },
  { key: 'preferredGym', label: 'Preferred gym', meaning: 'Your usual training location has changed.', next: 'Check the equipment available before making substitutions.', category: 'training' },
  { key: 'equipment', label: 'Equipment', meaning: 'Equipment access affects which exercises are practical.', next: 'Review whether any scheduled exercises need alternatives.', category: 'training' },
  { key: 'exercisePreferences', label: 'Movement preferences', meaning: 'Future exercise proposals should take these preferences into account; the app has not assessed injuries or medical safety.', next: 'Check your current routines manually for any movements you want to avoid.', category: 'training' },
  { key: 'activityLevel', label: 'Daily activity', meaning: 'Your activity outside workouts is relevant to future nutrition estimates and recovery discussions.', next: 'Reassess nutrition targets only with other appropriate information.', category: 'nutrition' },
  { key: 'dietaryRestrictions', label: 'Dietary restrictions', meaning: 'Recipe suggestions should reflect your updated restrictions, but ingredient and allergen safety must still be verified.', next: 'Review existing saved recipes and check food labels.', category: 'nutrition' },
  { key: 'foodPreferences', label: 'Food preferences', meaning: 'Suggested meals can better reflect foods you enjoy or avoid.', next: 'Explore alternative recipes if current meals no longer suit you.', category: 'nutrition' },
  { key: 'weeklyFoodBudgetEuros', label: 'Weekly food budget', meaning: 'Meal proposals can use the updated weekly spending target.', next: 'Review ingredient costs in any future meal-prep plan.', category: 'nutrition' },
];

export function assessProfileChanges(previous: FitFlowProfile, next: FitFlowProfile): ChangeReview {
  const impacts = info.filter(({ key }) => previous[key] !== next[key]).map(({ key, label, meaning, next: suggestion, category }) => ({
    heading: label, changed: `${display(previous[key])} → ${display(next[key])}`, meaning, next: suggestion, category,
  }));
  return { impacts, hasTraining: impacts.some((item) => item.category === 'training'), hasNutrition: impacts.some((item) => item.category === 'nutrition') };
}

export function assessAssistantChanges(previous: AssistantSettings, next: AssistantSettings): ChangeReview {
  const impacts: ReviewImpact[] = [];
  if (previous.trainingExperience !== next.trainingExperience) impacts.push({ heading: 'Training knowledge', changed: `${previous.trainingExperience} → ${next.trainingExperience}`,
    meaning: 'Future training explanations can use your preferred level of terminology.', next: 'You can always request a simpler or more detailed explanation.', category: 'general' });
  if (previous.nutritionExperience !== next.nutritionExperience) impacts.push({ heading: 'Nutrition knowledge', changed: `${previous.nutritionExperience} → ${next.nutritionExperience}`,
    meaning: 'Future nutrition explanations can reflect your familiarity with the subject.', next: 'Safety information should never be omitted.', category: 'general' });
  if (previous.explanationDepth !== next.explanationDepth) impacts.push({ heading: 'Explanation detail', changed: `${previous.explanationDepth} → ${next.explanationDepth}`,
    meaning: 'The assistant will use your preferred response detail.', next: 'Change this whenever you want a different explanation style.', category: 'general' });
  if (previous.useFitnessContext !== next.useFitnessContext) impacts.push({ heading: 'Fitness context', changed: `${previous.useFitnessContext ? 'On' : 'Off'} → ${next.useFitnessContext ? 'On' : 'Off'}`,
    meaning: next.useFitnessContext ? 'Guided responses can use saved profile, workout and food information.' : 'Guided responses will stop using your saved fitness data.',
    next: 'Your saved data itself remains on this device.', category: 'general' });
  if (previous.shareWithCloudflare !== next.shareWithCloudflare) impacts.push({ heading: 'Cloudflare AI data sharing', changed: `${previous.shareWithCloudflare ? 'On' : 'Off'} → ${next.shareWithCloudflare ? 'On' : 'Off'}`,
    meaning: next.shareWithCloudflare ? 'Live AI can receive relevant saved profile, workout and meal summaries if fitness context is also enabled.' : 'Live AI will not receive saved profile, workout or diary summaries. Questions and recent conversation still go to the model when you send them.',
    next: 'You can change this permission whenever you want.', category: 'general' });
  return { impacts, hasTraining: false, hasNutrition: false };
}
