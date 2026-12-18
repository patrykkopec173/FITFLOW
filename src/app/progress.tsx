import { useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions, type GestureResponderEvent, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import Ionicons from '../components/AppIcon';
import { AppText } from '../components/AppText';
import { ActiveWorkoutBanner } from '../components/ActiveWorkoutBanner';
import { ProgressLineChart } from '../components/ProgressLineChart';
import { BottomNavigation } from '../components/BottomNavigation';
import { FloatingAssistantButton } from '../components/FloatingAssistantButton';
import { PrototypeNotice } from '../components/PrototypeNotice';
import { colors, layout, radius, spacing } from '../design/tokens';
import { useTraining } from '../state/TrainingContext';
import { useNutritionProgress } from '../hooks/useNutritionProgress';
import { dateKey, fullDate, parseDateKey, systemToday } from '../utils/calendar';
import { loggedNutritionDays, nutritionChartPoints, nutritionLoggedDayAverage, type NutritionMetric } from '../utils/nutritionProgress';
import { activityBuckets, availableExercises, availableWorkouts, bodyWeightInRange, consistencySummary, exerciseTrend, presetRange, validateProgressRange, validateBodyWeightEntry, workoutTrend, type ProgressPreset, type ProgressRange } from '../utils/progressMetrics';

const views = ['Strength', 'Consistency', 'Nutrition'] as const;
const periods: { key: ProgressPreset; label: string }[] = [
  { key: '4w', label: '4 weeks' }, { key: '12w', label: '12 weeks' }, { key: '6m', label: '6 months' }, { key: 'custom', label: 'Custom' },
];
const nutritionMetrics: { key: NutritionMetric; label: string; unit: string }[] = [
  { key: 'kcal', label: 'Calories', unit: 'kcal' }, { key: 'protein', label: 'Protein', unit: 'g' },
  { key: 'carbs', label: 'Carbs', unit: 'g' }, { key: 'fat', label: 'Fat', unit: 'g' },
];
const nutrientValue = (value: number) => value.toLocaleString('en-IE', { maximumFractionDigits: 1 });
const displayDay = (key: string) => {
  const parsed = parseDateKey(key);
  return parsed ? `${fullDate(parsed)} ${parsed.year}` : key;
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <View style={styles.section}><AppText variant="section" style={styles.sectionTitle}>{title}</AppText>{children}</View>;
}

export default function ProgressScreen() {
  const { detail } = useLocalSearchParams<{ detail?: string }>();
  const training = useTraining();
  const nutrition = useNutritionProgress();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const today = systemToday();
  const todayKey = dateKey(today);
  const [activeView, setActiveView] = useState(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [period, setPeriod] = useState<ProgressPreset>('4w');
  const [customRange, setCustomRange] = useState<ProgressRange>(() => presetRange('4w', systemToday()));
  const [startDraft, setStartDraft] = useState(customRange.start);
  const [endDraft, setEndDraft] = useState(customRange.end);
  const [dateError, setDateError] = useState('');
  const [selectedExerciseId, setSelectedExerciseId] = useState('');
  const [strengthDetail, setStrengthDetail] = useState<'workouts' | 'exercises' | 'bodyweight'>(detail === 'bodyweight' ? 'bodyweight' : 'workouts');
  const [selectedWorkoutId, setSelectedWorkoutId] = useState('');
  const [workoutModalOpen, setWorkoutModalOpen] = useState(false);
  const [workoutMetric, setWorkoutMetric] = useState<'volume' | 'sets'>('volume');
  const [exerciseModalOpen, setExerciseModalOpen] = useState(false);
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [goalEditing, setGoalEditing] = useState(false);
  const [goalDraft, setGoalDraft] = useState('');
  const [goalError, setGoalError] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [showAllBuckets, setShowAllBuckets] = useState(false);
  const [weightDayDraft, setWeightDayDraft] = useState(() => dateKey(systemToday()));
  const [weightKgDraft, setWeightKgDraft] = useState('');
  const [weightError, setWeightError] = useState('');
  const [weightNotice, setWeightNotice] = useState('');
  const [pendingDeleteDay, setPendingDeleteDay] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [nutritionMetric, setNutritionMetric] = useState<NutritionMetric>('kcal');

  const range = period === 'custom' ? customRange : presetRange(period, today);
  const loggedDays = loggedNutritionDays(nutrition.entries, range);
  const latestNutritionDay = loggedDays.at(-1);
  const nutritionEntryCount = loggedDays.reduce((total, day) => total + day.entryCount, 0);
  const selectedNutritionMetric = nutritionMetrics.find((item) => item.key === nutritionMetric)!;
  const nutritionAverage = nutritionLoggedDayAverage(loggedDays, nutritionMetric);
  const openFoodDiary = () => router.push({ pathname: '/nutrition', params: { tab: 'diary' } });
  const workoutChoices = availableWorkouts(training.records, training.plannedWorkouts, training.routines);
  const selectedWorkout = workoutChoices.find((item) => item.id === selectedWorkoutId) ?? workoutChoices[0];
  const workoutHistory = selectedWorkout ? workoutTrend(training.records, training.plannedWorkouts, selectedWorkout.id, range) : [];
  const hasLiftedVolume = workoutHistory.some((item) => item.volume > 0);
  const activeWorkoutMetric = workoutMetric === 'volume' && hasLiftedVolume ? 'volume' : 'sets';
  const workoutPlot = workoutHistory.map((point) => ({ id: point.sessionId, day: point.day, value: activeWorkoutMetric === 'volume' ? point.volume : point.completedSets }));
  const bodyWeightHistory = bodyWeightInRange(training.bodyWeightEntries, range);
  const choices = availableExercises(training.records);
  const selectedExercise = choices.find((item) => item.id === selectedExerciseId) ?? choices[0];
  const trend = selectedExercise ? exerciseTrend(training.records, selectedExercise.id, range) : null;
  const history = trend?.points ?? [];
  const latest = history.at(-1);
  const first = history[0];
  const unit = trend?.metric === 'weight' ? 'kg' : 'reps';
  const goal = selectedExercise ? training.progressGoals[selectedExercise.id] : undefined;
  const summary = consistencySummary(training.records, training.plannedWorkouts, range);
  const grouped = activityBuckets(training.records, range);
  const visibleBuckets = showAllBuckets ? grouped.buckets : grouped.buckets.slice(-8);
  const maxBucket = Math.max(1, ...grouped.buckets.map((item) => item.count));
  const filteredChoices = choices.filter((item) => item.name.toLowerCase().includes(exerciseSearch.toLowerCase().trim()));

  const changeView = (next: number) => {
    setActiveView(Math.max(0, Math.min(views.length - 1, next)));
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };
  const onTouchStart = (event: GestureResponderEvent) => {
    touchStart.current = { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY };
  };
  const onTouchEnd = (event: GestureResponderEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const dx = event.nativeEvent.pageX - start.x;
    const dy = event.nativeEvent.pageY - start.y;
    if (Math.abs(dx) >= 64 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      changeView(activeView + (dx < 0 ? 1 : -1));
    }
  };
  const chooseExercise = (id: string) => {
    setSelectedExerciseId(id);
    setExerciseModalOpen(false);
    setExerciseSearch('');
    setShowHistory(false);
    setGoalEditing(false);
    setGoalError('');
  };
  const saveGoal = () => {
    if (!selectedExercise) return;
    const amount = Number(goalDraft.replace(',', '.'));
    const result = training.setProgressGoal(selectedExercise.id, amount);
    if ('error' in result) { setGoalError(result.error); return; }
    setGoalEditing(false);
    setGoalError('');
  };
  const saveBodyWeight = () => {
    const kg = Number(weightKgDraft.trim().replace(',', '.'));
    const error = validateBodyWeightEntry(weightDayDraft.trim(), kg, todayKey);
    if (error) { setWeightError(error); setWeightNotice(''); return; }
    const result = training.saveBodyWeight(weightDayDraft.trim(), kg);
    if ('error' in result) { setWeightError(result.error); setWeightNotice(''); return; }
    setWeightError('');
    setWeightNotice(`Saved ${kg.toLocaleString('en-IE')} kg for ${displayDay(weightDayDraft)}.`);
    setWeightKgDraft('');
  };

  return <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
    <View style={styles.shell}>
      <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator contentContainerStyle={[styles.content, { paddingHorizontal: width <= 370 ? spacing.x4 : spacing.x5 }]}>
        <View style={styles.header}>
          <AppText variant="display" style={styles.headerTitle}>Progress</AppText>
          <AppText variant="caption" color={colors.muted}>Your logged activity</AppText>
        </View>
        {training.storageWarning && <View style={styles.warning}><AppText variant="bodyStrong">Data is not saving</AppText><AppText variant="body">{training.storageWarning}</AppText></View>}
        <ActiveWorkoutBanner />

        <View style={styles.periodGroup}>
          <AppText variant="bodyStrong">Time period</AppText>
          <View style={styles.periodOptions}>{periods.map((item) => <Pressable key={item.key} accessibilityRole="button" accessibilityState={{ selected: period === item.key }} onPress={() => { setPeriod(item.key); setDateError(''); }} style={[styles.periodButton, period === item.key && styles.periodSelected]}><AppText variant="bodyStrong" color={period === item.key ? colors.white : colors.ink}>{item.label}</AppText></Pressable>)}</View>
          {period === 'custom' && <View style={styles.customDates}>
            <AppText variant="body" color={colors.muted}>Choose dates in YYYY-MM-DD format (up to one year).</AppText>
            <View style={styles.dateFields}>
              <View style={styles.dateField}><AppText variant="caption" color={colors.muted}>START DATE</AppText><TextInput accessibilityLabel="Custom range start date" value={startDraft} onChangeText={setStartDraft} placeholder="YYYY-MM-DD" placeholderTextColor={colors.muted} autoCapitalize="none" style={styles.dateInput} /></View>
              <View style={styles.dateField}><AppText variant="caption" color={colors.muted}>END DATE</AppText><TextInput accessibilityLabel="Custom range end date" value={endDraft} onChangeText={setEndDraft} placeholder="YYYY-MM-DD" placeholderTextColor={colors.muted} autoCapitalize="none" style={styles.dateInput} /></View>
            </View>
            {!!dateError && <AppText variant="body" color="#A14B3F">{dateError}</AppText>}
            <Pressable accessibilityRole="button" onPress={() => { const error = validateProgressRange(startDraft, endDraft, todayKey); if (error) setDateError(error); else { setCustomRange({ start: startDraft, end: endDraft }); setDateError(''); } }} style={styles.applyDates}><AppText variant="bodyStrong" color={colors.atlantic}>Apply date range</AppText></Pressable>
          </View>}
          <AppText variant="caption" color={colors.muted}>Showing {displayDay(range.start)} – {displayDay(range.end)}</AppText>
        </View>

        <View style={styles.viewTabs} accessibilityRole="tablist">{views.map((view, index) => <Pressable key={view} accessibilityRole="tab" accessibilityState={{ selected: activeView === index }} onPress={() => changeView(index)} style={[styles.viewTab, activeView === index && styles.viewTabSelected]}><AppText variant="bodyStrong" color={activeView === index ? colors.atlantic : colors.muted}>{view}</AppText></Pressable>)}</View>
        <View style={styles.viewInstructions}><AppText variant="caption" color={colors.muted}>Swipe sideways or select a view</AppText><AppText variant="caption" color={colors.muted}>{activeView + 1} / 3</AppText></View>

        <View onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} onTouchCancel={() => { touchStart.current = null; }} style={styles.viewBody}>
          {activeView === 0 && <View style={styles.panel}>
            <View style={styles.panelIntro}><AppText variant="eyebrow" color={colors.atlantic}>STRENGTH & BODY WEIGHT</AppText><AppText variant="section">Your progression</AppText><AppText variant="body" color={colors.muted}>View saved workouts, individual exercises, or the body-weight readings you enter yourself.</AppText></View>
            <View style={styles.detailTabs}>{([{ key: 'workouts', label: 'Workouts' }, { key: 'exercises', label: 'Exercises' }, { key: 'bodyweight', label: 'Body weight' }] as const).map((item) => <Pressable key={item.key} accessibilityRole="button" accessibilityState={{ selected: strengthDetail === item.key }} onPress={() => setStrengthDetail(item.key)} style={[styles.detailTab, strengthDetail === item.key && styles.detailTabSelected]}><AppText variant="bodyStrong" color={strengthDetail === item.key ? colors.white : colors.atlantic}>{item.label}</AppText></Pressable>)}</View>

            {strengthDetail === 'workouts' && (!workoutChoices.length ? <View style={styles.emptyState}><AppText variant="section">No completed workouts yet</AppText><AppText variant="body" color={colors.muted}>Finish and save a workout with logged sets to build a workout graph. Scheduled sessions are not included until they are completed.</AppText><Pressable accessibilityRole="button" onPress={() => router.replace('/training')} style={styles.actionButton}><AppText variant="bodyStrong" color={colors.white}>Open Training</AppText></Pressable></View> : <>
              <Pressable accessibilityRole="button" accessibilityLabel="Choose a workout to compare" onPress={() => setWorkoutModalOpen(true)} style={styles.exerciseSelector}><View style={styles.selectorCopy}><AppText variant="caption" color={colors.muted}>WORKOUT</AppText><AppText variant="bodyStrong">{selectedWorkout?.title}</AppText></View><Ionicons name="chevron-down" size={20} color={colors.atlantic} /></Pressable>
              {workoutHistory.length ? <>
                <View style={styles.metricSwitch}><Pressable accessibilityRole="button" accessibilityState={{ selected: activeWorkoutMetric === 'volume', disabled: !hasLiftedVolume }} disabled={!hasLiftedVolume} onPress={() => setWorkoutMetric('volume')} style={[styles.metricOption, activeWorkoutMetric === 'volume' && styles.metricOptionActive]}><AppText variant="bodyStrong" color={!hasLiftedVolume ? colors.muted : activeWorkoutMetric === 'volume' ? colors.white : colors.atlantic}>Lifted volume</AppText></Pressable><Pressable accessibilityRole="button" accessibilityState={{ selected: activeWorkoutMetric === 'sets' }} onPress={() => setWorkoutMetric('sets')} style={[styles.metricOption, activeWorkoutMetric === 'sets' && styles.metricOptionActive]}><AppText variant="bodyStrong" color={activeWorkoutMetric === 'sets' ? colors.white : colors.atlantic}>Completed sets</AppText></Pressable></View>
                <Section title={activeWorkoutMetric === 'volume' ? 'Total weight × reps by session' : 'Sets completed by session'}><ProgressLineChart key={`workout-${selectedWorkout?.id}-${activeWorkoutMetric}`} label={`${selectedWorkout?.title} performance`} points={workoutPlot} unit={activeWorkoutMetric === 'volume' ? 'kg·reps' : 'sets'} /><AppText variant="body" color={colors.muted}>{activeWorkoutMetric === 'volume' ? 'Each point adds weight × reps for finished weighted sets. Bodyweight sets and unweighted movements are excluded. A change in exercises or set count also affects this measure.' : 'Each point counts sets you marked complete with valid reps. This measures session work, not how difficult each set felt.'}</AppText></Section>
                <Section title="Workout history">{[...workoutHistory].reverse().slice(0, 6).map((point) => <View key={point.sessionId} style={styles.historyRow}><AppText variant="bodyStrong" style={{ flex: 1 }}>{displayDay(point.day)}</AppText><View style={{ alignItems: 'flex-end', gap: 2 }}><AppText variant="bodyStrong">{point.completedSets} sets</AppText><AppText variant="caption" color={colors.muted}>{point.volume.toLocaleString('en-IE')} kg·reps</AppText></View></View>)}</Section>
              </> : <View style={styles.emptyState}><AppText variant="bodyStrong">No sessions in this period</AppText><AppText variant="body" color={colors.muted}>Try a longer date range, or select a different workout.</AppText></View>}
            </>)}

            {strengthDetail === 'exercises' && (!choices.length ? <View style={styles.emptyState}><AppText variant="section">No strength logs yet</AppText><AppText variant="body" color={colors.muted}>Finish and save a workout to see your exercise history here.</AppText><Pressable accessibilityRole="button" onPress={() => router.replace('/training')} style={styles.actionButton}><AppText variant="bodyStrong" color={colors.white}>Open Training</AppText></Pressable></View> : <>
              <Pressable accessibilityRole="button" accessibilityLabel="Choose an exercise to compare" onPress={() => setExerciseModalOpen(true)} style={styles.exerciseSelector}><View style={styles.selectorCopy}><AppText variant="caption" color={colors.muted}>EXERCISE</AppText><AppText variant="bodyStrong">{selectedExercise?.name}</AppText></View><Ionicons name="chevron-down" size={20} color={colors.atlantic} /></Pressable>
              {!history.length ? <View style={styles.emptyState}><AppText variant="bodyStrong">No completed sets in this period</AppText><AppText variant="body" color={colors.muted}>Try another time period or exercise. No result will be estimated from your plan.</AppText></View> : <>
                <View style={styles.primaryMeasure}><AppText variant="caption" color={colors.muted}>{trend?.metric === 'weight' ? 'LAST SESSION · HIGHEST LOGGED WEIGHT' : 'LAST SESSION · HIGHEST LOGGED REPS'}</AppText><View style={styles.measureRow}><AppText variant="stat">{latest?.value}</AppText><AppText variant="section" color={colors.muted}>{unit}</AppText></View><AppText variant="body" color={colors.muted}>{latest ? displayDay(latest.day) : ''}</AppText></View>
                <Section title="Exercise progression graph"><ProgressLineChart key={`exercise-${selectedExercise?.id}`} label={`${selectedExercise?.name} progression`} points={history.map((point) => ({ id: point.sessionId, day: point.day, value: point.value }))} unit={unit} /><AppText variant="caption" color={colors.muted}>Highest completed {trend?.metric === 'weight' ? 'weight' : 'repetition count'} in each logged session.</AppText></Section>
                <Section title="Compared with your earlier log">
                  {history.length < 2 ? <AppText variant="body" color={colors.muted}>You have one recorded session for this exercise in this period. Another session is needed for a comparison.</AppText> : <><AppText variant="bodyStrong">{first?.value} {unit} → {latest?.value} {unit}</AppText><AppText variant="body" color={colors.muted}>First and most recent recorded sessions in this period. The difference alone cannot explain technique, recovery or effort.</AppText></>}
                </Section>
              </>}
              {trend?.metric === 'weight' && <Section title="Your weight goal">
                {goal !== undefined && <><AppText variant="bodyStrong">Target: {goal} kg</AppText><AppText variant="body" color={colors.muted}>{latest ? latest.value >= goal ? `Your latest logged maximum met or exceeded this target by ${(latest.value - goal).toFixed(1).replace(/\.0$/, '')} kg.` : `${(goal - latest.value).toFixed(1).replace(/\.0$/, '')} kg between your latest logged maximum and your target.` : 'There is no weighted log in this period to compare against this target.'}</AppText></>}
                {!goalEditing ? <Pressable accessibilityRole="button" onPress={() => { setGoalDraft(goal !== undefined ? String(goal) : ''); setGoalError(''); setGoalEditing(true); }} style={styles.textAction}><AppText variant="bodyStrong" color={colors.atlantic}>{goal === undefined ? 'Set a weight goal' : 'Edit weight goal'}</AppText></Pressable> : <View style={styles.goalEditor}><AppText variant="body" color={colors.muted}>Choose your own target for this exercise. No AI target is assigned.</AppText><TextInput accessibilityLabel="Target weight in kilograms" value={goalDraft} onChangeText={setGoalDraft} keyboardType="decimal-pad" placeholder="Target kg" placeholderTextColor={colors.muted} style={styles.goalInput} />{!!goalError && <AppText variant="body" color="#A14B3F">{goalError}</AppText>}<Pressable accessibilityRole="button" onPress={saveGoal} style={styles.actionButton}><AppText variant="bodyStrong" color={colors.white}>Save my goal</AppText></Pressable><Pressable accessibilityRole="button" onPress={() => { setGoalEditing(false); setGoalError(''); }} style={styles.textAction}><AppText variant="bodyStrong" color={colors.atlantic}>Cancel</AppText></Pressable></View>}
                {goal !== undefined && !goalEditing && <Pressable accessibilityRole="button" onPress={() => training.setProgressGoal(selectedExercise!.id, null)} style={styles.textAction}><AppText variant="bodyStrong" color={colors.muted}>Remove goal</AppText></Pressable>}
              </Section>}
              {trend?.metric === 'reps' && <AppText variant="body" color={colors.muted}>This exercise has bodyweight/repetition logs. Weight goals apply only where a weight has been recorded.</AppText>}
              {!!history.length && <Section title="Logged sessions">
                {[...history].reverse().slice(0, showHistory ? undefined : 5).map((point) => <View key={point.sessionId} style={styles.historyRow}><View style={{ flex: 1, gap: 3 }}><AppText variant="bodyStrong">{displayDay(point.day)}</AppText><AppText variant="caption" color={colors.muted}>{point.sessionTitle}</AppText></View><AppText variant="bodyStrong">{point.value} {unit}</AppText></View>)}
                {history.length > 5 && <Pressable accessibilityRole="button" accessibilityState={{ expanded: showHistory }} onPress={() => setShowHistory((current) => !current)} style={styles.textAction}><AppText variant="bodyStrong" color={colors.atlantic}>{showHistory ? 'Show fewer sessions' : `Show all ${history.length} sessions`}</AppText></Pressable>}
              </Section>}
            </>)}

            {strengthDetail === 'bodyweight' && <>
              <View style={styles.panelIntro}><AppText variant="section">Body weight over time</AppText><AppText variant="body" color={colors.muted}>Only your own recorded readings appear here. Daily fluctuations are normal; no goal or interpretation is imposed.</AppText></View>
              {bodyWeightHistory.length ? <><View style={styles.primaryMeasure}><AppText variant="caption" color={colors.muted}>LATEST READING IN THIS PERIOD</AppText><View style={styles.measureRow}><AppText variant="stat">{bodyWeightHistory.at(-1)?.kg.toLocaleString('en-IE')}</AppText><AppText variant="section" color={colors.muted}>kg</AppText></View><AppText variant="body" color={colors.muted}>{displayDay(bodyWeightHistory.at(-1)!.day)}</AppText></View><Section title="Your weight graph"><ProgressLineChart key={`bodyweight-${range.start}-${range.end}`} label="Body-weight progression" points={bodyWeightHistory.map((entry) => ({ id: entry.day, day: entry.day, value: entry.kg }))} unit="kg" /></Section></> : <View style={styles.emptyState}><AppText variant="bodyStrong">No body-weight readings in this period</AppText><AppText variant="body" color={colors.muted}>Add your first reading below, or choose a longer date range if you have recorded weights before.</AppText></View>}
              {!!training.bodyWeightEntries.length && <Section title="Recorded weigh-ins">
                {[...training.bodyWeightEntries].reverse().slice(0, 8).map((entry) => <View key={entry.day} style={styles.historyRow}>
                  <View style={{ flex: 1, gap: 3 }}><AppText variant="bodyStrong">{displayDay(entry.day)}</AppText><AppText variant="caption" color={colors.muted}>{entry.kg.toLocaleString('en-IE')} kg</AppText></View>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Edit weight for ${entry.day}`} onPress={() => { setWeightDayDraft(entry.day); setWeightKgDraft(String(entry.kg)); setWeightError(''); setWeightNotice(`Editing ${displayDay(entry.day)}. Save below to update.`); }} style={styles.rowAction}><AppText variant="bodyStrong" color={colors.atlantic}>Edit</AppText></Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Remove weight for ${entry.day}`} onPress={() => setPendingDeleteDay(entry.day)} style={styles.rowAction}><AppText variant="bodyStrong" color={colors.muted}>Remove</AppText></Pressable>
                </View>)}
                {training.bodyWeightEntries.length > 8 && <AppText variant="caption" color={colors.muted}>Showing the 8 most recent weigh-ins. You can enter an older date below to update it.</AppText>}
              </Section>}
              <Section title="Add or update a reading">
                <AppText variant="body" color={colors.muted}>Choose a date and weight. Saving a date you have used before updates its reading.</AppText>
                <View style={styles.dateFields}>
                  <View style={styles.dateField}><AppText variant="caption" color={colors.muted}>DATE</AppText><TextInput accessibilityLabel="Body-weight reading date" value={weightDayDraft} onChangeText={(text) => { setWeightDayDraft(text); setWeightError(''); setWeightNotice(''); }} placeholder="YYYY-MM-DD" placeholderTextColor={colors.muted} autoCapitalize="none" style={styles.dateInput} /></View>
                  <View style={styles.dateField}><AppText variant="caption" color={colors.muted}>WEIGHT (KG)</AppText><TextInput accessibilityLabel="Body weight in kilograms" value={weightKgDraft} onChangeText={(text) => { setWeightKgDraft(text); setWeightError(''); setWeightNotice(''); }} keyboardType="decimal-pad" placeholder="e.g. 72.4" placeholderTextColor={colors.muted} style={styles.dateInput} /></View>
                </View>
                {!!weightError && <AppText variant="body" color="#A14B3F">{weightError}</AppText>}
                {!!weightNotice && <AppText variant="body" color={colors.atlantic}>{weightNotice}</AppText>}
                <Pressable accessibilityRole="button" onPress={saveBodyWeight} style={styles.actionButton}><AppText variant="bodyStrong" color={colors.white}>Save body weight</AppText></Pressable>
              </Section>
            </>}
          </View>}

          {activeView === 1 && <View style={styles.panel}>
            <View style={styles.panelIntro}><AppText variant="eyebrow" color={colors.atlantic}>CONSISTENCY</AppText><AppText variant="section">Training frequency</AppText><AppText variant="body" color={colors.muted}>Only finished, saved workouts contribute to these numbers. A scheduled session alone is not a completion.</AppText></View>
            <View style={styles.twoMetrics}><View style={styles.metricHalf}><AppText variant="stat">{summary.completedSessions}</AppText><AppText variant="body" color={colors.muted}>Workouts completed</AppText></View><View style={[styles.metricHalf, styles.metricDivider]}><AppText variant="stat">{summary.activeDays}</AppText><AppText variant="body" color={colors.muted}>Different training days</AppText></View></View>
            <Section title="Compared with the preceding period"><AppText variant="bodyStrong">{summary.completedSessions} now · {summary.previousSessions} before</AppText><AppText variant="body" color={colors.muted}>The previous period is the same number of days, immediately before the dates selected above. This is a count, not a judgement about your training.</AppText></Section>
            <Section title="Your calendar plan">{summary.plannedSessions ? <><AppText variant="bodyStrong">{summary.completedPlanned} of {summary.plannedSessions} saved calendar sessions completed</AppText><AppText variant="body" color={colors.muted}>Only workouts you added to the calendar are included in this comparison. Other logged sessions still count toward the total above.</AppText></> : <AppText variant="body" color={colors.muted}>There are no saved planned sessions in this period. You can still track completed workouts without a calendar plan.</AppText>}</Section>
            <Section title={`Workouts by ${grouped.unit}`}>
              {visibleBuckets.map((bucket) => <View key={bucket.key} style={styles.bucketRow}><AppText variant="caption" color={colors.muted} style={styles.bucketLabel}>{bucket.label}</AppText><View style={styles.bucketTrack}>{bucket.count > 0 && <View style={[styles.bucketFill, { width: `${100 * bucket.count / maxBucket}%` }]} />}</View><AppText variant="bodyStrong" style={styles.bucketCount}>{bucket.count}</AppText></View>)}
              {grouped.buckets.length > 8 && <Pressable accessibilityRole="button" accessibilityState={{ expanded: showAllBuckets }} onPress={() => setShowAllBuckets((current) => !current)} style={styles.textAction}><AppText variant="bodyStrong" color={colors.atlantic}>{showAllBuckets ? 'Show recent periods' : `View all ${grouped.buckets.length} periods`}</AppText></Pressable>}
              <AppText variant="caption" color={colors.muted}>Every bar represents an actual saved workout count. Zero means no completed record in that interval.</AppText>
            </Section>
          </View>}

          {activeView === 2 && <View style={styles.panel}>
            <View style={styles.panelIntro}><AppText variant="eyebrow" color={colors.atlantic}>NUTRITION</AppText><AppText variant="section">Your food diary over time</AppText><AppText variant="body" color={colors.muted}>See calories and macros from foods you recorded. Estimates reflect your entries, not a complete picture of everything you ate.</AppText></View>
            {nutrition.status === 'loading' && <View style={styles.emptyState}><ActivityIndicator color={colors.atlantic} /><AppText variant="body" color={colors.muted}>Reading your saved food diary…</AppText></View>}
            {nutrition.status === 'error' && <View style={styles.emptyState}><AppText variant="bodyStrong">Food diary unavailable</AppText><AppText variant="body" color={colors.muted}>Saved Nutrition data could not be read. Your records have not been changed. Open your diary to check its storage warning.</AppText><Pressable accessibilityRole="button" onPress={openFoodDiary} style={styles.actionButton}><AppText variant="bodyStrong" color={colors.white}>Open food diary</AppText></Pressable></View>}
            {nutrition.status === 'ready' && loggedDays.length === 0 && <View style={styles.emptyState}><AppText variant="bodyStrong">No food entries in this period</AppText><AppText variant="body" color={colors.muted}>{nutrition.entries.length ? 'You have food logs on other dates. Try a longer date range or add a new entry.' : 'Log a recipe, search for a food, or add your own entry. Your nutrition progress will appear here.'}</AppText><Pressable accessibilityRole="button" onPress={openFoodDiary} style={styles.actionButton}><AppText variant="bodyStrong" color={colors.white}>Open food diary</AppText></Pressable></View>}
            {nutrition.status === 'ready' && latestNutritionDay && <>
              <View style={styles.twoMetrics}>
                <View style={styles.metricHalf}><AppText variant="stat">{loggedDays.length}</AppText><AppText variant="body" color={colors.muted}>Days with food entries</AppText></View>
                <View style={[styles.metricHalf, styles.metricDivider]}><AppText variant="stat">{nutritionEntryCount}</AppText><AppText variant="body" color={colors.muted}>Food entries recorded</AppText></View>
              </View>
              <View style={styles.primaryMeasure}><AppText variant="caption" color={colors.muted}>MOST RECENT LOGGED DAY · {displayDay(latestNutritionDay.day).toUpperCase()}</AppText><View style={styles.measureRow}><AppText variant="stat">{nutrientValue(latestNutritionDay.kcal)}</AppText><AppText variant="section" color={colors.muted}>kcal</AppText></View><AppText variant="body" color={colors.muted}>{nutrientValue(latestNutritionDay.protein)} g protein · {nutrientValue(latestNutritionDay.carbs)} g carbs · {nutrientValue(latestNutritionDay.fat)} g fat</AppText></View>
              <Section title="Recorded nutrition trend">
                <View style={styles.detailTabs}>{nutritionMetrics.map((item) => <Pressable key={item.key} accessibilityRole="button" accessibilityState={{ selected: nutritionMetric === item.key }} onPress={() => setNutritionMetric(item.key)} style={[styles.detailTab, nutritionMetric === item.key && styles.detailTabSelected]}><AppText variant="bodyStrong" color={nutritionMetric === item.key ? colors.white : colors.atlantic}>{item.label}</AppText></Pressable>)}</View>
                <ProgressLineChart key={`nutrition-${nutritionMetric}-${range.start}-${range.end}`} label={`Logged ${selectedNutritionMetric.label.toLowerCase()} by day`} points={nutritionChartPoints(loggedDays, nutritionMetric)} unit={selectedNutritionMetric.unit} />
                <AppText variant="bodyStrong">Average on logged days: {nutritionAverage === null ? '—' : nutrientValue(nutritionAverage)} {selectedNutritionMetric.unit}</AppText>
                <AppText variant="caption" color={colors.muted}>This average includes only dates with an entry; it is not an estimate of your daily intake. Unlogged days are omitted, not counted as zero.</AppText>
              </Section>
              <Section title="Recent logged days">
                {[...loggedDays].reverse().slice(0, 6).map((day) => <View key={day.day} style={styles.historyRow}><View style={{ flex: 1, gap: spacing.x1 }}><AppText variant="bodyStrong">{displayDay(day.day)}</AppText><AppText variant="caption" color={colors.muted}>{day.entryCount} {day.entryCount === 1 ? 'entry' : 'entries'} · {nutrientValue(day.protein)} g protein</AppText></View><AppText variant="bodyStrong">{nutrientValue(day.kcal)} kcal</AppText></View>)}
              </Section>
              <Pressable accessibilityRole="button" onPress={openFoodDiary} style={styles.actionButton}><AppText variant="bodyStrong" color={colors.white}>Review food diary</AppText></Pressable>
              <AppText variant="caption" color={colors.muted}>Nutrient values are estimates based on the foods and quantities you logged. FitFlow has not set daily nutrition targets or assessed dietary adherence.</AppText>
            </>}
          </View>}
        </View>
        <AppText variant="caption" color={colors.muted} style={styles.footer}>Progress is calculated from records on this device. The assistant does not change goals or routines automatically.</AppText>
        <View style={{ height: 100 }} />
      </ScrollView>
      <FloatingAssistantButton />
      <BottomNavigation activeTab="Progress" onPendingTab={setNotice} />
      <PrototypeNotice destination={notice} onDismiss={() => setNotice(null)} />
    </View>

    <Modal transparent visible={exerciseModalOpen} animationType="slide" onRequestClose={() => setExerciseModalOpen(false)}><View style={styles.modalOverlay}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close exercise chooser" onPress={() => setExerciseModalOpen(false)} style={StyleSheet.absoluteFill} />
      <View style={styles.modalSheet}><View style={styles.modalHeading}><AppText variant="section">Choose an exercise</AppText><Pressable accessibilityRole="button" accessibilityLabel="Close chooser" onPress={() => setExerciseModalOpen(false)} style={styles.closeButton}><Ionicons name="close" size={23} color={colors.ink} /></Pressable></View><TextInput accessibilityLabel="Search logged exercises" value={exerciseSearch} onChangeText={setExerciseSearch} placeholder="Search your logged exercises" placeholderTextColor={colors.muted} style={styles.searchInput} /><ScrollView keyboardShouldPersistTaps="handled" style={styles.modalList}>{filteredChoices.map((choice) => <Pressable key={choice.id} accessibilityRole="button" onPress={() => chooseExercise(choice.id)} style={styles.modalChoice}><AppText variant="bodyStrong" style={{ flex: 1 }}>{choice.name}</AppText>{choice.id === selectedExercise?.id && <Ionicons name="checkmark" color={colors.atlantic} size={20} />}</Pressable>)}{!filteredChoices.length && <AppText variant="body" color={colors.muted}>No matching exercises in your workout records.</AppText>}</ScrollView></View>
    </View></Modal>
    <Modal transparent visible={workoutModalOpen} animationType="slide" onRequestClose={() => setWorkoutModalOpen(false)}><View style={styles.modalOverlay}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close workout chooser" onPress={() => setWorkoutModalOpen(false)} style={StyleSheet.absoluteFill} />
      <View style={styles.modalSheet}><View style={styles.modalHeading}><AppText variant="section">Choose a workout</AppText><Pressable accessibilityRole="button" accessibilityLabel="Close chooser" onPress={() => setWorkoutModalOpen(false)} style={styles.closeButton}><Ionicons name="close" size={23} color={colors.ink} /></Pressable></View><AppText variant="body" color={colors.muted}>Only workouts you have completed and saved appear here.</AppText><ScrollView style={styles.modalList}>{workoutChoices.map((item) => <Pressable key={item.id} accessibilityRole="button" onPress={() => { setSelectedWorkoutId(item.id); setWorkoutMetric('volume'); setWorkoutModalOpen(false); }} style={styles.modalChoice}><AppText variant="bodyStrong" style={{ flex: 1 }}>{item.title}</AppText>{item.id === selectedWorkout?.id && <Ionicons name="checkmark" color={colors.atlantic} size={20} />}</Pressable>)}</ScrollView></View>
    </View></Modal>
    <Modal transparent visible={pendingDeleteDay !== null} animationType="fade" onRequestClose={() => setPendingDeleteDay(null)}><View style={styles.modalOverlay}>
      <Pressable accessibilityRole="button" accessibilityLabel="Cancel deleting reading" onPress={() => setPendingDeleteDay(null)} style={StyleSheet.absoluteFill} />
      <View style={styles.modalSheet}><AppText variant="section">Remove this weigh-in?</AppText><AppText variant="body" color={colors.muted}>The reading for {pendingDeleteDay ? displayDay(pendingDeleteDay) : ''} will be removed from your progress graph.</AppText><Pressable accessibilityRole="button" onPress={() => { if (pendingDeleteDay) training.removeBodyWeight(pendingDeleteDay); setPendingDeleteDay(null); setWeightNotice('Reading removed.'); }} style={styles.removeAction}><AppText variant="bodyStrong" color={colors.white}>Remove reading</AppText></Pressable><Pressable accessibilityRole="button" onPress={() => setPendingDeleteDay(null)} style={styles.textAction}><AppText variant="bodyStrong" color={colors.atlantic}>Keep reading</AppText></Pressable></View>
    </View></Modal>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas }, shell: { flex: 1 },
  content: { width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center' },
  header: { marginTop: spacing.x6, marginBottom: spacing.x6, gap: spacing.x1 }, headerTitle: { fontSize: 36, lineHeight: 42, fontStyle: 'italic' },
  warning: { borderLeftWidth: 3, borderColor: '#A14B3F', padding: spacing.x4, gap: spacing.x2 },
  periodGroup: { marginTop: spacing.x6, gap: spacing.x3, paddingBottom: spacing.x6 },
  periodOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x2 },
  periodButton: { minHeight: 44, borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, paddingHorizontal: spacing.x3, justifyContent: 'center' },
  periodSelected: { backgroundColor: colors.atlantic, borderColor: colors.atlantic },
  customDates: { gap: spacing.x3, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingTop: spacing.x4 },
  dateFields: { flexDirection: 'row', gap: spacing.x2 }, dateField: { flex: 1, gap: spacing.x1 },
  dateInput: { minHeight: 48, borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, paddingHorizontal: spacing.x2, color: colors.ink, fontSize: 16, backgroundColor: colors.surface },
  applyDates: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  viewTabs: { flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.line },
  viewTab: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderColor: 'transparent' },
  viewTabSelected: { borderColor: colors.atlantic },
  viewInstructions: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.x3 },
  viewBody: { minHeight: 410 }, panel: { gap: spacing.x5, paddingTop: spacing.x4 }, panelIntro: { gap: spacing.x2 },
  detailTabs: { flexDirection: 'row', gap: spacing.x2, flexWrap: 'wrap' },
  detailTab: { minHeight: 44, paddingHorizontal: spacing.x3, borderRadius: radius.small, borderWidth: 1, borderColor: colors.line, justifyContent: 'center', alignItems: 'center' },
  detailTabSelected: { backgroundColor: colors.atlantic, borderColor: colors.atlantic },
  metricSwitch: { flexDirection: 'row', gap: spacing.x2 },
  metricOption: { minHeight: 44, paddingHorizontal: spacing.x3, borderRadius: radius.small, borderWidth: 1, borderColor: colors.line, justifyContent: 'center', alignItems: 'center' },
  metricOptionActive: { backgroundColor: colors.atlantic, borderColor: colors.atlantic },
  section: { gap: spacing.x3, borderTopWidth: 1, borderColor: colors.line, paddingTop: spacing.x5, marginTop: spacing.x2 },
  sectionTitle: { fontSize: 23, lineHeight: 30 },
  emptyState: { borderTopWidth: 1, borderColor: colors.line, marginTop: spacing.x2, paddingTop: spacing.x5, gap: spacing.x3 },
  actionButton: { backgroundColor: colors.atlantic, minHeight: 53, paddingHorizontal: spacing.x4, borderRadius: radius.small, alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch' },
  exerciseSelector: { flexDirection: 'row', alignItems: 'center', minHeight: 70, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, gap: spacing.x3 },
  selectorCopy: { flex: 1, gap: spacing.x1 }, primaryMeasure: { gap: spacing.x1 }, measureRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.x2 },
  textAction: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  goalEditor: { gap: spacing.x3 }, goalInput: { minHeight: 50, borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, paddingHorizontal: spacing.x3, backgroundColor: colors.surface, fontSize: 18, color: colors.ink },
  historyRow: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: spacing.x3, paddingVertical: spacing.x2, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  rowAction: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center' },
  removeAction: { minHeight: 52, backgroundColor: '#8A433D', borderRadius: radius.small, justifyContent: 'center', alignItems: 'center', marginTop: spacing.x2 },
  twoMetrics: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingVertical: spacing.x5 },
  metricHalf: { flex: 1, gap: spacing.x1 }, metricDivider: { borderLeftWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingLeft: spacing.x4 },
  bucketRow: { flexDirection: 'row', alignItems: 'center', minHeight: 40, gap: spacing.x3 }, bucketLabel: { width: 78 },
  bucketTrack: { height: 9, flex: 1, backgroundColor: colors.quiet, overflow: 'hidden', borderRadius: 3 }, bucketFill: { height: '100%', minWidth: 2, backgroundColor: colors.atlantic, borderRadius: 3 }, bucketCount: { width: 24, textAlign: 'right' },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line, marginTop: spacing.x8, paddingTop: spacing.x4 },
  modalOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: colors.surface, borderTopLeftRadius: radius.large, borderTopRightRadius: radius.large, paddingHorizontal: spacing.x5, paddingTop: spacing.x5, paddingBottom: spacing.x8, maxHeight: '80%', gap: spacing.x3 },
  modalHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, closeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  searchInput: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, minHeight: 50, paddingHorizontal: spacing.x3, fontSize: 16, color: colors.ink },
  modalList: { maxHeight: 390 }, modalChoice: { minHeight: 56, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line, flexDirection: 'row', alignItems: 'center', gap: spacing.x3 },
});
