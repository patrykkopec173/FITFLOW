import { createContext, useContext, useEffect, useMemo, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePin } from './PinContext';
import { scopedStorageKey } from '../utils/deviceProfiles';
import type { Exercise, TrainingSession, SessionStatus, WorkoutRoutine, PlannedWorkout } from '../types/fitness';
import { dateKey, sessionForDate, systemToday, type CalendarDate } from '../utils/calendar';
import { referenceWeek } from '../data/home';
import { applyApprovedRepChange, removeScheduledOccurrences, savePlanModel } from '../utils/planModel';
import { colors, spacing } from '../design/tokens';
import { TRAINING_STORAGE_KEY, decodeTrainingSnapshot, encodeTrainingSnapshot } from '../utils/trainingStorage';
import { validateBodyWeightEntry, type BodyWeightEntry } from '../utils/progressMetrics';

export type NewExercise = Pick<Exercise, 'name' | 'muscles' | 'equipment' | 'liftType' | 'movement' | 'sets' | 'reps'>;

export type SetLog = { weight: string; reps: string; done: boolean };
export type WorkoutLogs = Record<string, SetLog[]>;
export type WorkoutDraft = {
  sessionId: string;
  phase: 'overview' | 'active' | 'finished';
  currentId: string;
  logs: WorkoutLogs;
  elapsed: number;
  restSeconds: number;
  restMode: 'Auto' | 'Manual';
  restRunning: boolean;
  notes: Record<string, string>;
  gym: string;
  reflection: string;
  difficulty: string | null;
  savedAt: number;
};
export type WorkoutRecord = {
  sessionId: string;
  sessionTitle: string;
  completedAt: string;
  exercises: Exercise[];
  logs: WorkoutLogs;
  notes: Record<string, string>;
  gym: string;
  reflection: string;
  difficulty: string | null;
};

type TrainingState = {
  getSession: (session: TrainingSession) => TrainingSession;
  getSessionForDate: (date: CalendarDate) => TrainingSession | undefined;
  getSessionById: (sessionId: string) => TrainingSession | undefined;
  routines: WorkoutRoutine[];
  plannedWorkouts: PlannedWorkout[];
  saveRoutine: (input: Omit<WorkoutRoutine, 'id'>, options?: { routineId?: string; scheduleDate?: string; repeatWeeks?: 1 | 4 | 8 | 12 }) => { routineId: string; dateKey?: string } | { error: string };
  removeScheduledWorkouts: (dateKey: string, scope: 'single' | 'remaining') => { removedCount: number } | { error: string };
  addExercise: (session: TrainingSession, exercise: Exercise) => void;
  removeExercise: (session: TrainingSession, exerciseId: string) => void;
  replaceExercise: (session: TrainingSession, oldId: string, replacement: Exercise) => void;
  replaceSessionExercises: (session: TrainingSession, exercises: Exercise[]) => void;
  appendSessionExercises: (session: TrainingSession, exercises: Exercise[]) => void;
  customExercises: Exercise[];
  createCustomExercise: (exercise: NewExercise) => Exercise;
  markComplete: (sessionId: string) => void;
  draft: WorkoutDraft | null;
  setDraft: Dispatch<SetStateAction<WorkoutDraft | null>>;
  records: WorkoutRecord[];
  saveRecord: (record: WorkoutRecord) => void;
  updateRecordReflection: (sessionId: string, reflection: string) => void;
  reviewDecisions: Record<string, 'deferred' | 'dismissed' | 'accepted'>;
  setReviewDecision: (sessionId: string, decision: 'deferred' | 'dismissed' | 'accepted') => void;
  progressGoals: Record<string, number>;
  setProgressGoal: (exerciseId: string, targetKg: number | null) => { ok: true } | { error: string };
  bodyWeightEntries: BodyWeightEntry[];
  saveBodyWeight: (day: string, kg: number) => { ok: true } | { error: string };
  removeBodyWeight: (day: string) => void;
  approveRepTarget: (options: { routineId: string; exerciseId: string; expectedReps: number; requestedReps: number; sessionId: string }) => { ok: true } | { error: string };
  progressionFor: (exerciseId: string) => string[];
  storageWarning: string | null;
};

const Context = createContext<TrainingState | null>(null);

export function TrainingProvider({ children }: { children: ReactNode }) {
  const { scopeId } = usePin();
  const [exerciseOverrides, setExerciseOverrides] = useState<Record<string, Exercise[]>>({});
  const [statusOverrides, setStatusOverrides] = useState<Record<string, SessionStatus>>({});
  const [draft, setDraft] = useState<WorkoutDraft | null>(null);
  const [records, setRecords] = useState<WorkoutRecord[]>([]);
  const [customExercises, setCustomExercises] = useState<Exercise[]>([]);
  const [routines, setRoutines] = useState<WorkoutRoutine[]>([]);
  const [plannedWorkouts, setPlannedWorkouts] = useState<PlannedWorkout[]>([]);
  const [reviewDecisions, setReviewDecisions] = useState<Record<string, 'deferred' | 'dismissed' | 'accepted'>>({});
  const [progressGoals, setProgressGoals] = useState<Record<string, number>>({});
  const [bodyWeightEntries, setBodyWeightEntries] = useState<BodyWeightEntry[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [storageWritable, setStorageWritable] = useState(false);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const pendingWrites = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let active = true;
    const restore = async () => {
      try {
        const raw = await AsyncStorage.getItem(scopedStorageKey(TRAINING_STORAGE_KEY, scopeId));
        const saved = decodeTrainingSnapshot(raw);
        if (!active) return;
        setExerciseOverrides(saved.exerciseOverrides);
        setStatusOverrides(saved.statusOverrides);
        setDraft(saved.draft);
        setRecords(saved.records);
        setCustomExercises(saved.customExercises);
        setRoutines(saved.routines);
        setPlannedWorkouts(saved.plannedWorkouts);
        setReviewDecisions(saved.reviewDecisions);
        setProgressGoals(saved.progressGoals);
        setBodyWeightEntries(saved.bodyWeightEntries);
        setStorageWritable(true);
      } catch {
        // Never overwrite unreadable data. The user can still inspect the app,
        // but sees an explicit warning that changes cannot be saved.
        if (active) setStorageWarning('Saved training data could not be opened. Your previous data was not overwritten; new changes may not be saved.');
      } finally {
        if (active) setStorageReady(true);
      }
    };
    void restore();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!storageReady || !storageWritable) return;
    const encoded = encodeTrainingSnapshot({ exerciseOverrides, statusOverrides, draft, records, customExercises, routines, plannedWorkouts, reviewDecisions, progressGoals, bodyWeightEntries });
    // Serialize writes so an older, slower save cannot replace a newer edit.
    pendingWrites.current = pendingWrites.current.catch(() => {}).then(async () => {
      await AsyncStorage.setItem(scopedStorageKey(TRAINING_STORAGE_KEY, scopeId), encoded);
      setStorageWarning(null);
    }).catch(() => {
      setStorageWarning('Changes are not saving on this device. Check available storage before relying on your workout history.');
    });
  }, [storageReady, storageWritable, exerciseOverrides, statusOverrides, draft, records, customExercises, routines, plannedWorkouts, reviewDecisions, progressGoals, bodyWeightEntries]);

  const getExercises = (session: TrainingSession): Exercise[] => exerciseOverrides[session.id] ?? session.exercises;
  const updateExercises = (session: TrainingSession, update: (current: Exercise[]) => Exercise[]) => {
    setExerciseOverrides((current) => ({ ...current, [session.id]: update(current[session.id] ?? session.exercises) }));
  };

  const value = useMemo<TrainingState>(() => ({
    getSession: (session) => ({ ...session, exercises: getExercises(session), status: statusOverrides[session.id] ?? session.status }),
    getSessionForDate: (date) => {
      const source = plannedWorkouts.find((entry) => entry.dateKey === dateKey(date))?.session ?? sessionForDate(date);
      return source ? { ...source, exercises: getExercises(source), status: statusOverrides[source.id] ?? source.status } : undefined;
    },
    getSessionById: (sessionId) => {
      const source = plannedWorkouts.find((entry) => entry.session.id === sessionId)?.session ?? referenceWeek.find((day) => day.session?.id === sessionId)?.session;
      return source ? { ...source, exercises: getExercises(source), status: statusOverrides[source.id] ?? source.status } : undefined;
    },
    routines,
    plannedWorkouts,
    saveRoutine: (input, options = {}) => {
      const result = savePlanModel(routines, plannedWorkouts, input, options);
      if ('error' in result) return result;
      setRoutines(result.routines);
      setPlannedWorkouts(result.plannedWorkouts);
      return { routineId: result.routineId, dateKey: result.dateKey };
    },
    removeScheduledWorkouts: (key, scope) => {
      const protectedSessionIds = [...records.map((item) => item.sessionId), ...Object.entries(statusOverrides).filter(([, status]) => status === 'completed').map(([id]) => id), ...(draft ? [draft.sessionId] : [])];
      const result = removeScheduledOccurrences(plannedWorkouts, { dateKey: key, scope, protectedSessionIds });
      if ('error' in result) return result;
      setPlannedWorkouts(result.plannedWorkouts);
      return { removedCount: result.removedCount };
    },
    addExercise: (session, exercise) => updateExercises(session, (current) => current.some((item) => item.id === exercise.id) ? current : [...current, { ...exercise }]),
    removeExercise: (session, exerciseId) => updateExercises(session, (current) => current.filter((item) => item.id !== exerciseId)),
    replaceExercise: (session, oldId, replacement) => updateExercises(session, (current) => current.map((item) => item.id === oldId ? { ...replacement } : item).filter((item, index, all) => all.findIndex((first) => first.id === item.id) === index)),
    replaceSessionExercises: (session, exercises) => updateExercises(session, () => exercises.map((exercise) => ({ ...exercise }))),
    appendSessionExercises: (session, exercises) => updateExercises(session, (current) => [...current, ...exercises.filter((exercise) => !current.some((item) => item.id === exercise.id)).map((exercise) => ({ ...exercise }))]),
    customExercises,
    createCustomExercise: (input) => {
      const created: Exercise = { ...input, id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}` };
      setCustomExercises((current) => [...current, created]);
      return created;
    },
    markComplete: (sessionId) => setStatusOverrides((current) => ({ ...current, [sessionId]: 'completed' })),
    draft,
    setDraft,
    records,
    saveRecord: (record) => setRecords((existing) => [record, ...existing.filter((item) => item.sessionId !== record.sessionId)]),
    updateRecordReflection: (sessionId, reflection) => setRecords((existing) => existing.map((record) => record.sessionId === sessionId ? { ...record, reflection: reflection.trim() } : record)),
    reviewDecisions,
    setReviewDecision: (sessionId, decision) => setReviewDecisions((existing) => ({ ...existing, [sessionId]: decision })),
    progressGoals,
    bodyWeightEntries,
    saveBodyWeight: (day, kg) => {
      const error = validateBodyWeightEntry(day, kg, dateKey(systemToday()));
      if (error) return { error };
      setBodyWeightEntries((current) => [...current.filter((entry) => entry.day !== day), { day, kg }].sort((a, b) => a.day.localeCompare(b.day)));
      return { ok: true };
    },
    removeBodyWeight: (day) => setBodyWeightEntries((current) => current.filter((entry) => entry.day !== day)),
    setProgressGoal: (exerciseId, targetKg) => {
      if (!exerciseId || exerciseId.length > 100) return { error: 'Select an exercise before setting a goal.' };
      if (targetKg !== null && (!Number.isFinite(targetKg) || targetKg <= 0 || targetKg > 2000)) return { error: 'Choose a target between 0 and 2,000 kg.' };
      setProgressGoals((current) => {
        if (targetKg !== null) return { ...current, [exerciseId]: targetKg };
        const next = { ...current };
        delete next[exerciseId];
        return next;
      });
      return { ok: true };
    },
    approveRepTarget: ({ routineId, exerciseId, expectedReps, requestedReps, sessionId }) => {
      if (reviewDecisions[sessionId] === 'accepted') return { error: 'You already applied a change from this review.' };
      const result = applyApprovedRepChange(routines, { routineId, exerciseId, expectedReps, requestedReps });
      if ('error' in result) return result;
      setRoutines(result.routines);
      setReviewDecisions((existing) => ({ ...existing, [sessionId]: 'accepted' }));
      return { ok: true };
    },
    progressionFor: (exerciseId) => records.flatMap((record) => {
      const done = (record.logs[exerciseId] ?? []).filter((set) => set.done);
      return done.length ? [`${new Date(record.completedAt).toLocaleDateString()} · ${record.sessionTitle} · ${done.map((set) => `${set.weight ? `${set.weight} kg` : 'bodyweight'} × ${set.reps}`).join(', ')}`] : [];
    }),
    storageWarning,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [exerciseOverrides, statusOverrides, draft, records, customExercises, routines, plannedWorkouts, reviewDecisions, progressGoals, bodyWeightEntries, storageWarning]);

  if (!storageReady) return <View style={styles.loading} accessibilityLabel="Restoring saved workouts"><ActivityIndicator size="small" color={colors.atlantic} /><Text style={styles.loadingText}>Opening your training…</Text></View>;

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.x4, backgroundColor: colors.canvas },
  loadingText: { fontSize: 16, color: colors.ink },
});

export function useTraining(): TrainingState {
  const context = useContext(Context);
  if (!context) throw new Error('TrainingProvider missing');
  return context;
}
