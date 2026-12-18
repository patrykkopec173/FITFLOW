import type { TrainingSession, WeekDay } from '../types/fitness';

export const upperA: TrainingSession = {
  id: 'upper-a-2026-11-24',
  title: 'Upper A',
  type: 'Strength',
  focus: 'Upper body',
  durationMinutes: 55,
  status: 'scheduled',
  exercises: [
    { id: 'bench', name: 'Bench press', sets: 3, reps: '8' },
    { id: 'row', name: 'Chest-supported row', sets: 3, reps: '10' },
    { id: 'incline', name: 'Incline dumbbell press', sets: 3, reps: '10' },
    { id: 'lat', name: 'Lat pulldown', sets: 3, reps: '12' },
    { id: 'lateral', name: 'Lateral raise', sets: 3, reps: '15' },
    { id: 'triceps', name: 'Triceps pressdown', sets: 3, reps: '12' },
  ],
};

const lowerB: TrainingSession = {
  id: 'lower-b-2026-11-23',
  title: 'Lower B',
  type: 'Strength',
  focus: 'Lower body',
  durationMinutes: 50,
  status: 'completed',
  exercises: [
    { id: 'leg-press', name: 'Leg press', sets: 3, reps: '10' },
    { id: 'leg-curl', name: 'Seated leg curl', sets: 3, reps: '12' },
    { id: 'extension', name: 'Leg extension', sets: 3, reps: '12' },
  ],
};

const lowerA: TrainingSession = {
  id: 'lower-a-2026-11-26',
  title: 'Lower A',
  type: 'Strength',
  focus: 'Lower body',
  durationMinutes: 55,
  status: 'scheduled',
  exercises: [
    { id: 'squat', name: 'Goblet squat', sets: 3, reps: '10' },
    { id: 'press', name: 'Leg press', sets: 3, reps: '10' },
    { id: 'curl', name: 'Seated leg curl', sets: 3, reps: '12' },
  ],
};

/** Illustrative, internally consistent fixture — never presented as real user data. */
export const referenceWeek: WeekDay[] = [
  { day: 'Mon', date: 23, fullDay: 'Monday', session: lowerB },
  { day: 'Tue', date: 24, fullDay: 'Tuesday', session: upperA },
  { day: 'Wed', date: 25, fullDay: 'Wednesday' },
  { day: 'Thu', date: 26, fullDay: 'Thursday', session: lowerA },
  { day: 'Fri', date: 27, fullDay: 'Friday' },
  { day: 'Sat', date: 28, fullDay: 'Saturday' },
  { day: 'Sun', date: 29, fullDay: 'Sunday' },
];

export const completedSessions = referenceWeek.filter((day) => day.session?.status === 'completed').length;
export const plannedSessions = referenceWeek.filter((day) => Boolean(day.session)).length;
