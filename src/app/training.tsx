import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Ionicons from '../components/AppIcon';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '../components/AppText';
import { BottomNavigation } from '../components/BottomNavigation';
import { ExerciseManagementSheet } from '../components/ExerciseManagementSheet';
import { FloatingAssistantButton } from '../components/FloatingAssistantButton';
import { ActiveWorkoutBanner } from '../components/ActiveWorkoutBanner';
import { MonthCalendar } from '../components/MonthCalendar';
import { PrototypeNotice } from '../components/PrototypeNotice';
import { SelectedTrainingSession } from '../components/SelectedTrainingSession';
import { RoutineTimeline } from '../components/RoutineTimeline';
import { TrainingWeekCalendar } from '../components/TrainingWeekCalendar';
import { WorkoutRequestSheet } from '../components/WorkoutRequestSheet';
import { colors, layout, radius, spacing } from '../design/tokens';
import { useTraining } from '../state/TrainingContext';
import { dateKey, demoToday, fullDate, parseDateKey, systemToday, type CalendarDate } from '../utils/calendar';
import { buildRoutineTimeline } from '../utils/routineTimeline';

export default function TrainingScreen() {
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const { date } = useLocalSearchParams<{ date?: string }>();
  const routeKey = date ?? '';
  const [selection, setSelection] = useState<{ routeKey: string; day: CalendarDate }>(() => ({ routeKey, day: parseDateKey(routeKey) ?? demoToday }));
  const selected = selection.routeKey === routeKey ? selection.day : parseDateKey(routeKey) ?? demoToday;
  const [monthOpen, setMonthOpen] = useState(false);
  const [exercisesOpen, setExercisesOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [expandedRoutineId, setExpandedRoutineId] = useState<string | null>(null);
  const [requestOpen, setRequestOpen] = useState(false);
  const [removalIntent, setRemovalIntent] = useState<{ dateKey: string; scope: 'single' | 'remaining' } | null>(null);
  const [removalFeedback, setRemovalFeedback] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const setSelected = (day: CalendarDate) => {
    setSelection({ routeKey, day });
    setRemovalIntent(null);
    setRemovalFeedback(null);
  };
  const training = useTraining();
  const openRoutineDate = (key: string) => {
    const day = parseDateKey(key);
    if (!day) return;
    setSelected(day);
    setMonthOpen(false);
    const booked = training.plannedWorkouts.find((item) => item.dateKey === key);
    setHistoryOpen(!!booked && training.records.some((record) => record.sessionId === booked.session.id));
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };
  const getSessionForDate = training.getSessionForDate;
  const session = getSessionForDate(selected);
  const canDescribe = !!session && session.status === 'scheduled' && training.draft?.phase !== 'active';
  const record = session ? training.records.find((item) => item.sessionId === session.id) : undefined;
  const userPlanned = training.plannedWorkouts.find((item) => item.dateKey === dateKey(selected));
  const remainingSeriesCount = userPlanned?.seriesId ? training.plannedWorkouts.filter((item) => item.seriesId === userPlanned.seriesId && item.dateKey >= userPlanned.dateKey).length : 0;
  const next = [
    { year: 2026, month: 10, day: 24 },
    { year: 2026, month: 10, day: 26 },
    ...training.plannedWorkouts.map((item) => parseDateKey(item.dateKey)).filter((item): item is CalendarDate => !!item),
  ].sort((a, b) => dateKey(a).localeCompare(dateKey(b))).find((day) => dateKey(day) > dateKey(selected) && getSessionForDate(day)?.status === 'scheduled');
  const nextSession = next ? getSessionForDate(next) : undefined;
  const pagePadding = width <= 370 ? spacing.x4 : spacing.x5;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.main}>
        <ScrollView ref={scrollRef} style={styles.scroll} contentContainerStyle={[styles.content, { paddingHorizontal: pagePadding }]} showsVerticalScrollIndicator>
          <View style={styles.header}>
            <AppText variant="display" style={styles.headerTitle}>Training</AppText>
            <Pressable accessibilityRole="button" accessibilityLabel="Create workout plan" onPress={() => router.push('/plan')} style={styles.addButton}>
              <Ionicons name="add" size={26} color={colors.ink} />
            </Pressable>
          </View>

          {training.storageWarning && <View style={styles.storageWarning}><AppText variant="bodyStrong">Could not save training data</AppText><AppText variant="body">{training.storageWarning}</AppText></View>}

          <ActiveWorkoutBanner />
          <TrainingWeekCalendar selected={selected} onSelect={setSelected} monthOpen={monthOpen} onToggleMonth={() => setMonthOpen((open) => !open)} getSessionForDate={getSessionForDate} />
          {monthOpen && <MonthCalendar selected={selected} onSelect={(day) => { setSelected(day); setMonthOpen(false); }} getSessionForDate={getSessionForDate} />}

          <SelectedTrainingSession selected={selected} session={session} onViewExercises={() => setExercisesOpen(true)} onStart={() => {
            if (!session) return;
            if (training.draft?.phase === 'active' && training.draft.sessionId !== session.id) { setNotice('Resume or finish your active workout first'); return; }
            router.push({ pathname: '/workout', params: { sessionId: session.id } });
          }} onPending={(name) => name === 'Schedule workout' ? router.push({ pathname: '/plan', params: { date: dateKey(selected), mode: 'schedule-first' } }) : setNotice(name)} />

          {userPlanned && <View style={styles.scheduleManagement}>
            <AppText variant="caption" color={colors.muted}>{userPlanned.seriesId ? `Part of a weekly series · ${remainingSeriesCount} date${remainingSeriesCount === 1 ? '' : 's'} from here` : 'Saved calendar workout'}</AppText>
            {session?.status === 'scheduled' && !record && <View style={styles.scheduleActions}>
              <Pressable accessibilityRole="button" onPress={() => { setRemovalIntent({ dateKey: userPlanned.dateKey, scope: 'single' }); setRemovalFeedback(null); }} style={styles.scheduleAction}><AppText variant="bodyStrong" color={colors.atlantic}>Remove this date</AppText></Pressable>
              {remainingSeriesCount > 1 && <Pressable accessibilityRole="button" onPress={() => { setRemovalIntent({ dateKey: userPlanned.dateKey, scope: 'remaining' }); setRemovalFeedback(null); }} style={styles.scheduleAction}><AppText variant="bodyStrong" color={colors.atlantic}>Stop remaining repeats</AppText></Pressable>}
            </View>}
          </View>}
          {removalIntent?.dateKey === dateKey(selected) && <View style={styles.removeConfirm}>
            <AppText variant="bodyStrong">{removalIntent.scope === 'single' ? 'Remove this scheduled workout?' : 'Stop the remaining weekly sessions?'}</AppText>
            <AppText variant="body" color={colors.muted}>{removalIntent.scope === 'single' ? `Only ${removalIntent.dateKey} will be unscheduled.` : `This removes uncompleted repeats from ${removalIntent.dateKey} onward.`} Your reusable routine and completed workout history remain available.</AppText>
            <Pressable accessibilityRole="button" onPress={() => {
              const result = training.removeScheduledWorkouts(removalIntent.dateKey, removalIntent.scope);
              setRemovalFeedback('error' in result ? result.error : `Removed ${result.removedCount} scheduled workout${result.removedCount === 1 ? '' : 's'}.`);
              setRemovalIntent(null);
            }} style={styles.confirmRemoveButton}><AppText variant="bodyStrong" color={colors.white}>Confirm removal</AppText></Pressable>
            <Pressable accessibilityRole="button" onPress={() => setRemovalIntent(null)} style={styles.cancelRemoveButton}><AppText variant="bodyStrong" color={colors.atlantic}>Keep my schedule</AppText></Pressable>
          </View>}
          {removalFeedback && <AppText variant="body" color={colors.atlantic} style={styles.removeFeedback}>{removalFeedback}</AppText>}

          {canDescribe && <Pressable accessibilityRole="button" onPress={() => setRequestOpen(true)} style={styles.describeWorkout}>
            <Ionicons name="create-outline" size={23} color={colors.atlantic} />
            <View style={{ flex: 1, gap: 3 }}><AppText variant="bodyStrong" color={colors.atlantic}>Describe a workout</AppText><AppText variant="caption" color={colors.muted}>Preview exercises based on your goals and equipment</AppText></View>
            <Ionicons name="chevron-forward" size={20} color={colors.atlantic} />
          </Pressable>}

          {record && <View style={styles.history}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: historyOpen }} onPress={() => setHistoryOpen((open) => !open)} style={styles.historyHeading}>
              <AppText variant="section">Completed workout record</AppText>
              <Ionicons name={historyOpen ? 'chevron-up' : 'chevron-down'} size={22} color={colors.ink} />
            </Pressable>
            <AppText variant="caption" color={colors.muted}>{record.gym ? `Gym: ${record.gym} · ` : ''}Saved this session</AppText>
            <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/review', params: { sessionId: record.sessionId } })} style={styles.reviewLink}>
              <AppText variant="bodyStrong" color={colors.atlantic}>{training.reviewDecisions[record.sessionId] === 'accepted' ? 'View approved progression change' : training.reviewDecisions[record.sessionId] === 'deferred' ? 'Review next-workout suggestions' : 'Review progression'}</AppText>
              <Ionicons name="chevron-forward" size={19} color={colors.atlantic} />
            </Pressable>
            {historyOpen && <View style={styles.historyDetails}>
              {(record.exercises.length ? record.exercises : session?.exercises ?? []).map((exercise) => <View key={exercise.id} style={styles.historyExercise}>
                <AppText variant="bodyStrong">{exercise.name}</AppText>
                <AppText variant="caption" color={colors.muted}>{(record.logs[exercise.id] ?? []).filter((set) => set.done).map((set) => `${set.weight ? `${set.weight} kg` : 'Bodyweight'} × ${set.reps}`).join(' · ') || 'No sets logged'}</AppText>
                {!!record.notes[exercise.id] && <AppText variant="body">Note: {record.notes[exercise.id]}</AppText>}
              </View>)}
              {!!record.reflection && <View style={styles.historyExercise}><AppText variant="bodyStrong">Your reflection</AppText><AppText variant="body">{record.reflection}</AppText></View>}
              {!!record.difficulty && <AppText variant="caption" color={colors.muted}>Session difficulty: {record.difficulty}</AppText>}
            </View>}
          </View>}

          {nextSession && next && (
            <View style={styles.upNext}>
              <AppText variant="section" style={styles.subheading}>Up next</AppText>
              <Pressable accessibilityRole="button" onPress={() => setSelected(next)} style={styles.nextRow}>
                <AppText variant="bodyStrong">{fullDate(next).replace(/^[^,]+, /, '')}</AppText>
                <View style={styles.nextDetails}>
                  <AppText variant="bodyStrong">{nextSession.title}</AppText>
                  <AppText variant="caption" color={colors.muted}>{nextSession.focus} · {nextSession.type}</AppText>
                </View>
                <Ionicons name="chevron-forward" size={21} color={colors.ink} />
              </Pressable>
            </View>
          )}

          <View style={styles.routines}>
            <View style={styles.routineHeading}><AppText variant="section">Your routines</AppText><Pressable accessibilityRole="button" onPress={() => router.push('/plan')}><AppText variant="bodyStrong" color={colors.atlantic}>Create new</AppText></Pressable></View>
            {training.routines.length ? training.routines.map((routine) => <View key={routine.id} style={styles.routineBlock}>
              <Pressable accessibilityRole="button" accessibilityLabel={`${expandedRoutineId === routine.id ? 'Collapse' : 'View'} ${routine.title} routine dates`} accessibilityState={{ expanded: expandedRoutineId === routine.id }} onPress={() => setExpandedRoutineId((current) => current === routine.id ? null : routine.id)} style={styles.routineToggle}>
                <View style={styles.savedRoutine}>
                  <AppText variant="bodyStrong">{routine.title}</AppText>
                  <AppText variant="caption" color={colors.muted}>{routine.exercises.length} exercises · {routine.durationMinutes} min</AppText>
                </View>
                <Ionicons name={expandedRoutineId === routine.id ? 'chevron-up' : 'chevron-down'} size={20} color={colors.atlantic} />
              </Pressable>
              <View style={styles.routineActionRow}>
                <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${routine.title}`} onPress={() => router.push({ pathname: '/plan', params: { routineId: routine.id } })} style={styles.scheduleButton}><AppText variant="bodyStrong" color={colors.atlantic}>Edit routine</AppText></Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={`Schedule ${routine.title}`} onPress={() => router.push({ pathname: '/plan', params: { routineId: routine.id, mode: 'schedule-first' } })} style={styles.scheduleButton}><AppText variant="bodyStrong" color={colors.atlantic}>Schedule</AppText></Pressable>
              </View>
              {expandedRoutineId === routine.id && <View style={styles.routineTimeline}>
                <AppText variant="section">Routine dates</AppText>
                <RoutineTimeline timeline={buildRoutineTimeline(routine.id, training.plannedWorkouts, training.records, dateKey(systemToday()), training.draft)} onOpenDate={openRoutineDate} />
              </View>}
            </View>) : <AppText variant="body" color={colors.muted}>No saved routines yet. Create one to reuse it on different dates.</AppText>}
            <AppText variant="section" style={styles.sampleSubheading}>Sample workouts</AppText>
            {[
              { label: 'Upper A', date: { year: 2026, month: 10, day: 24 } },
              { label: 'Lower A', date: { year: 2026, month: 10, day: 26 } },
              { label: 'Lower B', date: { year: 2026, month: 10, day: 23 } },
            ].map((routine) => <Pressable key={routine.label} accessibilityRole="button" accessibilityLabel={`View ${routine.label} routine`} onPress={() => { setSelected(routine.date); setMonthOpen(false); }} style={styles.routineRow}>
              <AppText variant="bodyStrong" style={{ flex: 1 }}>{routine.label}</AppText>
              <AppText variant="caption" color={colors.muted}>View session</AppText>
              <Ionicons name="chevron-forward" size={20} color={colors.atlantic} />
            </Pressable>)}
          </View>
          <AppText variant="caption" color={colors.muted} style={styles.sampleLabel}>Your saved routines and workout history stay on this device. Sample workouts are shown for demonstration.</AppText>
          <View style={styles.scrollTail} />
        </ScrollView>
        <FloatingAssistantButton />
        <BottomNavigation activeTab="Training" onPendingTab={setNotice} />
        <PrototypeNotice destination={notice} onDismiss={() => setNotice(null)} />
        <WorkoutRequestSheet visible={requestOpen} session={session} customExercises={training.customExercises} onClose={() => setRequestOpen(false)} onAccept={(exercises) => {
          if (session && canDescribe) training.appendSessionExercises(session, exercises);
        }} />
        {session && (
          <ExerciseManagementSheet
            visible={exercisesOpen}
            onClose={() => setExercisesOpen(false)}
            sessionTitle={session.title}
            exercises={session.exercises}
            customExercises={training.customExercises}
            onCreateExercise={training.createCustomExercise}
            progression={Object.fromEntries(session.exercises.map((item) => [item.id, training.progressionFor(item.id)]))}
            onAdd={(exercise) => training.addExercise(session, exercise)}
            onRemove={(id) => training.removeExercise(session, id)}
            onReplace={(id, exercise) => training.replaceExercise(session, id, exercise)}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  main: { flex: 1 },
  scroll: { flex: 1 },
  content: { maxWidth: layout.maxContentWidth, width: '100%', alignSelf: 'center' },
  header: { marginTop: spacing.x6, marginBottom: spacing.x5, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 36, lineHeight: 42, fontStyle: 'italic' },
  addButton: { width: 44, height: 44, borderRadius: radius.circle, backgroundColor: colors.quiet, alignItems: 'center', justifyContent: 'center' },
  upNext: { marginTop: spacing.x8 },
  describeWorkout: { flexDirection: 'row', alignItems: 'center', gap: spacing.x3, paddingVertical: spacing.x4, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, minHeight: 70 },
  subheading: { fontSize: 23 },
  nextRow: { borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, flexDirection: 'row', alignItems: 'center', gap: spacing.x4, paddingVertical: spacing.x4, marginTop: spacing.x3 },
  nextDetails: { flex: 1, gap: 3 },
  routines: { marginTop: spacing.x8, gap: spacing.x4 },
  routineHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  savedRoutine: { flex: 1, gap: 3 },
  routineBlock: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  routineToggle: { minHeight: 61, flexDirection: 'row', alignItems: 'center', gap: spacing.x3, paddingVertical: spacing.x2 },
  routineActionRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.x5 },
  routineTimeline: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingTop: spacing.x4, marginTop: spacing.x2, gap: spacing.x3 },
  scheduleButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.x2 },
  sampleSubheading: { marginTop: spacing.x5 },
  history: { borderTopWidth: 1, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, marginTop: spacing.x6, paddingVertical: spacing.x3, gap: spacing.x2 },
  historyHeading: { minHeight: 45, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  historyDetails: { gap: spacing.x3, marginTop: spacing.x3 },
  reviewLink: { minHeight: 47, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  historyExercise: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingTop: spacing.x3, gap: spacing.x1 },
  routineRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.x3, minHeight: 57, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  sampleLabel: { marginTop: spacing.x8 },
  scrollTail: { height: 120 },
  storageWarning: { borderLeftWidth: 3, borderColor: '#A14B3F', padding: spacing.x4, gap: spacing.x2, backgroundColor: colors.quiet, marginBottom: spacing.x4 },
  scheduleManagement: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingTop: spacing.x3, marginTop: spacing.x2, gap: spacing.x2 },
  scheduleActions: { flexDirection: 'row', gap: spacing.x5, flexWrap: 'wrap' },
  scheduleAction: { minHeight: 44, justifyContent: 'center' },
  removeConfirm: { padding: spacing.x4, backgroundColor: colors.quiet, borderLeftWidth: 3, borderColor: colors.atlantic, gap: spacing.x3, marginTop: spacing.x3 },
  confirmRemoveButton: { minHeight: 49, backgroundColor: colors.atlantic, borderRadius: radius.small, alignItems: 'center', justifyContent: 'center' },
  cancelRemoveButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  removeFeedback: { marginTop: spacing.x2 },
});
