import type { Exercise } from '../types/fitness';

/** Local illustrative reference for interaction design. Not live AI or clinical advice. */
const item = (id: string, name: string, muscles: string[], equipment: string, liftType: 'Compound' | 'Isolation', movement: string, reps = '10'): Exercise =>
  ({ id, name, muscles, equipment, liftType, movement, sets: 3, reps });

export const exerciseCatalog: Exercise[] = [
  item('bench', 'Bench press', ['Chest', 'Triceps', 'Shoulders'], 'Barbell', 'Compound', 'Horizontal push', '8'),
  item('dumbbell-bench', 'Dumbbell bench press', ['Chest', 'Triceps', 'Shoulders'], 'Dumbbell', 'Compound', 'Horizontal push'),
  item('machine-press', 'Machine chest press', ['Chest', 'Triceps'], 'Machine', 'Compound', 'Horizontal push'),
  item('pushups', 'Push-ups', ['Chest', 'Triceps', 'Shoulders'], 'Bodyweight', 'Compound', 'Horizontal push', '12'),
  item('incline', 'Incline dumbbell press', ['Chest', 'Shoulders', 'Triceps'], 'Dumbbell', 'Compound', 'Incline push'),
  item('incline-barbell', 'Incline barbell press', ['Chest', 'Shoulders', 'Triceps'], 'Barbell', 'Compound', 'Incline push'),
  item('cable-fly', 'Cable fly', ['Chest'], 'Cable', 'Isolation', 'Chest fly', '12'),
  item('pec-deck', 'Pec deck', ['Chest'], 'Machine', 'Isolation', 'Chest fly', '12'),
  item('db-fly', 'Dumbbell chest fly', ['Chest'], 'Dumbbell', 'Isolation', 'Chest fly', '12'),
  item('decline-pushup', 'Decline push-up', ['Chest', 'Triceps', 'Shoulders'], 'Bodyweight', 'Compound', 'Horizontal push', '12'),
  item('low-to-high-fly', 'Low-to-high cable fly', ['Chest'], 'Cable', 'Isolation', 'Chest fly', '12'),
  item('row', 'Chest-supported row', ['Back', 'Biceps'], 'Dumbbell', 'Compound', 'Horizontal pull'),
  item('cable-row', 'Seated cable row', ['Back', 'Biceps'], 'Cable', 'Compound', 'Horizontal pull'),
  item('barbell-row', 'Bent-over barbell row', ['Back', 'Biceps'], 'Barbell', 'Compound', 'Horizontal pull'),
  item('machine-row', 'Machine row', ['Back', 'Biceps'], 'Machine', 'Compound', 'Horizontal pull'),
  item('single-row', 'One-arm dumbbell row', ['Back', 'Biceps'], 'Dumbbell', 'Compound', 'Horizontal pull'),
  item('lat', 'Lat pulldown', ['Back', 'Biceps'], 'Cable', 'Compound', 'Vertical pull', '12'),
  item('assisted-pullup', 'Assisted pull-up', ['Back', 'Biceps'], 'Machine', 'Compound', 'Vertical pull', '8'),
  item('pullup', 'Pull-up', ['Back', 'Biceps'], 'Bodyweight', 'Compound', 'Vertical pull', '8'),
  item('straight-arm-pulldown', 'Straight-arm pulldown', ['Back'], 'Cable', 'Isolation', 'Shoulder extension', '12'),
  item('inverted-row', 'Inverted row', ['Back', 'Biceps'], 'Bodyweight', 'Compound', 'Horizontal pull', '12'),
  item('lateral', 'Lateral raise', ['Shoulders'], 'Dumbbell', 'Isolation', 'Shoulder abduction', '15'),
  item('cable-lateral', 'Cable lateral raise', ['Shoulders'], 'Cable', 'Isolation', 'Shoulder abduction', '12'),
  item('machine-lateral', 'Machine lateral raise', ['Shoulders'], 'Machine', 'Isolation', 'Shoulder abduction', '12'),
  item('shoulder-press', 'Seated dumbbell shoulder press', ['Shoulders', 'Triceps'], 'Dumbbell', 'Compound', 'Vertical push'),
  item('overhead-press', 'Barbell overhead press', ['Shoulders', 'Triceps'], 'Barbell', 'Compound', 'Vertical push', '8'),
  item('rear-fly', 'Reverse pec deck', ['Shoulders', 'Back'], 'Machine', 'Isolation', 'Rear delt fly', '12'),
  item('face-pull', 'Cable face pull', ['Shoulders', 'Back'], 'Cable', 'Isolation', 'Rear delt fly', '12'),
  item('front-raise', 'Dumbbell front raise', ['Shoulders'], 'Dumbbell', 'Isolation', 'Shoulder flexion', '12'),
  item('arnold-press', 'Arnold press', ['Shoulders', 'Triceps'], 'Dumbbell', 'Compound', 'Vertical push', '10'),
  item('triceps', 'Triceps pressdown', ['Triceps'], 'Cable', 'Isolation', 'Elbow extension', '12'),
  item('rope-triceps', 'Rope triceps pressdown', ['Triceps'], 'Cable', 'Isolation', 'Elbow extension', '12'),
  item('skull-crusher', 'Lying triceps extension', ['Triceps'], 'Dumbbell', 'Isolation', 'Elbow extension', '12'),
  item('overhead-triceps', 'Overhead cable triceps extension', ['Triceps'], 'Cable', 'Isolation', 'Elbow extension', '12'),
  item('close-grip-bench', 'Close-grip bench press', ['Triceps', 'Chest'], 'Barbell', 'Compound', 'Horizontal push', '8'),
  item('diamond-pushup', 'Diamond push-up', ['Triceps', 'Chest'], 'Bodyweight', 'Compound', 'Horizontal push', '12'),
  item('db-curl', 'Dumbbell biceps curl', ['Biceps'], 'Dumbbell', 'Isolation', 'Elbow flexion', '12'),
  item('cable-curl', 'Cable biceps curl', ['Biceps'], 'Cable', 'Isolation', 'Elbow flexion', '12'),
  item('preacher-curl', 'Preacher curl', ['Biceps'], 'Machine', 'Isolation', 'Elbow flexion', '12'),
  item('hammer-curl', 'Dumbbell hammer curl', ['Biceps'], 'Dumbbell', 'Isolation', 'Elbow flexion', '12'),
  item('incline-curl', 'Incline dumbbell curl', ['Biceps'], 'Dumbbell', 'Isolation', 'Elbow flexion', '12'),
  item('barbell-curl', 'Barbell curl', ['Biceps'], 'Barbell', 'Isolation', 'Elbow flexion', '12'),
  item('concentration-curl', 'Concentration curl', ['Biceps'], 'Dumbbell', 'Isolation', 'Elbow flexion', '12'),
  item('squat', 'Goblet squat', ['Quads', 'Glutes'], 'Dumbbell', 'Compound', 'Squat'),
  item('barbell-squat', 'Barbell back squat', ['Quads', 'Glutes'], 'Barbell', 'Compound', 'Squat', '8'),
  item('hack-squat', 'Hack squat', ['Quads', 'Glutes'], 'Machine', 'Compound', 'Squat'),
  item('leg-press', 'Leg press', ['Quads', 'Glutes'], 'Machine', 'Compound', 'Squat'),
  item('split-squat', 'Bulgarian split squat', ['Quads', 'Glutes'], 'Dumbbell', 'Compound', 'Lunge'),
  item('walking-lunge', 'Walking lunge', ['Quads', 'Glutes'], 'Dumbbell', 'Compound', 'Lunge'),
  item('step-up', 'Dumbbell step-up', ['Quads', 'Glutes'], 'Dumbbell', 'Compound', 'Step-up', '10'),
  item('front-squat', 'Front squat', ['Quads', 'Glutes'], 'Barbell', 'Compound', 'Squat', '8'),
  item('reverse-lunge', 'Reverse lunge', ['Quads', 'Glutes'], 'Dumbbell', 'Compound', 'Lunge', '10'),
  item('rdl', 'Romanian deadlift', ['Hamstrings', 'Glutes'], 'Barbell', 'Compound', 'Hip hinge', '8'),
  item('db-rdl', 'Dumbbell Romanian deadlift', ['Hamstrings', 'Glutes'], 'Dumbbell', 'Compound', 'Hip hinge'),
  item('hip-thrust', 'Hip thrust', ['Glutes', 'Hamstrings'], 'Barbell', 'Compound', 'Hip extension'),
  item('glute-bridge', 'Glute bridge', ['Glutes', 'Hamstrings'], 'Bodyweight', 'Compound', 'Hip extension', '12'),
  item('cable-kickback', 'Cable glute kickback', ['Glutes'], 'Cable', 'Isolation', 'Hip extension', '12'),
  item('hip-abduction', 'Seated hip abduction', ['Glutes'], 'Machine', 'Isolation', 'Hip abduction', '12'),
  item('leg-curl', 'Seated leg curl', ['Hamstrings'], 'Machine', 'Isolation', 'Knee flexion', '12'),
  item('lying-curl', 'Lying leg curl', ['Hamstrings'], 'Machine', 'Isolation', 'Knee flexion', '12'),
  item('standing-leg-curl', 'Standing leg curl', ['Hamstrings'], 'Machine', 'Isolation', 'Knee flexion', '12'),
  item('nordic-curl', 'Nordic hamstring curl', ['Hamstrings'], 'Bodyweight', 'Isolation', 'Knee flexion', '6'),
  item('good-morning', 'Barbell good morning', ['Hamstrings', 'Glutes'], 'Barbell', 'Compound', 'Hip hinge', '10'),
  item('glute-ham-raise', 'Glute-ham raise', ['Hamstrings', 'Glutes'], 'Machine', 'Compound', 'Hip extension', '10'),
  item('extension', 'Leg extension', ['Quads'], 'Machine', 'Isolation', 'Knee extension', '12'),
  item('calf-raise', 'Standing calf raise', ['Calves'], 'Machine', 'Isolation', 'Plantar flexion', '15'),
  item('db-calf', 'Dumbbell calf raise', ['Calves'], 'Dumbbell', 'Isolation', 'Plantar flexion', '15'),
  item('seated-calf', 'Seated calf raise', ['Calves'], 'Machine', 'Isolation', 'Plantar flexion', '15'),
  item('single-calf', 'Single-leg calf raise', ['Calves'], 'Bodyweight', 'Isolation', 'Plantar flexion', '15'),
  item('legpress-calf', 'Leg press calf raise', ['Calves'], 'Machine', 'Isolation', 'Plantar flexion', '15'),
  item('barbell-calf', 'Barbell standing calf raise', ['Calves'], 'Barbell', 'Isolation', 'Plantar flexion', '15'),
  item('donkey-calf', 'Donkey calf raise', ['Calves'], 'Machine', 'Isolation', 'Plantar flexion', '15'),
  item('step-calf', 'Elevated calf raise', ['Calves'], 'Bodyweight', 'Isolation', 'Plantar flexion', '15'),
  item('plank', 'Plank', ['Core'], 'Bodyweight', 'Isolation', 'Core stability', '30'),
  item('cable-crunch', 'Kneeling cable crunch', ['Core'], 'Cable', 'Isolation', 'Trunk flexion', '12'),
  item('dead-bug', 'Dead bug', ['Core'], 'Bodyweight', 'Isolation', 'Core stability', '12'),
  item('side-plank', 'Side plank', ['Core'], 'Bodyweight', 'Isolation', 'Core stability', '30'),
  item('reverse-crunch', 'Reverse crunch', ['Core'], 'Bodyweight', 'Isolation', 'Trunk flexion', '12'),
  item('hanging-knee-raise', 'Hanging knee raise', ['Core'], 'Bodyweight', 'Isolation', 'Hip flexion', '12'),
  item('pallof-press', 'Cable Pallof press', ['Core'], 'Cable', 'Isolation', 'Anti-rotation', '12'),
  item('bird-dog', 'Bird dog', ['Core'], 'Bodyweight', 'Isolation', 'Core stability', '12'),
  item('ab-wheel', 'Ab wheel rollout', ['Core'], 'Bodyweight', 'Compound', 'Anti-extension', '10'),
];

export const bodyPartOptions = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Core'];
export const equipmentOptions = ['Barbell', 'Dumbbell', 'Cable', 'Machine', 'Bodyweight', 'Other'];
export const liftTypeOptions = ['Compound', 'Isolation'] as const;
export type ExerciseFilters = { query: string; muscles: string[]; liftType: string; equipment: string[] };

export function filterExercises(catalog: Exercise[], filters: ExerciseFilters): Exercise[] {
  const search = filters.query.trim().toLowerCase();
  return catalog.filter((exercise) =>
    (!search || `${exercise.name} ${exercise.movement} ${exercise.muscles?.join(' ')}`.toLowerCase().includes(search)) &&
    (!filters.muscles.length || filters.muscles.some((muscle) => exercise.muscles?.includes(muscle))) &&
    (!filters.equipment.length || filters.equipment.includes(exercise.equipment ?? '')) &&
    (!filters.liftType || exercise.liftType === filters.liftType));
}

type Substitution = { alternative: Exercise; why: string; tradeoff: string };
const preferred: Record<string, string> = { bench: 'dumbbell-bench', row: 'cable-row', incline: 'machine-press', lat: 'assisted-pullup', lateral: 'cable-lateral', triceps: 'rope-triceps', squat: 'hack-squat', 'leg-press': 'split-squat' };

function scoreReplacement(from: Exercise, to: Exercise): number {
  let score = 0;
  if (from.movement && from.movement === to.movement) score += 12;
  if (from.muscles?.[0] === to.muscles?.[0]) score += 7;
  for (const muscle of to.muscles ?? []) if (from.muscles?.includes(muscle)) score += 2;
  if (from.liftType === to.liftType) score += 3;
  if (preferred[from.id] === to.id) score += 20;
  return score;
}

export function substitutionOptions(exercise: Exercise, excludeIds: string[] = [], additionalExercises: Exercise[] = []): Substitution[] {
  const catalog = [...exerciseCatalog, ...additionalExercises];
  const full = catalog.find((candidate) => candidate.id === exercise.id)
    ?? catalog.find((candidate) => candidate.name.toLowerCase() === exercise.name.toLowerCase())
    ?? exercise;
  return catalog
    .filter((candidate) => candidate.id !== exercise.id && candidate.id !== full.id && !excludeIds.includes(candidate.id))
    .map((candidate) => ({ candidate, score: scoreReplacement(full, candidate) }))
    .filter(({ score }) => score >= 9)
    .sort((a, b) => b.score - a.score || a.candidate.name.localeCompare(b.candidate.name))
    .map(({ candidate }) => ({
      alternative: { ...candidate, sets: exercise.sets },
      why: full.movement === candidate.movement
        ? `Keeps the ${full.movement?.toLowerCase()} movement and targets ${candidate.muscles?.[0]?.toLowerCase() ?? 'similar muscles'}.`
        : `Shares a ${candidate.muscles?.[0]?.toLowerCase() ?? 'muscle'} focus, but changes the movement pattern.`,
      tradeoff: `Uses ${candidate.equipment?.toLowerCase() ?? 'different equipment'} instead of ${full.equipment?.toLowerCase() ?? 'the original equipment'}${full.liftType !== candidate.liftType ? ` and changes from ${full.liftType?.toLowerCase()} to ${candidate.liftType?.toLowerCase()}` : ''}. Review suitability before switching.`,
    }));
}

/** Kept for compatibility with the existing sample checks. */
export function sampleSubstitution(exercise: Exercise): Substitution {
  const options = substitutionOptions(exercise);
  const preferredMatch = options.find((option) => option.alternative.id === preferred[exercise.id]);
  if (preferredMatch) {
    if (exercise.id === 'bench') preferredMatch.why = 'Works similar pushing muscles with independently moving arms.';
    return preferredMatch;
  }
  return options[0] ?? {
    alternative: { ...exerciseCatalog.find((candidate) => candidate.id !== exercise.id)!, sets: exercise.sets },
    why: 'A different movement to consider when your usual equipment is unavailable.',
    tradeoff: 'Muscles trained and difficulty can differ. Review before choosing.',
  };
}
