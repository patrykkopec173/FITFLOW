import type { Exercise } from '../types/fitness';
import { exerciseCatalog } from '../data/exercises';

type RequestResult = { exercises: Exercise[]; interpretation: string } | { error: string };

/** Deterministic UX demonstrator, deliberately not presented as AI output. */
export function previewWorkoutFromDescription(description: string, catalog: Exercise[] = exerciseCatalog): RequestResult {
  const text = description.toLowerCase().trim();
  if (text.length < 12) return { error: 'Tell me a little more: the body areas you want to train and any equipment available.' };
  if (/injur|pain|rehab|physio|surg|medical|doctor|avoid|can't do|cannot do|no deadlift|allerg/i.test(text)) {
    return { error: 'This local preview cannot safely interpret injuries or important exercise restrictions. You can build a workout manually, and the AI version will ask clarifying questions.' };
  }

  const terms: [string, RegExp][] = [
    ['Chest', /\bchest|pecs?|push(?:ing)?\b/],
    ['Back', /\bback|lats?|pull(?:ing)?\b/],
    ['Shoulders', /\bshoulders?|delts?\b/],
    ['Biceps', /\bbiceps?\b/],
    ['Triceps', /\btriceps?\b/],
    ['Quads', /\bquads?|quadriceps|legs?|lower body\b/],
    ['Hamstrings', /\bhamstrings?|posterior chain|lower body\b/],
    ['Glutes', /\bglutes?|hips?|lower body\b/],
    ['Calves', /\bcalves?|calf\b/],
    ['Core', /\bcore|abs?|abdominals?\b/],
  ];
  const fullBody = /full[ -]?body|whole[ -]?body/.test(text);
  const upperBody = /upper[ -]?body/.test(text);
  const arms = /\barms?\b/.test(text);
  const muscles = terms.filter(([, regex]) => regex.test(text)).map(([muscle]) => muscle);
  if (upperBody) muscles.push('Chest', 'Back', 'Shoulders');
  if (arms) muscles.push('Biceps', 'Triceps');
  if (fullBody) muscles.push('Chest', 'Back', 'Quads', 'Hamstrings', 'Core');
  const uniqueMuscles = [...new Set(muscles)];
  if (!uniqueMuscles.length) return { error: 'Which body area would you like to train? Try “chest and back”, “legs”, or “full body”.' };

  const equipmentTerms: [string, RegExp][] = [
    ['Dumbbell', /\bdumbbells?\b/], ['Barbell', /\bbarbells?\b/],
    ['Cable', /\bcables?\b/], ['Machine', /\bmachines?\b/],
    ['Bodyweight', /\bbodyweight|no equipment\b/],
  ];
  const availableEquipment = equipmentTerms.filter(([, regex]) => regex.test(text)).map(([equipment]) => equipment);
  const minutes = Number(text.match(/\b(\d{2,3})\s*(?:min(?:ute)?s?)\b/)?.[1] ?? 45);
  const count = minutes <= 30 ? 3 : minutes <= 50 ? 4 : 5;
  const options = catalog.filter((exercise) =>
    exercise.muscles?.some((muscle) => uniqueMuscles.includes(muscle)) &&
    (!availableEquipment.length || availableEquipment.includes(exercise.equipment ?? '')));
  if (options.length < 3) return { error: 'There are too few matches for those body areas and equipment. Try allowing more equipment or changing your description.' };

  const selected: Exercise[] = [];
  const movements = new Set<string>();
  for (const muscle of uniqueMuscles) {
    const matches = options.filter((exercise) => exercise.muscles?.[0] === muscle && !selected.some((item) => item.id === exercise.id));
    const next = matches.find((item) => !movements.has(item.movement ?? item.name)) ?? matches[0];
    if (next && selected.length < count) { selected.push(next); movements.add(next.movement ?? next.name); }
  }
  for (const exercise of options) {
    if (selected.length >= count) break;
    if (!selected.some((item) => item.id === exercise.id) && !movements.has(exercise.movement ?? exercise.name)) {
      selected.push(exercise); movements.add(exercise.movement ?? exercise.name);
    }
  }
  for (const exercise of options) {
    if (selected.length >= count) break;
    if (!selected.some((item) => item.id === exercise.id)) selected.push(exercise);
  }

  return {
    exercises: selected,
    interpretation: `${uniqueMuscles.join(', ')}${availableEquipment.length ? ` · ${availableEquipment.join(', ')} equipment` : ' · Any equipment'} · ${minutes} min target`,
  };
}
