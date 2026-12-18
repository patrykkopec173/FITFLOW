import type { Exercise, SessionStatus, WorkoutRoutine, PlannedWorkout } from '../types/fitness';
import { parseDateKey } from './calendar';
import type { WorkoutDraft, WorkoutLogs, WorkoutRecord } from '../state/TrainingContext';
import type { BodyWeightEntry } from './progressMetrics';

export const TRAINING_STORAGE_KEY = '@fitflow/training/v1';
const STORAGE_VERSION = 1;

export type TrainingSnapshot = {
  exerciseOverrides: Record<string, Exercise[]>;
  statusOverrides: Record<string, SessionStatus>;
  draft: WorkoutDraft | null;
  records: WorkoutRecord[];
  customExercises: Exercise[];
  routines: WorkoutRoutine[];
  plannedWorkouts: PlannedWorkout[];
  reviewDecisions: Record<string, 'deferred' | 'dismissed' | 'accepted'>;
  progressGoals: Record<string, number>;
  bodyWeightEntries: BodyWeightEntry[];
};

export const emptyTrainingSnapshot = (): TrainingSnapshot => ({
  exerciseOverrides: {}, statusOverrides: {}, draft: null, records: [], customExercises: [], routines: [], plannedWorkouts: [], reviewDecisions: {}, progressGoals: {}, bodyWeightEntries: [],
});

const object = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
const string = (value: unknown): string => typeof value === 'string' ? value : '';
const number = (value: unknown, fallback = 0): number => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;

const exercise = (value: unknown): Exercise | null => {
  const item = object(value);
  if (!item || typeof item.id !== 'string' || !item.id || typeof item.name !== 'string' || !item.name.trim()) return null;
  const sets = number(item.sets);
  if (!Number.isInteger(sets) || sets < 1 || sets > 20) return null;
  return {
    id: item.id, name: item.name, sets, reps: string(item.reps) || '10',
    muscles: Array.isArray(item.muscles) ? item.muscles.filter((part): part is string => typeof part === 'string') : [],
    equipment: string(item.equipment), movement: string(item.movement),
    liftType: item.liftType === 'Compound' || item.liftType === 'Isolation' ? item.liftType : undefined,
  };
};

const exercises = (value: unknown): Exercise[] => Array.isArray(value) ? value.slice(0, 150).map(exercise).filter((item): item is Exercise => !!item) : [];

const routine = (value: unknown): WorkoutRoutine | null => {
  const item = object(value);
  if (!item || typeof item.id !== 'string' || !item.id.startsWith('routine-') || typeof item.title !== 'string' || !item.title.trim()) return null;
  const movements = exercises(item.exercises);
  if (!movements.length) return null;
  return { id: item.id, title: item.title, focus: string(item.focus) || 'Strength', durationMinutes: number(item.durationMinutes, 45), exercises: movements };
};

const plannedWorkout = (value: unknown): PlannedWorkout | null => {
  const item = object(value);
  const session = object(item?.session);
  if (!item || !session || typeof item.routineId !== 'string' || typeof item.dateKey !== 'string' || !parseDateKey(item.dateKey) || typeof session.id !== 'string' || !session.id.startsWith('planned-')) return null;
  const movements = exercises(session.exercises);
  if (!movements.length) return null;
  return { dateKey: item.dateKey, routineId: item.routineId,
    ...(typeof item.seriesId === 'string' && item.seriesId.startsWith('series-') ? { seriesId: item.seriesId } : {}), session: {
    id: session.id, title: string(session.title) || 'Workout', focus: string(session.focus) || 'Strength',
    type: 'Strength', durationMinutes: number(session.durationMinutes, 45),
    status: session.status === 'completed' ? 'completed' : 'scheduled', exercises: movements,
  } };
};

const logs = (value: unknown): WorkoutLogs => {
  const entries = object(value);
  if (!entries) return {};
  return Object.fromEntries(Object.entries(entries).slice(0, 150).map(([id, sets]) => [id, Array.isArray(sets) ? sets.slice(0, 30).map((entry) => {
    const set = object(entry);
    return set && typeof set.done === 'boolean' && typeof set.reps === 'string' && typeof set.weight === 'string'
      ? { done: set.done, reps: set.reps, weight: set.weight }
      : null;
  }).filter((set) => set !== null) : []]));
};

const notes = (value: unknown): Record<string, string> => {
  const entries = object(value);
  return entries ? Object.fromEntries(Object.entries(entries).slice(0, 150).filter((entry): entry is [string, string] => typeof entry[1] === 'string')) : {};
};

const bodyWeightEntries = (value: unknown): BodyWeightEntry[] => {
  if (!Array.isArray(value)) return [];
  const entries = new Map<string, BodyWeightEntry>();
  for (const raw of value.slice(0, 1000)) {
    const item = object(raw);
    if (!item || typeof item.day !== 'string' || !parseDateKey(item.day) || typeof item.kg !== 'number' || !Number.isFinite(item.kg) || item.kg < 10 || item.kg > 500) continue;
    entries.set(item.day, { day: item.day, kg: item.kg });
  }
  return [...entries.values()].sort((a, b) => a.day.localeCompare(b.day));
};

const draft = (value: unknown): WorkoutDraft | null => {
  const item = object(value);
  if (!item || typeof item.sessionId !== 'string' || !item.sessionId || (item.phase !== 'overview' && item.phase !== 'active')) return null;
  return {
    sessionId: item.sessionId, phase: item.phase, currentId: string(item.currentId), logs: logs(item.logs),
    elapsed: number(item.elapsed), restSeconds: number(item.restSeconds, 90),
    restMode: item.restMode === 'Manual' ? 'Manual' : 'Auto', restRunning: item.restRunning === true,
    notes: notes(item.notes), gym: string(item.gym), reflection: string(item.reflection),
    difficulty: typeof item.difficulty === 'string' ? item.difficulty : null,
    savedAt: number(item.savedAt, Date.now()),
  };
};

const record = (value: unknown): WorkoutRecord | null => {
  const item = object(value);
  if (!item || typeof item.sessionId !== 'string' || !item.sessionId || typeof item.completedAt !== 'string' || !Number.isFinite(Date.parse(item.completedAt))) return null;
  return {
    sessionId: item.sessionId, sessionTitle: string(item.sessionTitle), completedAt: item.completedAt,
    exercises: exercises(item.exercises), logs: logs(item.logs), notes: notes(item.notes),
    gym: string(item.gym), reflection: string(item.reflection),
    difficulty: typeof item.difficulty === 'string' ? item.difficulty : null,
  };
};

export function decodeTrainingSnapshot(raw: string | null): TrainingSnapshot {
  if (raw === null) return emptyTrainingSnapshot();
  const envelope = object(JSON.parse(raw) as unknown);
  if (!envelope || envelope.version !== STORAGE_VERSION) throw new Error('Unsupported or damaged FitFlow save');
  const data = object(envelope.data);
  if (!data) throw new Error('FitFlow save is missing its training data');

  const overrides = object(data.exerciseOverrides);
  const statuses = object(data.statusOverrides);
  return {
    exerciseOverrides: overrides ? Object.fromEntries(Object.entries(overrides).slice(0, 250).filter(([, value]) => Array.isArray(value)).map(([id, value]) => [id, exercises(value)])) : {},
    statusOverrides: statuses ? Object.fromEntries(Object.entries(statuses).slice(0, 250).filter(([, value]) => value === 'scheduled' || value === 'completed')) as Record<string, SessionStatus> : {},
    draft: draft(data.draft),
    records: Array.isArray(data.records) ? data.records.slice(0, 500).map(record).filter((item): item is WorkoutRecord => !!item) : [],
    customExercises: exercises(data.customExercises).filter((item) => item.id.startsWith('custom-')),
    routines: Array.isArray(data.routines) ? data.routines.slice(0, 100).map(routine).filter((item): item is WorkoutRoutine => !!item) : [],
    plannedWorkouts: Array.isArray(data.plannedWorkouts) ? data.plannedWorkouts.slice(0, 300).map(plannedWorkout).filter((item): item is PlannedWorkout => !!item) : [],
    reviewDecisions: object(data.reviewDecisions) ? Object.fromEntries(Object.entries(object(data.reviewDecisions)!).slice(0, 500).filter((entry): entry is [string, 'deferred' | 'dismissed' | 'accepted'] => entry[1] === 'deferred' || entry[1] === 'dismissed' || entry[1] === 'accepted')) : {},
    progressGoals: object(data.progressGoals) ? Object.fromEntries(Object.entries(object(data.progressGoals)!).slice(0, 200).filter((entry): entry is [string, number] => entry[0].length > 0 && entry[0].length <= 100 && typeof entry[1] === 'number' && Number.isFinite(entry[1]) && entry[1] > 0 && entry[1] <= 2000)) : {},
    bodyWeightEntries: bodyWeightEntries(data.bodyWeightEntries),
  };
}

export function encodeTrainingSnapshot(snapshot: TrainingSnapshot): string {
  return JSON.stringify({ version: STORAGE_VERSION, data: snapshot });
}
