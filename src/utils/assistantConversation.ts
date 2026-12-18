import type { WorkoutRecord } from '../state/TrainingContext';
import type { PlannedWorkout, WorkoutRoutine } from '../types/fitness';
import type { DiaryEntry } from './foodDiary';
import { nutritionTotals } from './foodDiary';
import type { FitFlowProfile } from './profile';
import type { NutritionPreferences } from './recipeDiscovery';
import type { BodyWeightEntry } from './progressMetrics';

export const assistantTopics = ['Training', 'Nutrition', 'Progress', 'General'] as const;
export type AssistantTopic = typeof assistantTopics[number];
export type FitnessExperience = 'Not set' | 'New' | 'Regular' | 'Experienced';
export type ExplanationDepth = 'Simple' | 'Balanced' | 'Detailed';
export type AssistantSettings = {
  trainingExperience: FitnessExperience;
  nutritionExperience: FitnessExperience;
  explanationDepth: ExplanationDepth;
  useFitnessContext: boolean;
  shareWithCloudflare: boolean;
};
export const defaultAssistantSettings: AssistantSettings = {
  trainingExperience: 'Not set', nutritionExperience: 'Not set', explanationDepth: 'Balanced', useFitnessContext: true, shareWithCloudflare: false,
};

export type AssistantMessage = {
  id: string;
  topic: AssistantTopic;
  role: 'user' | 'assistant';
  text: string;
  at: number;
  reason?: string;
  uncertainty?: 'From your logs' | 'General guidance' | 'Limited information' | 'Requires professional assessment';
  action?: 'review-workout' | 'open-training' | 'open-diary';
  sessionId?: string;
};
export type AssistantSnapshot = { settings: AssistantSettings; messages: AssistantMessage[] };
export const ASSISTANT_STORAGE_KEY = '@fitflow/assistant/v1';

export type AssistantFitnessContext = {
  completedCount: number;
  savedRoutineCount: number;
  latestWorkout: { title: string; day: string; difficulty: string | null; sessionId: string } | null;
  nextPlanned: { title: string; day: string } | null;
  diaryEntryCount: number;
  mostRecentNutrition: { day: string; kcal: number; protein: number; entryCount: number } | null;
  profile: FitFlowProfile | null;
  lastBodyWeight: { day: string; kg: number } | null;
  mealPreferences: NutritionPreferences | null;
};

export function buildAssistantContext(
  records: WorkoutRecord[], routines: WorkoutRoutine[], planned: PlannedWorkout[], diaryEntries: DiaryEntry[], today: string,
  profile: FitFlowProfile | null = null, bodyWeightEntries: BodyWeightEntry[] = [], mealPreferences: NutritionPreferences | null = null,
): AssistantFitnessContext {
  const lastWorkout = [...records].sort((a, b) => b.completedAt.localeCompare(a.completedAt))[0];
  const next = planned.filter((item) => item.dateKey >= today).sort((a, b) => a.dateKey.localeCompare(b.dateKey))[0];
  const lastFoodDay = diaryEntries.map((item) => item.day).sort().at(-1);
  const foods = lastFoodDay ? diaryEntries.filter((item) => item.day === lastFoodDay) : [];
  const macros = nutritionTotals(foods);
  const lastBodyWeight = [...bodyWeightEntries].sort((a, b) => b.day.localeCompare(a.day)).at(0);
  return {
    completedCount: records.length,
    savedRoutineCount: routines.length,
    latestWorkout: lastWorkout ? { title: lastWorkout.sessionTitle, day: lastWorkout.completedAt.slice(0, 10), difficulty: lastWorkout.difficulty, sessionId: lastWorkout.sessionId } : null,
    nextPlanned: next ? { title: next.session.title, day: next.dateKey } : null,
    diaryEntryCount: diaryEntries.length,
    mostRecentNutrition: lastFoodDay ? { day: lastFoodDay, kcal: macros.kcal, protein: macros.protein, entryCount: foods.length } : null,
    profile,
    lastBodyWeight: lastBodyWeight ? { day: lastBodyWeight.day, kg: lastBodyWeight.kg } : null,
    mealPreferences,
  };
}

export type GuidedReply = Pick<AssistantMessage, 'text' | 'reason' | 'uncertainty' | 'action' | 'sessionId'>;
const isDetailed = (settings: AssistantSettings, domain: 'training' | 'nutrition') =>
  settings.explanationDepth === 'Detailed' || (settings.explanationDepth === 'Balanced' && (domain === 'training' ? settings.trainingExperience : settings.nutritionExperience) === 'Experienced');
const isNew = (settings: AssistantSettings, domain: 'training' | 'nutrition') =>
  (domain === 'training' ? settings.trainingExperience : settings.nutritionExperience) === 'New';

/** Transparent, bounded offline guided replies. These do not call a model or mutate any workout/food data. */
export function guidedAssistantReply(question: string, topic: AssistantTopic, settings: AssistantSettings, context: AssistantFitnessContext): GuidedReply {
  const text = question.toLowerCase().trim();
  const available = settings.useFitnessContext;
  const trained = isDetailed(settings, 'training');
  const nutritionDetail = isDetailed(settings, 'nutrition');
  const newTrainer = isNew(settings, 'training');
  const newNutrition = isNew(settings, 'nutrition');
  const elaboration = settings.explanationDepth === 'Simple' ? false : true;
  const profile = available ? context.profile : null;
  const goal = profile?.goal ? `Your selected goal is ${profile.goal.toLowerCase()}${profile.goalDetail ? ` (${profile.goalDetail})` : ''}. ` : '';

  if (/\b(pain|injur(?:y|ed)|dizz(?:y|iness)|faint|chest pain|sharp discomfort)\b/.test(text)) return {
    text: 'Pain, injury or dizziness needs a person to assess what is happening. Stop the activity if symptoms occur during exercise; seek appropriate medical advice. If symptoms are severe or urgent, seek urgent care. I would not change your programme based on a chat message alone.',
    reason: 'Safety takes precedence over workout targets, regardless of experience setting.', uncertainty: 'Requires professional assessment',
  };

  if (topic === 'Nutrition' || /\b(protein|calor(?:ie|ies)|macro|food|meal|diet)\b/.test(text)) {
    const latest = available ? context.mostRecentNutrition : null;
    const log = latest ? `Your most recent logged date is ${latest.day}: about ${latest.kcal} kcal and ${latest.protein} g protein across ${latest.entryCount} ${latest.entryCount === 1 ? 'entry' : 'entries'}. This may not represent everything you ate. ` : '';
    const preferences = available ? context.mealPreferences : null;
    const diet = preferences && preferences.diet !== 'All diets' ? `Your recipe filter is ${preferences.diet.toLowerCase()}. ` : '';
    const mealTargets = preferences && (preferences.proteinTarget !== null || preferences.calorieTarget !== null) ?
      `Your saved per-meal preferences are ${[preferences.proteinTarget !== null ? `at least ${preferences.proteinTarget} g protein` : null, preferences.calorieTarget !== null ? `up to ${preferences.calorieTarget} kcal` : null].filter(Boolean).join(' and ')}; these are not daily intake targets. ` : '';
    const restrictions = profile?.dietaryRestrictions ? `You noted these food restrictions: ${profile.dietaryRestrictions}. Check the ingredients yourself; recipe tags are not allergen verification. ` : '';
    const foodLikes = profile?.foodPreferences ? `You prefer: ${profile.foodPreferences}. ` : '';
    const budget = profile?.weeklyFoodBudgetEuros !== null && profile?.weeklyFoodBudgetEuros !== undefined ? `Your weekly food budget is €${profile.weeklyFoodBudgetEuros}; we should consider ingredient cost before suggesting a plan. ` : '';
    const activity = profile?.activityLevel ? `Your reported daily activity is ${profile.activityLevel.toLowerCase()}. ` : '';
    const discussingIntake = /\b(protein|macro|calor(?:ie|ies)|intake|target|weight)\b/.test(text);
    const measuredWeight = available ? context.lastBodyWeight : null;
    const measurements = discussingIntake && profile && (profile.ageYears || profile.heightCm || measuredWeight) ?
      `For context you provided ${[profile.ageYears ? `age ${profile.ageYears}` : null, profile.heightCm ? `height ${profile.heightCm} cm` : null, measuredWeight ? `last logged weight ${measuredWeight.kg} kg (${measuredWeight.day})` : null].filter(Boolean).join(', ')}. Those details alone do not establish an individual calorie or macro prescription. ` : '';
    const youth = profile?.ageYears !== null && profile?.ageYears !== undefined && profile.ageYears < 18;
    const basics = newNutrition ? 'Protein helps your muscles recover after training. Start by looking at foods you enjoy and the portions you actually eat.' :
      nutritionDetail ? 'Consider protein distribution across meals, food preferences and whether the logged portions are representative before adjusting intake.' :
        'A useful first step is checking your logged portions and finding protein sources you like.';
    return {
      text: `${log}${goal}${diet}${mealTargets}${restrictions}${foodLikes}${budget}${activity}${measurements}${basics} ${youth ? 'Because you are under 18, FitFlow will not suggest calorie restriction or weight-loss targets. Discuss individual nutrition needs with an appropriate qualified professional. ' : ''}${elaboration ? 'Would you like to compare a particular meal or make a recipe more protein-rich?' : 'Which meal would you like to look at?'}`,
      reason: [latest ? 'The diary total comes from your latest saved day, which may be incomplete.' : null,
        profile || preferences ? 'Goals, food restrictions, preferences, activity and per-meal targets are included only if set and context sharing is on; no daily calorie prescription is calculated.' : null,
        !latest && !profile && !preferences ? 'There is not enough saved context for an individual nutrition estimate.' : null].filter(Boolean).join(' '),
      uncertainty: latest ? 'From your logs' : profile || preferences ? 'Limited information' : 'General guidance', action: 'open-diary',
    };
  }

  if (/\b(plateau|stuck|not improving|stalled)\b/.test(text)) {
    const recent = available && context.latestWorkout ? `Your latest saved workout was ${context.latestWorkout.title} on ${context.latestWorkout.day}. ` : '';
    return {
      text: `${recent}One quiet week or a single repeated weight does not prove a plateau. ${trained ? 'Before changing loading or volume, compare comparable sets, training frequency, effort and recovery across several sessions.' : 'Let’s look at what has changed: the weights or reps you lift, how often you train, and how recovered you feel.'} Which exercise feels stalled, and for how many sessions?`,
      reason: 'A plateau has multiple possible explanations; FitFlow asks for the missing information before proposing an adjustment.',
      uncertainty: 'Limited information', action: available && context.latestWorkout ? 'review-workout' : undefined,
      sessionId: available ? context.latestWorkout?.sessionId : undefined,
    };
  }

  if (topic === 'Progress' || /\b(progress|improv|stronger|increase.*rep|next rep)\b/.test(text)) {
    const count = available ? context.completedCount : 0;
    const recent = available && context.latestWorkout ? `The latest was ${context.latestWorkout.title} (${context.latestWorkout.day}). ` : '';
    const weight = available && context.lastBodyWeight && /\b(weight|body|scale|mass)\b/.test(text) ?
      `The latest body-weight reading you recorded is ${context.lastBodyWeight.kg} kg on ${context.lastBodyWeight.day}. One reading does not show a trend. ` : '';
    return {
      text: count ? `${goal}${weight}You have ${count} saved completed ${count === 1 ? 'workout' : 'workouts'}. ${recent}${trained ? 'To evaluate progression, compare the same lift across similar working sets and note changes in load, repetitions and effort.' : 'A fair comparison checks the same exercise over time, not just whether a session felt hard.'} You can inspect a recorded workout before considering any change.` :
        `${goal}${weight}I cannot measure workout progression without completed workout logs. After you record a few sessions, we can compare the same exercises and discuss whether a change makes sense.`,
      reason: count ? 'Workout counts come from completed records, not scheduled sessions or demo graphs. Optional goal and weight are from saved context, not inferred.' : 'There are no completed workout logs for a personal strength comparison.',
      uncertainty: count > 1 ? 'From your logs' : 'Limited information', action: count ? 'review-workout' : 'open-training',
      sessionId: available ? context.latestWorkout?.sessionId : undefined,
    };
  }

  if (topic === 'Training' || /\b(workout|train|exercise|routine|plan|gym)\b/.test(text)) {
    const next = available ? context.nextPlanned : null;
    const plan = next ? `Your next saved session is ${next.title} on ${next.day}. ` : '';
    const advice = newTrainer ? 'A simple starting point is a manageable routine built around a few main movements, with time to practise technique.' :
      trained ? 'We can evaluate exercise selection, weekly exposure, movement patterns, set targets and recovery before editing the routine.' :
        'Start with the goal, the time you have and the equipment you can use. Then choose exercises you can repeat consistently.';
    const schedule = profile?.trainingDays ? `You prefer ${profile.trainingDays} training days a week. ` : '';
    const duration = profile?.sessionMinutes ? `Your usual session is ${profile.sessionMinutes} minutes. ` : '';
    const equipment = profile?.equipment ? `Equipment: ${profile.equipment.toLowerCase()}. ` : '';
    const avoid = profile?.exercisePreferences ? `You asked to avoid: ${profile.exercisePreferences}; we'll check alternatives rather than silently adding those movements. ` : '';
    const missing = !profile?.goal || !profile.trainingDays || !profile.equipment;
    return {
      text: `${plan}${goal}${schedule}${duration}${equipment}${avoid}${advice} ${missing ? 'What goal, availability or equipment detail should we clarify before suggesting a change?' : elaboration ? 'Would you like to review exercise options for your next session before making any changes?' : 'What would you like to adjust?'}`,
      reason: [next ? 'The upcoming session comes from your calendar.' : null,
        profile ? 'Planning constraints are from your own optional profile. Age, height and body weight are not used to prescribe a load without actual performance data.' : null,
        !next && !profile ? 'There is no saved plan or profile to personalise this answer.' : null,
        'No routine has been edited.'].filter(Boolean).join(' '),
      uncertainty: next ? 'From your logs' : profile ? 'Limited information' : 'General guidance', action: 'open-training',
    };
  }

  return {
    text: 'I can help you make sense of a workout, compare logged progress, or think through a meal. Tell me what you are trying to do, and I’ll ask for missing information before suggesting a change.',
    reason: 'This offline preview only supports a limited set of fitness questions. It does not pretend to understand an unsupported request.',
    uncertainty: 'Limited information',
  };
}

export function encodeAssistantSnapshot(snapshot: AssistantSnapshot): string {
  return JSON.stringify({ version: 1, data: { settings: snapshot.settings, messages: snapshot.messages.slice(-150) } });
}

export function decodeAssistantSnapshot(raw: string | null): AssistantSnapshot {
  if (raw === null) return { settings: defaultAssistantSettings, messages: [] };
  const envelope = JSON.parse(raw) as { version?: number; data?: { settings?: unknown; messages?: unknown } };
  if (!envelope || envelope.version !== 1 || !envelope.data || typeof envelope.data !== 'object' || Array.isArray(envelope.data)) throw new Error('Unreadable assistant data');
  const source = envelope.data.settings as Partial<AssistantSettings> | undefined;
  const experiences: FitnessExperience[] = ['Not set', 'New', 'Regular', 'Experienced'];
  const depths: ExplanationDepth[] = ['Simple', 'Balanced', 'Detailed'];
  const settings: AssistantSettings = {
    trainingExperience: experiences.includes(source?.trainingExperience as FitnessExperience) ? source!.trainingExperience! : 'Not set',
    nutritionExperience: experiences.includes(source?.nutritionExperience as FitnessExperience) ? source!.nutritionExperience! : 'Not set',
    explanationDepth: depths.includes(source?.explanationDepth as ExplanationDepth) ? source!.explanationDepth! : 'Balanced',
    useFitnessContext: typeof source?.useFitnessContext === 'boolean' ? source.useFitnessContext : true,
    shareWithCloudflare: source?.shareWithCloudflare === true,
  };
  const messages = Array.isArray(envelope.data.messages) ? envelope.data.messages.slice(-150).filter((message): message is AssistantMessage => {
    if (!message || typeof message !== 'object') return false;
    const m = message as AssistantMessage;
    return typeof m.id === 'string' && m.id.length < 100 && assistantTopics.includes(m.topic) && ['user','assistant'].includes(m.role) &&
      typeof m.text === 'string' && m.text.length <= 2400 && typeof m.at === 'number' && Number.isFinite(m.at) &&
      (!m.reason || (typeof m.reason === 'string' && m.reason.length < 1200)) &&
      (!m.uncertainty || ['From your logs', 'General guidance', 'Limited information', 'Requires professional assessment'].includes(m.uncertainty)) &&
      (!m.action || ['review-workout','open-training','open-diary'].includes(m.action));
  }) : [];
  return { settings, messages };
}
