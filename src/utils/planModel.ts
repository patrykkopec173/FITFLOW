import type { WorkoutRoutine, PlannedWorkout } from '../types/fitness';
import { addDays, dateKey, parseDateKey } from './calendar';

type Input = Omit<WorkoutRoutine, 'id'>;
type Options = { routineId?: string; scheduleDate?: string; repeatWeeks?: 1 | 4 | 8 | 12 };
type Result = { routines: WorkoutRoutine[]; plannedWorkouts: PlannedWorkout[]; routineId: string; dateKey?: string } | { error: string };
const makeId = (prefix: string): string => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

/** Save a reusable routine and, optionally, a frozen scheduled occurrence. */
export function savePlanModel(routines: WorkoutRoutine[], plannedWorkouts: PlannedWorkout[], input: Input, options: Options = {}, idFactory = makeId): Result {
  const title = input.title.trim();
  if (title.length < 3 || input.exercises.length === 0) return { error: 'Add a routine name and at least one exercise.' };
  if (!Number.isInteger(input.durationMinutes) || input.durationMinutes < 15 || input.durationMinutes > 180) return { error: 'Choose a realistic workout duration.' };
  if (input.exercises.some((exercise) => !Number.isInteger(exercise.sets) || exercise.sets < 1 || exercise.sets > 10 || !Number.isInteger(Number(exercise.reps)) || Number(exercise.reps) < 1 || Number(exercise.reps) > 100)) return { error: 'Review the sets and reps for each exercise.' };
  if (new Set(input.exercises.map((item) => item.id)).size !== input.exercises.length) return { error: 'A routine cannot contain the same exercise twice.' };
  if (routines.some((item) => item.title.trim().toLowerCase() === title.toLowerCase() && item.id !== options.routineId)) return { error: 'A routine with that name already exists.' };
  if (options.routineId && !routines.some((item) => item.id === options.routineId)) return { error: 'That saved routine is no longer available.' };
  const weeks = options.repeatWeeks ?? 1;
  if (![1, 4, 8, 12].includes(weeks) || (weeks > 1 && !options.scheduleDate)) return { error: 'Choose a supported repeat period and a starting date.' };
  const starting = options.scheduleDate ? parseDateKey(options.scheduleDate) : null;
  if (options.scheduleDate && !starting) return { error: 'Choose a valid starting date.' };
  const dates = starting ? Array.from({ length: weeks }, (_, index) => dateKey(addDays(starting, index * 7))) : [];
  if (dates.some((key) => !parseDateKey(key))) return { error: 'That repeat schedule extends outside the supported calendar.' };
  const unavailable = dates.filter((key) => plannedWorkouts.some((item) => item.dateKey === key));
  if (unavailable.length) return { error: `A workout is already saved on ${unavailable.join(', ')}. Choose another date or repeat period.` };

  const routineId = options.routineId ?? idFactory('routine');
  const saved: WorkoutRoutine = {
    id: routineId, title, focus: input.focus.trim() || 'Strength', durationMinutes: input.durationMinutes,
    exercises: input.exercises.map((item) => ({ ...item })),
  };
  const nextRoutines = options.routineId ? routines.map((item) => item.id === routineId ? saved : item) : [...routines, saved];
  if (!options.scheduleDate) return { routines: nextRoutines, plannedWorkouts, routineId };
  const seriesId = weeks > 1 ? idFactory('series') : undefined;
  const occurrences: PlannedWorkout[] = dates.map((key) => ({
    dateKey: key, routineId, ...(seriesId ? { seriesId } : {}),
    session: {
      id: idFactory('planned'), title, focus: saved.focus, type: 'Strength', durationMinutes: saved.durationMinutes,
      status: 'scheduled', exercises: saved.exercises.map((item) => ({ ...item })),
    },
  }));
  return { routines: nextRoutines, plannedWorkouts: [...plannedWorkouts, ...occurrences], routineId, dateKey: options.scheduleDate };
}

/** Remove only scheduled occurrences, leaving completed records untouched. */
export function removeScheduledOccurrences(plannedWorkouts: PlannedWorkout[], options: {
  dateKey: string; scope: 'single' | 'remaining'; protectedSessionIds?: string[];
}): { plannedWorkouts: PlannedWorkout[]; removedCount: number } | { error: string } {
  const selected = plannedWorkouts.find((item) => item.dateKey === options.dateKey);
  if (!selected) return { error: 'There is no saved workout on this date.' };
  if (options.scope === 'remaining' && !selected.seriesId) return { error: 'This session is not part of a repeating schedule.' };
  const protectedIds = new Set(options.protectedSessionIds ?? []);
  const candidates = plannedWorkouts.filter((item) => options.scope === 'single'
    ? item.dateKey === selected.dateKey
    : item.seriesId === selected.seriesId && item.dateKey >= selected.dateKey);
  const removable = candidates.filter((item) => item.session.status !== 'completed' && !protectedIds.has(item.session.id));
  if (!removable.length) return { error: 'This workout already has a record or an unfinished session. It cannot be removed.' };
  const remove = new Set(removable.map((item) => item.session.id));
  return { plannedWorkouts: plannedWorkouts.filter((item) => !remove.has(item.session.id)), removedCount: removable.length };
}

/** Apply one explicit rep-target approval to the reusable source only. */
export function applyApprovedRepChange(routines: WorkoutRoutine[], options: {
  routineId: string; exerciseId: string; expectedReps: number; requestedReps: number;
}): { routines: WorkoutRoutine[] } | { error: string } {
  const routine = routines.find((item) => item.id === options.routineId);
  const exercise = routine?.exercises.find((item) => item.id === options.exerciseId);
  if (!routine || !exercise) return { error: 'The routine or exercise is no longer available.' };
  if (Number(exercise.reps) !== options.expectedReps) return { error: 'This target changed since the suggestion was created. Review your routine before editing.' };
  if (!Number.isInteger(options.requestedReps) || options.requestedReps < 1 || options.requestedReps > 100) return { error: 'Choose a whole-number target between 1 and 100 reps.' };
  if (options.requestedReps === options.expectedReps) return { error: 'The new target is the same as the current one.' };
  return { routines: routines.map((item) => item.id === options.routineId ? {
    ...item, exercises: item.exercises.map((entry) => entry.id === options.exerciseId ? { ...entry, reps: String(options.requestedReps) } : entry),
  } : item) };
}
