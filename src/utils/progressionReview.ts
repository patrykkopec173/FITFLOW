import type { WorkoutRecord } from '../state/TrainingContext';
import type { WorkoutRoutine } from '../types/fitness';

export type RepProposal = {
  exerciseId: string;
  exerciseName: string;
  currentReps: number;
  proposedReps: number;
  evidence: string;
  rationale: string;
};
export type ExerciseObservation = { exerciseId: string; name: string; current: string; previous: string | null };
export type ProgressionReview = {
  observations: ExerciseObservation[];
  proposal: RepProposal | null;
  explanation: string;
  question: string;
};

const doneSets = (record: WorkoutRecord, id: string) => (record.logs[id] ?? []).filter((set) => set.done);
const completedCount = (record: WorkoutRecord, id: string) => doneSets(record, id).length;
const metTarget = (record: WorkoutRecord, id: string, sets: number, reps: number) => {
  const logged = doneSets(record, id);
  return logged.length >= sets && logged.slice(0, sets).every((set) => {
    const count = Number(set.reps);
    return Number.isInteger(count) && count >= reps;
  });
};

/**
 * A deliberately limited pattern check. This is not a coach, injury screen, or
 * AI model. It produces at most one small, fully reviewable change suggestion.
 */
export function buildProgressionReview(record: WorkoutRecord, history: WorkoutRecord[], routine?: WorkoutRoutine): ProgressionReview {
  const previous = history
    .filter((item) => item.sessionId !== record.sessionId && item.completedAt < record.completedAt)
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt));

  const observations = record.exercises.map((exercise) => {
    const prior = previous.find((entry) => completedCount(entry, exercise.id) > 0);
    return {
      exerciseId: exercise.id,
      name: exercise.name,
      current: `${completedCount(record, exercise.id)} of ${exercise.sets} sets logged`,
      previous: prior ? `${completedCount(prior, exercise.id)} sets in previous recorded session` : null,
    };
  });

  const concerns = /\b(pain|injur(?:y|ed)|dizz(?:y|iness)|faint|sharp discomfort)\b/i.test(record.reflection);
  if (concerns) return {
    observations, proposal: null,
    explanation: 'Your reflection mentions a possible health concern. A training adjustment cannot be inferred safely from a short log.',
    question: 'Would you like to add context for your next review? Consider qualified guidance if you are dealing with pain or injury.',
  };
  if (record.difficulty === 'Hard') return {
    observations, proposal: null,
    explanation: 'You marked this workout as hard. The app will not suggest increasing its targets based on that check-in.',
    question: 'Was the difficulty mainly due to the load, recovery, time available, or something else?',
  };
  if (!routine) return {
    observations, proposal: null,
    explanation: 'This workout has no linked editable routine. Your log is saved, but there is no reusable plan to update.',
    question: 'Would you prefer to keep tracking this workout or create a reusable routine for future sessions?',
  };

  for (const exercise of routine.exercises) {
    const target = Number(exercise.reps);
    if (!Number.isInteger(target) || target < 1 || target >= 20) continue;
    const logged = record.exercises.find((item) => item.id === exercise.id);
    if (!logged || !metTarget(record, exercise.id, logged.sets, target)) continue;
    const prior = previous.find((entry) => entry.exercises.some((item) => item.id === exercise.id));
    if (!prior || !metTarget(prior, exercise.id, logged.sets, target)) continue;
    if (record.difficulty !== 'Easy' && record.difficulty !== 'About right') continue;
    return {
      observations,
      proposal: {
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        currentReps: target,
        proposedReps: target + 1,
        evidence: `You recorded at least ${logged.sets} sets of ${target} reps in two separate sessions. Your latest difficulty check-in was “${record.difficulty}”.`,
        rationale: 'One additional target rep is a small, optional way to test progression. The logs cannot confirm technique, effort, recovery or whether this change suits you.',
      },
      explanation: 'One possible next-session adjustment is ready for your review. Nothing changes until you accept it.',
      question: 'Does this match how the exercise felt? You can edit, dismiss or defer the suggestion.',
    };
  }

  return {
    observations, proposal: null,
    explanation: previous.length
      ? 'There is not enough consistent logged performance to justify changing target reps. Keeping the routine unchanged is a reasonable option.'
      : 'This is your first recorded session. A single workout is not enough evidence to recommend changing target reps.',
    question: 'Would you like to note anything about effort, equipment or time before your next session?',
  };
}
