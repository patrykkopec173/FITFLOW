import { exerciseCatalog, substitutionOptions } from '../data/exercises';
import type { Exercise } from '../types/fitness';
import { previewWorkoutFromDescription } from './workoutRequest';

export type RecommendationSource = 'cloudflare-ai' | 'local-preview';
type Result = { exercises: Exercise[]; source: RecommendationSource; interpretation: string } | { error: string };

// The public address of a separately deployed Worker; never put an API token in Expo.
// The Worker must authenticate/rate-limit requests and keep its AI binding server-side.
const endpoint = process.env.EXPO_PUBLIC_FITFLOW_AI_ENDPOINT;

async function askConfiguredAI(
  intent: 'workout' | 'alternatives',
  description: string,
  candidates: Exercise[],
  original?: Exercise,
): Promise<Exercise[] | null> {
  if (!endpoint?.startsWith('https://')) return null;
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        intent,
        description: description.slice(0, 400),
        original: original ? { name: original.name, muscles: original.muscles, movement: original.movement, equipment: original.equipment } : undefined,
        candidates: candidates.map(({ id, name, muscles, movement, equipment, liftType }) => ({ id, name, muscles, movement, equipment, liftType })),
      }),
    });
    if (!response.ok) return null;
    const payload: unknown = await response.json();
    if (!payload || typeof payload !== 'object' || !('exerciseIds' in payload) || !Array.isArray(payload.exerciseIds)) return null;
    const ids = payload.exerciseIds.filter((id): id is string => typeof id === 'string');
    // Only known movements are accepted. The model cannot invent exercise IDs or
    // silently mutate stored routines, sets or reps through this response.
    const matched = [...new Set(ids)].slice(0, 8).map((id) => candidates.find((item) => item.id === id)).filter((item): item is Exercise => !!item);
    return matched.length ? matched : null;
  } catch {
    return null;
  }
}

const safetyContext = /injur|pain|rehab|physio|surg|medical|doctor/i;

export async function suggestWorkoutExercises(description: string, custom: Exercise[] = []): Promise<Result> {
  if (safetyContext.test(description)) return { error: 'Please use the manual planner for injury or medical considerations. The prototype cannot assess exercise safety.' };
  const catalog = [...exerciseCatalog, ...custom];
  const generated = await askConfiguredAI('workout', description, catalog);
  if (generated) return { exercises: generated, source: 'cloudflare-ai', interpretation: 'Based on the workout you described. Review every exercise before adding it.' };
  const local = previewWorkoutFromDescription(description, catalog);
  return 'error' in local ? local : { ...local, source: 'local-preview' };
}

export async function suggestAlternativeExercises(original: Exercise, description: string, excludedIds: string[], custom: Exercise[] = []): Promise<Result> {
  if (safetyContext.test(description)) return { error: 'This cannot assess injuries or pain. Use the manual picker or speak with a qualified professional.' };
  const catalog = [...exerciseCatalog, ...custom].filter((item) => item.id !== original.id && !excludedIds.includes(item.id));
  const generated = await askConfiguredAI('alternatives', description, catalog, original);
  if (generated) return { exercises: generated, source: 'cloudflare-ai', interpretation: `Alternatives to ${original.name} based on your description.` };

  const lower = description.toLowerCase();
  const requestedEquipment = [
    ['Dumbbell', /\bdumbbells?\b/], ['Barbell', /\bbarbells?\b/],
    ['Cable', /\bcables?\b/], ['Machine', /\bmachines?\b/],
    ['Bodyweight', /\bbodyweight|no equipment\b/],
  ] as const;
  const excludedEquipment = requestedEquipment.filter(([equipment]) =>
    new RegExp(`\\b(?:no|without|avoid|can't use|cannot use)\\s+(?:(?:a|any|the)\\s+)?${equipment.toLowerCase()}s?\\b`, 'i').test(lower),
  ).map(([equipment]) => equipment);
  const wantedEquipment = requestedEquipment.filter(([, pattern]) => pattern.test(lower)).map(([equipment]) => equipment).filter((item) => !excludedEquipment.includes(item));
  const ranked = substitutionOptions(original, excludedIds, custom).map(({ alternative }) => alternative);
  const compatible = ranked.filter((item) => !excludedEquipment.includes(item.equipment as typeof excludedEquipment[number]));
  const filtered = wantedEquipment.length ? compatible.filter((item) => wantedEquipment.includes(item.equipment as typeof wantedEquipment[number])) : compatible;
  const suggestions = filtered.slice(0, 5);
  if (!suggestions.length) return { error: 'No suitable matches for that equipment in this sample library. Try the filters or create a custom exercise.' };
  return { exercises: suggestions, source: 'local-preview', interpretation: `Matches for ${original.name}${wantedEquipment.length ? ` using ${wantedEquipment.join(', ')}` : ''}.` };
}
