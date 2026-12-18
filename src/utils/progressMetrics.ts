import type { WorkoutRecord } from '../state/TrainingContext';
import type { PlannedWorkout, WorkoutRoutine } from '../types/fitness';
import { addDays, dateKey, monthNames, moveMonth, parseDateKey, startOfWeek, type CalendarDate } from './calendar';

export type ProgressPreset = '4w' | '12w' | '6m' | 'custom';
export type ProgressRange = { start: string; end: string };
export type ExerciseChoice = { id: string; name: string };
export type PerformancePoint = { sessionId: string; sessionTitle: string; completedAt: string; day: string; value: number };
export type ExerciseTrend = { metric: 'weight' | 'reps'; points: PerformancePoint[] };
export type ActivityBucket = { key: string; label: string; count: number };
export type BodyWeightEntry = { day: string; kg: number };
export type WorkoutChoice = { id: string; title: string };
export type WorkoutPerformancePoint = PerformancePoint & { volume: number; completedSets: number };

const titleKey = (title: string): string => `title:${title.trim().toLocaleLowerCase() || 'untitled'}`;

/** Link recurring calendar occurrences by routine, without conflating identically named routines. */
function workoutIdentity(record: WorkoutRecord, planned: PlannedWorkout[]): string {
  const scheduled = planned.find((item) => item.session.id === record.sessionId);
  return scheduled ? `routine:${scheduled.routineId}` : titleKey(record.sessionTitle);
}

function measuredSets(record: WorkoutRecord): { volume: number; completedSets: number } {
  let volume = 0;
  let completedSets = 0;
  for (const exercise of record.exercises) {
    for (const set of record.logs[exercise.id] ?? []) {
      const reps = Number(set.reps);
      const weight = Number(set.weight);
      if (!set.done || !Number.isInteger(reps) || reps <= 0 || reps > 1000) continue;
      completedSets++;
      if (Number.isFinite(weight) && weight > 0) volume += weight * reps;
    }
  }
  return { completedSets, volume: Math.round(volume * 100) / 100 };
}

export function availableWorkouts(records: WorkoutRecord[], planned: PlannedWorkout[], routines: WorkoutRoutine[]): WorkoutChoice[] {
  const choices = new Map<string, WorkoutChoice>();
  for (const record of [...records].sort((a, b) => b.completedAt.localeCompare(a.completedAt))) {
    if (!measuredSets(record).completedSets) continue;
    const id = workoutIdentity(record, planned);
    const routineId = id.startsWith('routine:') ? id.slice(8) : '';
    choices.set(id, choices.get(id) ?? { id, title: routines.find((item) => item.id === routineId)?.title || record.sessionTitle.trim() || 'Untitled workout' });
  }
  return [...choices.values()];
}

/** One observed point per completed session, using only validated finished sets. */
export function workoutTrend(records: WorkoutRecord[], planned: PlannedWorkout[], choiceId: string, range: ProgressRange): WorkoutPerformancePoint[] {
  return completedInRange(records, range)
    .filter((record) => workoutIdentity(record, planned) === choiceId)
    .flatMap((record) => {
      const measured = measuredSets(record);
      if (!measured.completedSets) return [];
      return [{ sessionId: record.sessionId, sessionTitle: record.sessionTitle, day: completedDay(record), completedAt: record.completedAt, value: measured.volume, ...measured }];
    })
    .sort((a, b) => a.completedAt.localeCompare(b.completedAt));
}

export function bodyWeightInRange(entries: BodyWeightEntry[], range: ProgressRange): BodyWeightEntry[] {
  return entries.filter((item) => item.day >= range.start && item.day <= range.end).sort((a, b) => a.day.localeCompare(b.day));
}

export function validateBodyWeightEntry(day: string, kg: number, today: string): string | null {
  if (!parseDateKey(day)) return 'Enter a real date in YYYY-MM-DD format.';
  if (day > today) return 'You cannot log a future body-weight reading.';
  if (!Number.isFinite(kg) || kg < 10 || kg > 500) return 'Enter a weight between 10 and 500 kg.';
  return null;
}

/** Dates in the Progress tab use the user's local calendar day, including near midnight. */
export function completedDay(record: WorkoutRecord): string {
  const when = new Date(record.completedAt);
  return Number.isFinite(when.getTime())
    ? dateKey({ year: when.getFullYear(), month: when.getMonth(), day: when.getDate() }) : '';
}

export function presetRange(preset: Exclude<ProgressPreset, 'custom'>, today: CalendarDate): ProgressRange {
  const end = dateKey(today);
  if (preset === '6m') return { start: dateKey(moveMonth(today, -6)), end };
  return { start: dateKey(addDays(today, preset === '4w' ? -27 : -83)), end };
}

export function validateProgressRange(start: string, end: string, today: string): string | null {
  const a = parseDateKey(start);
  const b = parseDateKey(end);
  const now = parseDateKey(today);
  if (!a || !b || !now) return 'Enter both dates as YYYY-MM-DD.';
  if (start > end) return 'The start date must be before or equal to the end date.';
  if (end > today) return 'Progress can only include today and earlier dates.';
  const days = Math.round((Date.UTC(b.year, b.month, b.day) - Date.UTC(a.year, a.month, a.day)) / 86400000);
  if (days > 366) return 'Choose a range of no more than one year.';
  return null;
}

export function completedInRange(records: WorkoutRecord[], range: ProgressRange): WorkoutRecord[] {
  const seen = new Set<string>();
  return records.filter((record) => {
    const day = completedDay(record);
    if (day < range.start || day > range.end || seen.has(record.sessionId)) return false;
    seen.add(record.sessionId);
    return true;
  });
}

export function availableExercises(records: WorkoutRecord[]): ExerciseChoice[] {
  const choices = new Map<string, ExerciseChoice>();
  for (const record of [...records].sort((a, b) => b.completedAt.localeCompare(a.completedAt))) {
    for (const exercise of record.exercises) {
      if (!choices.has(exercise.id) && (record.logs[exercise.id] ?? []).some((set) => set.done && Number(set.reps) > 0)) {
        choices.set(exercise.id, { id: exercise.id, name: exercise.name });
      }
    }
  }
  return [...choices.values()];
}

/** A session contributes one observed maximum. Weighted and bodyweight reps are not mixed. */
export function exerciseTrend(records: WorkoutRecord[], exerciseId: string, range: ProgressRange): ExerciseTrend {
  const weighted = records.some((record) => (record.logs[exerciseId] ?? []).some((set) => set.done && Number(set.weight) > 0 && Number(set.reps) > 0));
  const metric: ExerciseTrend['metric'] = weighted ? 'weight' : 'reps';
  const points = completedInRange(records, range).flatMap((record) => {
    const values = (record.logs[exerciseId] ?? []).filter((set) => set.done).map((set) => {
      const reps = Number(set.reps);
      const weight = Number(set.weight);
      if (!Number.isInteger(reps) || reps <= 0) return null;
      if (weighted) return Number.isFinite(weight) && weight > 0 ? weight : null;
      return reps;
    }).filter((value): value is number => value !== null);
    if (!values.length) return [];
    return [{ sessionId: record.sessionId, sessionTitle: record.sessionTitle, completedAt: record.completedAt, day: completedDay(record), value: Math.max(...values) }];
  }).sort((a, b) => a.completedAt.localeCompare(b.completedAt));
  return { metric, points };
}

export function previousEqualRange(range: ProgressRange): ProgressRange {
  const start = parseDateKey(range.start)!;
  const end = parseDateKey(range.end)!;
  const days = Math.round((Date.UTC(end.year, end.month, end.day) - Date.UTC(start.year, start.month, start.day)) / 86400000) + 1;
  return { start: dateKey(addDays(start, -days)), end: dateKey(addDays(start, -1)) };
}

export function consistencySummary(records: WorkoutRecord[], planned: PlannedWorkout[], range: ProgressRange) {
  const completed = completedInRange(records, range);
  const days = new Set(completed.map(completedDay));
  const previous = completedInRange(records, previousEqualRange(range));
  const scheduled = planned.filter((item) => item.dateKey >= range.start && item.dateKey <= range.end);
  const ids = new Set(completed.map((record) => record.sessionId));
  return {
    completedSessions: completed.length,
    activeDays: days.size,
    previousSessions: previous.length,
    plannedSessions: scheduled.length,
    completedPlanned: scheduled.filter((item) => ids.has(item.session.id)).length,
  };
}

export function activityBuckets(records: WorkoutRecord[], range: ProgressRange): { unit: 'week' | 'month'; buckets: ActivityBucket[] } {
  const start = parseDateKey(range.start)!;
  const end = parseDateKey(range.end)!;
  const selected = completedInRange(records, range);
  const spanDays = Math.round((Date.UTC(end.year, end.month, end.day) - Date.UTC(start.year, start.month, start.day)) / 86400000);
  const monthMode = spanDays > 100;
  const bucketDates: CalendarDate[] = [];
  if (monthMode) {
    for (let date = { ...start, day: 1 }; dateKey(date) <= range.end; date = moveMonth(date, 1)) bucketDates.push(date);
  } else {
    for (let date = startOfWeek(start); dateKey(date) <= range.end; date = addDays(date, 7)) bucketDates.push(date);
  }
  const buckets = bucketDates.map((date) => {
    const key = dateKey(date);
    const label = monthMode ? `${monthNames[date.month].slice(0, 3)} ${date.year}` : `${date.day} ${monthNames[date.month].slice(0, 3)}`;
    const count = selected.filter((record) => {
      const day = completedDay(record);
      const rowDate = parseDateKey(day);
      return rowDate && (monthMode ? rowDate.year === date.year && rowDate.month === date.month : day >= key && day < dateKey(addDays(date, 7)));
    }).length;
    return { key, label, count };
  });
  return { unit: monthMode ? 'month' : 'week', buckets };
}
