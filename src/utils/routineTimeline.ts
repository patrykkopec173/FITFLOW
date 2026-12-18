import type { PlannedWorkout } from '../types/fitness';
import type { WorkoutRecord, WorkoutDraft } from '../state/TrainingContext';

export type RoutineOccurrence = {
  dateKey: string;
  sessionId: string;
  status: 'completed' | 'in-progress' | 'not-logged' | 'scheduled';
  description: string;
};
export type RoutineTimeline = { past: RoutineOccurrence[]; upcoming: RoutineOccurrence[]; completedCount: number };

/** A truthful routine timeline derived solely from this user's scheduled occurrences and logged records. */
export function buildRoutineTimeline(
  routineId: string,
  planned: PlannedWorkout[],
  records: WorkoutRecord[],
  today: string,
  draft: WorkoutDraft | null = null,
): RoutineTimeline {
  const history = new Map(records.map((record) => [record.sessionId, record]));
  const past: RoutineOccurrence[] = [];
  const upcoming: RoutineOccurrence[] = [];
  let completedCount = 0;

  for (const occurrence of planned.filter((item) => item.routineId === routineId)) {
    const record = history.get(occurrence.session.id);
    const active = !record && draft?.sessionId === occurrence.session.id;
    const completedSets = record
      ? Object.values(record.logs).reduce((total, sets) => total + sets.filter((set) => set.done).length, 0)
      : 0;
    const status: RoutineOccurrence['status'] = record ? 'completed' : active ? 'in-progress' : occurrence.dateKey < today ? 'not-logged' : 'scheduled';
    if (record) completedCount++;
    const exerciseCount = occurrence.session.exercises.length;
    const description = record
      ? `${completedSets} set${completedSets === 1 ? '' : 's'} logged${record.gym ? ` · ${record.gym}` : ''}`
      : active ? 'Unfinished workout · Resume available'
        : status === 'not-logged' ? 'No completed workout recorded'
          : `${exerciseCount} exercise${exerciseCount === 1 ? '' : 's'} · about ${occurrence.session.durationMinutes} min`;
    const entry: RoutineOccurrence = { dateKey: occurrence.dateKey, sessionId: occurrence.session.id, status, description };
    if (status === 'completed' || status === 'not-logged' || (status === 'in-progress' && occurrence.dateKey < today)) past.push(entry);
    else upcoming.push(entry);
  }
  past.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  upcoming.sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  return { past, upcoming, completedCount };
}
