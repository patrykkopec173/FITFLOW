export type SessionStatus = 'scheduled' | 'completed';

export type Exercise = {
  id: string;
  name: string;
  sets: number;
  reps: string;
  muscles?: string[];
  equipment?: string;
  liftType?: 'Compound' | 'Isolation';
  movement?: string;
};

export type TrainingSession = {
  id: string;
  title: string;
  type: 'Strength';
  focus: string;
  durationMinutes: number;
  status: SessionStatus;
  exercises: Exercise[];
};

export type WorkoutRoutine = Pick<TrainingSession, 'title' | 'focus' | 'durationMinutes' | 'exercises'> & { id: string };
export type PlannedWorkout = { dateKey: string; routineId: string; session: TrainingSession; seriesId?: string };

export type WeekDay = {
  day: string;
  date: number;
  fullDay: string;
  session?: TrainingSession;
};
