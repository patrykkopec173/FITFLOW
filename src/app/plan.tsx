import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Ionicons from '../components/AppIcon';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '../components/AppText';
import { ExerciseManagementSheet } from '../components/ExerciseManagementSheet';
import { MonthCalendar } from '../components/MonthCalendar';
import { WorkoutRequestSheet } from '../components/WorkoutRequestSheet';
import { colors, layout, radius, spacing } from '../design/tokens';
import { useTraining } from '../state/TrainingContext';
import { addDays, dateKey, fullDate, parseDateKey, systemToday, type CalendarDate } from '../utils/calendar';
import type { Exercise, TrainingSession } from '../types/fitness';

type Path = 'choose' | 'schedule-first' | 'workout-first';
type Target = { sets?: string; reps?: string };

export default function PlanBuilderScreen() {
  const { width } = useWindowDimensions();
  const { routineId, date, mode, fromSessionId } = useLocalSearchParams<{ routineId?: string; date?: string; mode?: string; fromSessionId?: string }>();
  const training = useTraining();
  const editing = training.routines.find((item) => item.id === routineId);
  const sourceRecord = fromSessionId ? training.records.find((item) => item.sessionId === fromSessionId) : undefined;
  const sourceSession = fromSessionId ? training.getSessionById(fromSessionId) : undefined;
  const initialDate = parseDateKey(date ?? '') ?? systemToday();
  const [path, setPath] = useState<Path>(mode === 'schedule-first' ? 'schedule-first' : editing || sourceRecord ? 'workout-first' : 'choose');
  const [title, setTitle] = useState(editing?.title ?? sourceRecord?.sessionTitle ?? '');
  const [focus, setFocus] = useState(editing?.focus ?? sourceSession?.focus ?? '');
  const [duration, setDuration] = useState(editing?.durationMinutes ?? sourceSession?.durationMinutes ?? 45);
  const [exercises, setExercises] = useState<Exercise[]>(editing?.exercises.map((item) => ({ ...item })) ?? sourceRecord?.exercises.map((item) => ({ ...item })) ?? []);
  const [targets, setTargets] = useState<Record<string, Target>>({});
  const [calendarDate, setCalendarDate] = useState<CalendarDate>(initialDate);
  const [scheduleEnabled, setScheduleEnabled] = useState(mode === 'schedule-first' || !!date);
  const [repeatWeeks, setRepeatWeeks] = useState<1 | 4 | 8 | 12>(1);
  const [exercisePickerOpen, setExercisePickerOpen] = useState(false);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [exitPrompt, setExitPrompt] = useState(false);
  const [error, setError] = useState('');

  const draftSession: TrainingSession = {
    id: 'new-plan-preview', title: title.trim() || 'New routine', type: 'Strength', focus: focus.trim() || 'Strength',
    durationMinutes: duration, status: 'scheduled', exercises,
  };
  const schedule = path === 'schedule-first' || scheduleEnabled;
  const selectedDay = dateKey(calendarDate);
  const repeatDates = Array.from({ length: repeatWeeks }, (_, index) => dateKey(addDays(calendarDate, index * 7)));
  const conflicts = repeatDates.filter((key) => training.plannedWorkouts.some((item) => item.dateKey === key));
  const sampleDay = training.getSessionForDate(calendarDate);
  const repeatControls = <View style={styles.repeatSettings}>
    <AppText variant="bodyStrong">Repeat on this weekday</AppText>
    <View style={styles.durationRow}>{([1, 4, 8, 12] as const).map((weeks) => <Pressable key={weeks} accessibilityRole="button" accessibilityState={{ selected: repeatWeeks === weeks }} onPress={() => { setRepeatWeeks(weeks); setError(''); }} style={[styles.durationOption, repeatWeeks === weeks && styles.durationSelected]}><AppText variant="bodyStrong" color={repeatWeeks === weeks ? colors.white : colors.ink}>{weeks === 1 ? 'Once' : `${weeks} weeks`}</AppText></Pressable>)}</View>
    <AppText variant="body" color={colors.muted}>{repeatWeeks === 1 ? `One workout on ${fullDate(calendarDate)}.` : `${repeatWeeks} workouts, one every week from ${fullDate(calendarDate)} to ${fullDate(addDays(calendarDate, (repeatWeeks - 1) * 7))}.`}</AppText>
    {conflicts.length > 0 && <AppText variant="body" color="#A14B3F">Already booked: {conflicts.slice(0, 3).join(', ')}{conflicts.length > 3 ? ` and ${conflicts.length - 3} more` : ''}. Choose another starting date or repeat period.</AppText>}
    {conflicts.length === 0 && sampleDay && <AppText variant="caption" color={colors.muted}>Your saved routine will take priority over the sample workout on this date. The sample is not deleted.</AppText>}
    {repeatWeeks > 1 && <AppText variant="caption" color={colors.muted}>Scheduled dates: {repeatDates.join(' · ')}. You can later remove a single date or stop future repeats.</AppText>}
  </View>;

  const leave = () => path === 'choose' ? router.replace('/training') : setExitPrompt(true);
  const updateTarget = (id: string, field: keyof Target, value: string) => {
    setTargets((current) => ({ ...current, [id]: { ...current[id], [field]: value } }));
    setError('');
  };
  const save = () => {
    if (title.trim().length < 3) { setError('Give this routine a name of at least three characters.'); return; }
    if (!exercises.length) { setError('Add at least one exercise before saving.'); return; }
    const complete = exercises.map((exercise) => ({
      ...exercise,
      sets: Number(targets[exercise.id]?.sets ?? exercise.sets),
      reps: targets[exercise.id]?.reps ?? exercise.reps,
    }));
    if (complete.some((item) => !Number.isInteger(item.sets) || item.sets < 1 || item.sets > 10 || !Number.isInteger(Number(item.reps)) || Number(item.reps) < 1 || Number(item.reps) > 100)) {
      setError('Use 1–10 sets and 1–100 reps for each exercise.'); return;
    }
    const result = training.saveRoutine({ title: title.trim(), focus: focus.trim() || 'Strength', durationMinutes: duration, exercises: complete }, {
      routineId: editing?.id,
      scheduleDate: schedule ? selectedDay : undefined,
      repeatWeeks: schedule ? repeatWeeks : undefined,
    });
    if ('error' in result) { setError(result.error); return; }
    router.replace(schedule ? { pathname: '/training', params: { date: selectedDay } } : '/training');
  };

  return <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
    <View style={styles.shell}>
      <View style={[styles.header, { paddingHorizontal: width <= 370 ? spacing.x4 : spacing.x5 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Leave plan builder" onPress={leave} style={styles.headerButton}><Ionicons name="chevron-back" size={25} color={colors.ink} /></Pressable>
        <AppText variant="section">Plan builder</AppText>
        <Pressable accessibilityRole="button" onPress={leave} style={styles.headerButton}><AppText variant="bodyStrong" color={colors.atlantic}>Close</AppText></Pressable>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator contentContainerStyle={[styles.content, { paddingHorizontal: width <= 370 ? spacing.x4 : spacing.x5 }]}>
        {path === 'choose' ? <View style={styles.choice}>
          <AppText variant="eyebrow" color={colors.muted}>CREATE A WORKOUT PLAN</AppText>
          <AppText variant="display" style={styles.choiceTitle}>How would you like to start?</AppText>
          <AppText variant="body" color={colors.muted}>You can change your routine and schedule later. AI suggestions are optional.</AppText>
          <Pressable accessibilityRole="button" accessibilityLabel="Start with a schedule" onPress={() => { setPath('schedule-first'); setScheduleEnabled(true); }} style={styles.choiceRow}>
            <View style={styles.choiceIcon}><Ionicons name="calendar-outline" size={26} color={colors.atlantic} /></View>
            <View style={styles.choiceCopy}><AppText variant="section">Schedule first</AppText><AppText variant="body" color={colors.muted}>Choose a training day, then build its routine.</AppText></View>
            <Ionicons name="chevron-forward" size={22} color={colors.atlantic} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Start with a workout" onPress={() => { setPath('workout-first'); setScheduleEnabled(false); }} style={styles.choiceRow}>
            <View style={styles.choiceIcon}><Ionicons name="barbell-outline" size={26} color={colors.atlantic} /></View>
            <View style={styles.choiceCopy}><AppText variant="section">Workout first</AppText><AppText variant="body" color={colors.muted}>Build a reusable routine and schedule it whenever you want.</AppText></View>
            <Ionicons name="chevron-forward" size={22} color={colors.atlantic} />
          </Pressable>
        </View> : <View style={styles.builder}>
          <AppText variant="eyebrow" color={colors.muted}>{editing ? 'EDIT SAVED ROUTINE' : path === 'schedule-first' ? 'SCHEDULE-FIRST PLAN' : 'WORKOUT-FIRST PLAN'}</AppText>
          <AppText variant="display" style={styles.builderTitle}>{editing ? 'Edit your routine' : 'Build a routine'}</AppText>
          <AppText variant="body" color={colors.muted}>{sourceRecord ? 'This draft uses exercises from your completed workout. Review and edit before saving it as a reusable routine.' : 'Routine changes are always yours to approve. Saving a routine does not start a workout.'}</AppText>

          {path === 'schedule-first' && <View style={styles.group}>
            <AppText variant="section">Training date</AppText>
            <AppText variant="body" color={colors.muted}>Choose the day this workout should appear on your calendar.</AppText>
            <MonthCalendar selected={calendarDate} onSelect={setCalendarDate} getSessionForDate={training.getSessionForDate} />
            <AppText variant="bodyStrong">Selected: {fullDate(calendarDate)}</AppText>
            {repeatControls}
          </View>}

          <View style={styles.group}>
            <AppText variant="section">Routine details</AppText>
            <AppText variant="bodyStrong">Routine name</AppText>
            <TextInput accessibilityLabel="Routine name" value={title} onChangeText={(value) => { setTitle(value); setError(''); }} maxLength={60} placeholder="e.g. Upper A" placeholderTextColor={colors.muted} style={styles.input} />
            <AppText variant="bodyStrong">Focus</AppText>
            <TextInput accessibilityLabel="Routine focus" value={focus} onChangeText={setFocus} maxLength={70} placeholder="e.g. Upper body strength" placeholderTextColor={colors.muted} style={styles.input} />
            <AppText variant="bodyStrong">Estimated duration</AppText>
            <View style={styles.durationRow}>{[30, 45, 60, 75].map((minutes) => <Pressable key={minutes} accessibilityRole="button" accessibilityState={{ selected: duration === minutes }} onPress={() => setDuration(minutes)} style={[styles.durationOption, duration === minutes && styles.durationSelected]}><AppText variant="bodyStrong" color={duration === minutes ? colors.white : colors.ink}>{minutes} min</AppText></Pressable>)}</View>
          </View>

          <View style={styles.group}>
            <View style={styles.groupHeading}><AppText variant="section">Exercises ({exercises.length})</AppText><Pressable accessibilityRole="button" onPress={() => setExercisePickerOpen(true)}><AppText variant="bodyStrong" color={colors.atlantic}>Add or edit</AppText></Pressable></View>
            {exercises.length ? exercises.map((item, index) => <View key={item.id} style={styles.exerciseRow}>
              <AppText variant="caption" color={colors.muted} style={styles.index}>{index + 1}</AppText>
              <View style={styles.exerciseInfo}><AppText variant="bodyStrong">{item.name}</AppText><AppText variant="caption" color={colors.muted}>{item.equipment ?? 'Equipment not specified'}</AppText></View>
              <View style={styles.targetField}><AppText variant="caption" color={colors.muted}>SETS</AppText><TextInput accessibilityLabel={`${item.name} sets`} keyboardType="number-pad" value={targets[item.id]?.sets ?? String(item.sets)} onChangeText={(value) => updateTarget(item.id, 'sets', value)} style={styles.targetInput} /></View>
              <View style={styles.targetField}><AppText variant="caption" color={colors.muted}>REPS</AppText><TextInput accessibilityLabel={`${item.name} reps`} keyboardType="number-pad" value={targets[item.id]?.reps ?? item.reps} onChangeText={(value) => updateTarget(item.id, 'reps', value)} style={styles.targetInput} /></View>
            </View>) : <Pressable accessibilityRole="button" onPress={() => setExercisePickerOpen(true)} style={styles.emptyExercises}><Ionicons name="add-circle-outline" size={23} color={colors.atlantic} /><View style={{ flex: 1 }}><AppText variant="bodyStrong" color={colors.atlantic}>Add your first exercise</AppText><AppText variant="body" color={colors.muted}>Search the exercise library or create your own.</AppText></View></Pressable>}
            <Pressable accessibilityRole="button" onPress={() => setSuggestionsOpen(true)} style={styles.aiAction}><Ionicons name="chatbubble-ellipses-outline" size={20} color={colors.atlantic} /><View style={{ flex: 1, gap: 3 }}><AppText variant="bodyStrong" color={colors.atlantic}>Suggest exercises from a description</AppText><AppText variant="caption" color={colors.muted}>Optional. Review each suggestion before adding.</AppText></View></Pressable>
          </View>

          {path === 'workout-first' && <View style={styles.group}>
            <View style={styles.groupHeading}><AppText variant="section">Calendar schedule</AppText><Pressable accessibilityRole="button" onPress={() => setScheduleEnabled((enabled) => !enabled)} style={styles.scheduleToggle}><AppText variant="bodyStrong" color={colors.atlantic}>{scheduleEnabled ? 'Remove date' : 'Add a date'}</AppText></Pressable></View>
            {!scheduleEnabled ? <AppText variant="body" color={colors.muted}>Optional. Save the routine now and schedule it later from Training.</AppText> : <>
              <MonthCalendar selected={calendarDate} onSelect={setCalendarDate} getSessionForDate={training.getSessionForDate} />
              <AppText variant="bodyStrong">Selected: {fullDate(calendarDate)}</AppText>
              {repeatControls}
            </>}
          </View>}

          {!!error && <View style={styles.error}><AppText variant="body" color="#A14B3F">{error}</AppText></View>}
          <Pressable accessibilityRole="button" onPress={save} style={styles.saveButton}><AppText variant="bodyStrong" color={colors.white}>{editing ? 'Save routine changes' : 'Save routine'}{schedule ? repeatWeeks > 1 ? ` and schedule ${repeatWeeks} weeks` : ' and schedule' : ''}</AppText></Pressable>
          <AppText variant="caption" color={colors.muted}>Your routine is stored on this device. Editing it later will not silently change workouts already scheduled from it.</AppText>
          <Pressable accessibilityRole="button" onPress={leave} style={styles.cancelButton}><AppText variant="bodyStrong" color={colors.atlantic}>Cancel</AppText></Pressable>
        </View>}
        <View style={{ height: 80 }} />
      </ScrollView>
    </View>

    <ExerciseManagementSheet visible={exercisePickerOpen} onClose={() => setExercisePickerOpen(false)} sessionTitle={title || 'New routine'} exercises={exercises} customExercises={training.customExercises} onCreateExercise={training.createCustomExercise}
      onAdd={(exercise) => setExercises((current) => current.some((item) => item.id === exercise.id) ? current : [...current, { ...exercise }])}
      onRemove={(id) => { setExercises((current) => current.filter((item) => item.id !== id)); setTargets((current) => { const next = { ...current }; delete next[id]; return next; }); }}
      onReplace={(id, exercise) => { setExercises((current) => current.map((item) => item.id === id ? { ...exercise } : item)); setTargets((current) => { const next = { ...current }; delete next[id]; return next; }); }} />
    <WorkoutRequestSheet visible={suggestionsOpen} session={draftSession} customExercises={training.customExercises} onClose={() => setSuggestionsOpen(false)} onAccept={(items) => setExercises((current) => [...current, ...items.filter((item) => !current.some((exercise) => exercise.id === item.id))])} />

    <Modal transparent visible={exitPrompt} animationType="fade" onRequestClose={() => setExitPrompt(false)}><View style={styles.confirmOverlay}>
      <Pressable accessibilityLabel="Dismiss exit confirmation" onPress={() => setExitPrompt(false)} style={StyleSheet.absoluteFill} />
      <View style={styles.confirmPanel}><AppText variant="section">Leave the plan builder?</AppText><AppText variant="body" color={colors.muted}>Unsaved routine changes will be lost. Saved routines and custom exercises will remain available.</AppText>
        <Pressable accessibilityRole="button" onPress={() => router.replace('/training')} style={styles.saveButton}><AppText variant="bodyStrong" color={colors.white}>Leave without saving</AppText></Pressable>
        <Pressable accessibilityRole="button" onPress={() => setExitPrompt(false)} style={styles.cancelButton}><AppText variant="bodyStrong" color={colors.atlantic}>Keep editing</AppText></Pressable>
      </View>
    </View></Modal>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas }, shell: { flex: 1 },
  header: { minHeight: 69, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  headerButton: { minWidth: 60, minHeight: 50, justifyContent: 'center' },
  content: { width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center', paddingTop: spacing.x5 },
  choice: { gap: spacing.x4, paddingTop: spacing.x7 }, choiceTitle: { fontSize: 34, lineHeight: 41, maxWidth: 330, marginBottom: spacing.x2 },
  choiceRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.x4, borderTopWidth: 1, borderColor: colors.line, minHeight: 106, paddingVertical: spacing.x4 },
  choiceIcon: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.quiet, borderRadius: radius.small },
  choiceCopy: { flex: 1, gap: spacing.x1 },
  builder: { gap: spacing.x4 }, builderTitle: { fontSize: 32, lineHeight: 39 },
  group: { gap: spacing.x3, borderTopWidth: 1, borderColor: colors.line, paddingTop: spacing.x5, marginTop: spacing.x3 },
  groupHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.x3 },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, backgroundColor: colors.surface, paddingHorizontal: spacing.x4, minHeight: 52, color: colors.ink, fontSize: 17 },
  durationRow: { flexDirection: 'row', gap: spacing.x2, flexWrap: 'wrap' }, durationOption: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: spacing.x3 }, durationSelected: { backgroundColor: colors.atlantic, borderColor: colors.atlantic },
  repeatSettings: { gap: spacing.x3, paddingTop: spacing.x3 },
  exerciseRow: { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, flexDirection: 'row', alignItems: 'center', gap: spacing.x2, minHeight: 76 },
  index: { width: 15 }, exerciseInfo: { flex: 1, gap: 3 }, targetField: { width: 54, alignItems: 'center', gap: 4 },
  targetInput: { minHeight: 42, width: 50, borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, textAlign: 'center', backgroundColor: colors.surface, fontSize: 16, color: colors.ink },
  emptyExercises: { minHeight: 78, gap: spacing.x3, flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.x3, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  aiAction: { flexDirection: 'row', alignItems: 'center', gap: spacing.x3, minHeight: 70, paddingTop: spacing.x2 },
  scheduleToggle: { minHeight: 44, justifyContent: 'center' },
  error: { borderLeftWidth: 3, borderColor: '#A14B3F', padding: spacing.x3, backgroundColor: colors.quiet },
  saveButton: { minHeight: 55, backgroundColor: colors.atlantic, borderRadius: radius.small, justifyContent: 'center', alignItems: 'center', paddingHorizontal: spacing.x4, marginTop: spacing.x4 },
  cancelButton: { minHeight: 50, alignItems: 'center', justifyContent: 'center' },
  confirmOverlay: { flex: 1, justifyContent: 'center', backgroundColor: colors.overlay, padding: spacing.x5 },
  confirmPanel: { backgroundColor: colors.surface, borderRadius: radius.medium, padding: spacing.x5, gap: spacing.x3, width: '100%', maxWidth: 460, alignSelf: 'center' },
});
