import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Ionicons from '../components/AppIcon';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '../components/AppText';
import { ExerciseManagementSheet } from '../components/ExerciseManagementSheet';
import { RoutineTimeline } from '../components/RoutineTimeline';
import { colors, layout, radius, spacing, type as typography } from '../design/tokens';
import { upperA } from '../data/home';
import { useTraining, type SetLog, type WorkoutLogs, type WorkoutDraft } from '../state/TrainingContext';
import type { Exercise } from '../types/fitness';
import { dateKey, systemToday } from '../utils/calendar';
import { buildRoutineTimeline } from '../utils/routineTimeline';

type Phase = 'overview' | 'active' | 'finished';

const initialSets = (exercise: Exercise): SetLog[] => Array.from({ length: exercise.sets }, () => ({
  weight: exercise.id === 'bench' ? '60' : '',
  reps: exercise.reps,
  done: false,
}));
const clock = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

export default function WorkoutScreen() {
  const { sessionId } = useLocalSearchParams<{ sessionId?: string }>();
  // A refreshed preview URL may be normalised by a static host and lose its query.
  // With no session id, fall back to the clearly labelled sample workout.
  const training = useTraining();
  const session = sessionId ? training.getSessionById(sessionId) : training.getSession(upperA);
  const saved = session && training.draft?.sessionId === session.id ? training.draft : null;
  const [mountNow] = useState(Date.now);
  const secondsAway = saved?.phase === 'active' ? Math.max(0, Math.floor((mountNow - saved.savedAt) / 1000)) : 0;
  const exercises = session?.exercises ?? [];
  const linkedRoutineId = training.plannedWorkouts.find((item) => item.session.id === session?.id)?.routineId;
  const relatedTimeline = linkedRoutineId ? buildRoutineTimeline(linkedRoutineId, training.plannedWorkouts, training.records, dateKey(systemToday()), training.draft) : null;
  const hasRelatedDates = !!relatedTimeline && relatedTimeline.past.concat(relatedTimeline.upcoming).some((item) => item.sessionId !== session?.id);
  const deferredReview = linkedRoutineId ? training.records.find((item) => item.sessionId !== session?.id && training.reviewDecisions[item.sessionId] === 'deferred' && training.plannedWorkouts.some((planned) => planned.session.id === item.sessionId && planned.routineId === linkedRoutineId)) : undefined;
  const { width } = useWindowDimensions();
  const [phase, setPhase] = useState<Phase>(saved?.phase ?? 'overview');
  const [currentId, setCurrentId] = useState(saved?.currentId ?? session?.exercises[0]?.id ?? '');
  const [logs, setLogs] = useState<WorkoutLogs>(saved?.logs ?? {});
  const [elapsed, setElapsed] = useState((saved?.elapsed ?? 0) + secondsAway);
  const [restSeconds, setRestSeconds] = useState(Math.max(0, (saved?.restSeconds ?? 90) - (saved?.restRunning ? secondsAway : 0)));
  const [restMode, setRestMode] = useState<'Auto' | 'Manual'>(saved?.restMode ?? 'Auto');
  const [restRunning, setRestRunning] = useState(saved?.restRunning ?? false);
  const [notes, setNotes] = useState<Record<string, string>>(saved?.notes ?? {});
  const [gym, setGym] = useState(saved?.gym ?? '');
  const [reflection, setReflection] = useState(saved?.reflection ?? '');
  const [detailId, setDetailId] = useState<string | null>(null);
  const [listExpanded, setListExpanded] = useState(false);
  const [managerOpen, setManagerOpen] = useState(false);
  const [finishPrompt, setFinishPrompt] = useState(false);
  const [difficulty, setDifficulty] = useState<string | null>(saved?.difficulty ?? null);
  const [validation, setValidation] = useState<string | null>(null);

  const exercise = exercises.find((item) => item.id === currentId) ?? exercises[0];
  const visibleSets = exercise ? (logs[exercise.id] ?? initialSets(exercise)) : [];
  const nextSetIndex = visibleSets.findIndex((set) => !set.done);
  const totalSets = exercises.reduce((sum, item) => sum + item.sets, 0);
  const completedSets = exercises.reduce((sum, item) => sum + (logs[item.id] ?? []).filter((set) => set.done).length, 0);
  const currentIndex = exercise ? exercises.findIndex((item) => item.id === exercise.id) : 0;

  const draft: WorkoutDraft | null = session && phase !== 'finished' ? { sessionId: session.id, phase, currentId, logs, elapsed, restSeconds, restMode, restRunning, notes, gym, reflection, difficulty, savedAt: mountNow } : null;
  useEffect(() => {
    // Stamp the latest snapshot, not the screen mount time, so reopening does
    // not add elapsed time twice after a background pause or a page reload.
    // eslint-disable-next-line react-hooks/purity -- Timestamps belong to effects that persist state, not render.
    if (draft) training.setDraft({ ...draft, savedAt: Date.now() });
    // Only changes to actual draft fields should synchronize the active session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.id, phase, currentId, logs, elapsed, restSeconds, restMode, restRunning, notes, gym, reflection, difficulty, training.setDraft]);

  const saveRecord = (nextDifficulty = difficulty, nextReflection = reflection) => {
    if (!session) return;
    training.saveRecord({ sessionId: session.id, sessionTitle: session.title, completedAt: new Date().toISOString(), exercises: session.exercises.map((exercise) => ({ ...exercise })), logs, notes, gym: gym.trim(), reflection: nextReflection.trim(), difficulty: nextDifficulty });
  };
  const minimise = (destination: '/' | '/training' | '/nutrition' | '/progress') => {
    if (draft) training.setDraft({ ...draft, savedAt: Date.now() });
    router.replace(destination);
  };

  useEffect(() => {
    if (phase !== 'active') return;
    const id = setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => clearInterval(id);
  }, [phase]);
  useEffect(() => {
    if (phase !== 'active' || !restRunning || restSeconds <= 0) return;
    const id = setInterval(() => setRestSeconds((value) => Math.max(0, value - 1)), 1000);
    return () => clearInterval(id);
  }, [phase, restRunning, restSeconds]);

  const updateSet = (index: number, field: 'weight' | 'reps', value: string) => {
    if (!exercise) return;
    setValidation(null);
    setLogs((current) => ({
      ...current,
      [exercise.id]: (current[exercise.id] ?? initialSets(exercise)).map((set, position) => position === index ? { ...set, [field]: value, done: false } : set),
    }));
  };
  const markSet = (index: number) => {
    if (!exercise) return;
    const current = visibleSets[index];
    if (!current) return;
    if (!current.done && (!Number.isInteger(Number(current.reps)) || Number(current.reps) <= 0 || (current.weight.trim() && (!Number.isFinite(Number(current.weight)) || Number(current.weight) < 0)))) {
      setValidation('Enter valid reps and a non-negative weight to log this set.');
      return;
    }
    setValidation(null);
    setLogs((state) => ({
      ...state,
      [exercise.id]: (state[exercise.id] ?? initialSets(exercise)).map((set, position) => position === index ? { ...set, done: !set.done } : set),
    }));
    if (!current.done && restMode === 'Auto') {
      setRestSeconds(90);
      setRestRunning(true);
    }
  };

  if (!session) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.missing}><AppText variant="section">Workout unavailable</AppText><AppText variant="body">This workout could not be found. You can choose another one from Training.</AppText>
          <Pressable accessibilityRole="button" onPress={() => router.replace('/training')} style={styles.mainButton}><AppText color={colors.white} variant="bodyStrong">Back to Training</AppText></Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.shell}>
        <View style={[styles.header, { paddingHorizontal: width <= 370 ? spacing.x4 : spacing.x5 }]}>
          <Pressable accessibilityRole="button" accessibilityLabel={phase === 'active' ? 'Minimise workout to Training' : 'Back to Training'} onPress={() => phase === 'active' ? minimise('/training') : router.replace('/training')} style={styles.headerButton}><Ionicons name="chevron-back" size={27} color={colors.ink} /></Pressable>
          <AppText variant="section" style={styles.headerTitle}>{session.title}</AppText>
          {phase === 'active' ? (
            <Pressable accessibilityRole="button" onPress={() => setFinishPrompt(true)} style={styles.headerButton}><AppText variant="bodyStrong" color={colors.atlantic}>Finish</AppText></Pressable>
          ) : (
            <Pressable accessibilityRole="button" accessibilityLabel="Close workout preview and return to Training" onPress={() => minimise('/training')} style={styles.headerButton}>
              <AppText variant="bodyStrong" color={colors.atlantic}>Close</AppText>
            </Pressable>
          )}
        </View>

        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator contentContainerStyle={[styles.content, { paddingHorizontal: width <= 370 ? spacing.x4 : spacing.x5 }]}>
          {training.storageWarning && <View style={styles.storageWarning}><AppText variant="bodyStrong">Saving is unavailable</AppText><AppText variant="body">{training.storageWarning}</AppText></View>}
          {phase === 'overview' && (
            <View style={styles.overview}>
              <AppText variant="eyebrow" color={colors.muted}>BEFORE YOU START</AppText>
              <AppText variant="workout">{session.title}</AppText>
              <AppText variant="body" color={colors.muted}>{session.focus} · {session.type} · About {session.durationMinutes} min</AppText>
              <View style={styles.overviewSummary}>
                <View><AppText variant="stat">{exercises.length}</AppText><AppText variant="body" color={colors.muted}>Exercises</AppText></View>
                <View><AppText variant="stat">{totalSets}</AppText><AppText variant="body" color={colors.muted}>Planned sets</AppText></View>
              </View>
              <AppText variant="bodyStrong" style={styles.gymLabel}>Gym <AppText variant="caption" color={colors.muted}>(optional)</AppText></AppText>
              <TextInput accessibilityLabel="Gym name" value={gym} onChangeText={setGym} placeholder="Where are you training?" placeholderTextColor={colors.muted} style={styles.optionalInput} />
              <View style={styles.overviewList}>
                <View style={styles.overviewRow}><AppText variant="section" style={styles.smallerHeading}>Your session</AppText><Pressable accessibilityRole="button" onPress={() => setManagerOpen(true)} style={styles.textButton}><AppText color={colors.atlantic} variant="bodyStrong">Edit exercises</AppText></Pressable></View>
                {exercises.map((item, index) => (
                  <View key={item.id} style={styles.summaryRow}><AppText variant="caption" color={colors.muted} style={styles.itemIndex}>{index + 1}</AppText><AppText variant="bodyStrong" style={styles.summaryName}>{item.name}</AppText><AppText variant="caption" color={colors.muted}>{item.sets} × {item.reps}</AppText></View>
                ))}
                {exercises.length === 0 && <AppText variant="body" color={colors.muted}>Add an exercise to begin.</AppText>}
              </View>
              <Pressable accessibilityRole="button" disabled={!exercises.length} style={[styles.mainButton, !exercises.length && styles.disabled]} onPress={() => setPhase('active')}><AppText variant="bodyStrong" color={colors.white} style={styles.mainButtonLabel}>Begin workout</AppText></Pressable>
              {deferredReview && <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/review', params: { sessionId: deferredReview.sessionId } })} style={styles.deferredReview}>
                <AppText variant="bodyStrong" color={colors.atlantic}>Review the previous workout first</AppText>
                <Ionicons name="chevron-forward" size={20} color={colors.atlantic} />
              </Pressable>}
              <AppText variant="caption" color={colors.muted}>You control this session. No AI changes are applied automatically.</AppText>
              <View style={styles.leaveActions}>
                <Pressable accessibilityRole="button" onPress={() => minimise('/training')} style={styles.leaveButton}><Ionicons name="calendar-outline" size={20} color={colors.atlantic} /><AppText variant="bodyStrong" color={colors.atlantic}>Back to Training</AppText></Pressable>
                <Pressable accessibilityRole="button" onPress={() => minimise('/')} style={styles.leaveButton}><Ionicons name="home-outline" size={20} color={colors.atlantic} /><AppText variant="bodyStrong" color={colors.atlantic}>Go to Home</AppText></Pressable>
              </View>
              <AppText variant="caption" color={colors.muted}>You can leave this page without starting. Your plan will remain available.</AppText>
              {relatedTimeline && hasRelatedDates && <View style={styles.relatedSessions}>
                <AppText variant="section" style={styles.smallerHeading}>Other dates for {session.title}</AppText>
                <AppText variant="body" color={colors.muted}>Check previous logs or jump to an upcoming date. Your current workout stays unchanged.</AppText>
                <RoutineTimeline timeline={relatedTimeline} excludeSessionId={session.id} showEmpty={false} onOpenDate={(key) => {
                  if (draft) training.setDraft({ ...draft, savedAt: Date.now() });
                  router.replace({ pathname: '/training', params: { date: key } });
                }} />
              </View>}
            </View>
          )}

          {phase === 'active' && (
            <>
              <View style={styles.browseRow}>
                <Pressable accessibilityRole="button" onPress={() => minimise('/')} style={styles.browseAction}><Ionicons name="home-outline" size={17} color={colors.atlantic} /><AppText variant="caption" color={colors.atlantic}>Home</AppText></Pressable>
                <Pressable accessibilityRole="button" onPress={() => minimise('/training')} style={styles.browseAction}><Ionicons name="calendar-outline" size={17} color={colors.atlantic} /><AppText variant="caption" color={colors.atlantic}>Training</AppText></Pressable>
                <Pressable accessibilityRole="button" onPress={() => minimise('/nutrition')} style={styles.browseAction}><Ionicons name="restaurant-outline" size={17} color={colors.atlantic} /><AppText variant="caption" color={colors.atlantic}>Nutrition</AppText></Pressable>
                <Pressable accessibilityRole="button" onPress={() => minimise('/progress')} style={styles.browseAction}><Ionicons name="stats-chart-outline" size={17} color={colors.atlantic} /><AppText variant="caption" color={colors.atlantic}>Progress</AppText></Pressable>
              </View>
              <AppText variant="bodyStrong" style={styles.runningTitle}>Workout in progress  ·  {clock(elapsed)}</AppText>
              <AppText variant="body" color={colors.muted}>Exercise {exercises.length ? currentIndex + 1 : 0} of {exercises.length} · {completedSets} of {totalSets} sets completed</AppText>
              <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${totalSets ? 100 * completedSets / totalSets : 0}%` }]} /></View>

              {exercise ? (
                <>
                  <View style={styles.exerciseHeading}>
                    <Pressable accessibilityRole="button" accessibilityLabel={`View information and progression for ${exercise.name}`} onPress={() => { setDetailId(exercise.id); setManagerOpen(true); }} style={styles.exerciseTitleRow}>
                      <AppText variant="workout" style={[styles.exerciseTitle, { flex: 1 }]}>{exercise.name}</AppText>
                      <Ionicons name="information-circle-outline" size={25} color={colors.atlantic} />
                    </Pressable>
                    <AppText variant="body" color={colors.muted}>Target: {exercise.sets} sets × {exercise.reps} reps</AppText>
                    <Pressable accessibilityRole="button" onPress={() => setManagerOpen(true)} style={styles.manageRow}><Ionicons name="swap-horizontal" size={19} color={colors.atlantic} /><AppText variant="bodyStrong" color={colors.atlantic}>Manage or substitute exercise</AppText><Ionicons name="chevron-forward" size={18} color={colors.atlantic} /></Pressable>
                  </View>
                  <View style={styles.tableHead}>
                    <AppText variant="caption" color={colors.muted} style={styles.setCell}>SET</AppText>
                    <AppText variant="caption" color={colors.muted} style={styles.inputCell}>WEIGHT (kg)</AppText>
                    <AppText variant="caption" color={colors.muted} style={styles.inputCell}>REPS</AppText>
                    <AppText variant="caption" color={colors.muted} style={styles.doneCell}>DONE</AppText>
                  </View>
                  {visibleSets.map((set, index) => (
                    <View key={`${exercise.id}-${index}`} style={styles.setRow}>
                      <AppText variant="section" style={styles.setCell}>{index + 1}</AppText>
                      <TextInput value={set.weight} onChangeText={(value) => updateSet(index, 'weight', value)} keyboardType="decimal-pad" placeholder="—" placeholderTextColor={colors.muted} selectTextOnFocus accessibilityLabel={`Set ${index + 1} weight in kilograms`} style={[styles.setInput, styles.inputCell, set.done && styles.inputDone]} />
                      <TextInput value={set.reps} onChangeText={(value) => updateSet(index, 'reps', value)} keyboardType="number-pad" selectTextOnFocus accessibilityLabel={`Set ${index + 1} reps`} style={[styles.setInput, styles.inputCell, set.done && styles.inputDone]} />
                      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: set.done }} accessibilityLabel={`Set ${index + 1} ${set.done ? 'completed' : 'not completed'}`} onPress={() => markSet(index)} style={styles.doneCell}>
                        <View style={[styles.doneCircle, set.done && styles.doneActive]}>{set.done && <Ionicons name="checkmark" size={22} color={colors.white} />}</View>
                      </Pressable>
                    </View>
                  ))}
                  {validation && <AppText variant="caption" color="#A14B3F" style={styles.validation}>{validation}</AppText>}
                  <View style={styles.notesBlock}>
                    <AppText variant="bodyStrong">Notes for this exercise <AppText variant="caption" color={colors.muted}>(this session only)</AppText></AppText>
                    <TextInput accessibilityLabel={`Notes for ${exercise.name} in this session`} multiline value={notes[exercise.id] ?? ''} onChangeText={(value) => setNotes((current) => ({ ...current, [exercise.id]: value }))} placeholder="Technique, comfort, how it felt…" placeholderTextColor={colors.muted} style={[styles.optionalInput, styles.noteInput]} />
                  </View>
                  <View style={styles.restRow}>
                    <AppText variant="bodyStrong">Rest timer</AppText>
                    <AppText variant="section" style={styles.restTime} color={colors.atlantic}>{clock(restSeconds)}</AppText>
                    <Pressable accessibilityRole="button" accessibilityLabel={restRunning ? 'Pause rest timer' : 'Start rest timer'} onPress={() => setRestRunning((running) => !running)} style={styles.restIcon}><Ionicons name={restRunning ? 'pause' : 'play'} size={20} color={colors.ink} /></Pressable>
                    <Pressable accessibilityRole="button" accessibilityLabel="Reset rest timer" onPress={() => { setRestSeconds(90); setRestRunning(false); }} style={styles.restIcon}><Ionicons name="refresh" size={20} color={colors.ink} /></Pressable>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Rest timer ${restMode}, switch mode`} onPress={() => { setRestMode((mode) => mode === 'Auto' ? 'Manual' : 'Auto'); setRestRunning(false); }} style={styles.modeButton}><AppText variant="bodyStrong" color={colors.atlantic}>{restMode}</AppText><Ionicons name="chevron-down" size={16} color={colors.atlantic} /></Pressable>
                  </View>
                  {nextSetIndex >= 0 ? (
                    <Pressable accessibilityRole="button" onPress={() => markSet(nextSetIndex)} style={styles.mainButton}><AppText variant="bodyStrong" color={colors.white} style={styles.mainButtonLabel}>Log set {nextSetIndex + 1}</AppText></Pressable>
                  ) : (
                    <>
                      <Pressable accessibilityRole="button" onPress={() => { setListExpanded(true); if (currentIndex < exercises.length - 1) setCurrentId(exercises[currentIndex + 1].id); }} style={styles.mainButton}>
                        <AppText variant="bodyStrong" color={colors.white} style={styles.mainButtonLabel}>{currentIndex < exercises.length - 1 ? 'Next exercise' : 'Review all exercises'}</AppText>
                      </Pressable>
                      <Pressable accessibilityRole="button" onPress={() => setLogs((state) => ({ ...state, [exercise.id]: (state[exercise.id] ?? initialSets(exercise)).map((set, i, all) => i === all.length - 1 ? { ...set, done: false } : set) }))} style={styles.reopenAction}>
                        <Ionicons name="refresh-outline" size={18} color={colors.atlantic} /><AppText variant="bodyStrong" color={colors.atlantic}>Reopen exercise</AppText>
                      </Pressable>
                      <AppText variant="caption" color={colors.muted}>Reopens the final set without removing its weight, reps or notes.</AppText>
                    </>
                  )}
                </>
              ) : (
                <Pressable accessibilityRole="button" onPress={() => setManagerOpen(true)} style={styles.mainButton}><AppText variant="bodyStrong" color={colors.white}>Add an exercise</AppText></Pressable>
              )}
              <View style={styles.allExercises}>
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: listExpanded }} onPress={() => setListExpanded((open) => !open)} style={styles.allHeading}>
                  <AppText variant="section" style={styles.smallerHeading}>All exercises ({exercises.length})</AppText>
                  <Ionicons name={listExpanded ? 'chevron-up' : 'chevron-down'} size={22} color={colors.ink} />
                </Pressable>
                {listExpanded && exercises.map((item, index) => (
                  <Pressable accessibilityRole="button" accessibilityState={{ selected: exercise?.id === item.id }} key={item.id} onPress={() => { setCurrentId(item.id); setValidation(null); }} style={styles.allRow}>
                    <AppText variant="caption" color={colors.muted} style={styles.itemIndex}>{index + 1}</AppText>
                    <View style={styles.summaryName}><AppText variant="bodyStrong" color={item.id === exercise?.id ? colors.atlantic : colors.ink}>{item.name}</AppText><AppText variant="caption" color={colors.muted}>{(logs[item.id] ?? []).filter((set) => set.done).length}/{item.sets} sets done</AppText></View>
                    <Ionicons name="chevron-forward" size={18} color={colors.muted} />
                  </Pressable>
                ))}
                {listExpanded && <Pressable accessibilityRole="button" onPress={() => setManagerOpen(true)} style={styles.addExercise}><Ionicons name="add-circle-outline" size={20} color={colors.atlantic} /><AppText variant="bodyStrong" color={colors.atlantic}>Add, remove or substitute</AppText></Pressable>}
              </View>
            </>
          )}

          {phase === 'finished' && (
            <View style={styles.finished}>
              <Ionicons name="checkmark-circle-outline" size={50} color={colors.atlantic} />
              <AppText variant="workout">Workout finished</AppText>
              <AppText variant="body" color={colors.muted}>{completedSets} sets logged · {clock(elapsed)} elapsed</AppText>
              <AppText variant="section" style={styles.smallerHeading}>How did it feel? <AppText variant="caption" color={colors.muted}>(optional)</AppText></AppText>
              <View style={styles.difficultyRow}>{['Easy', 'About right', 'Hard'].map((option) => <Pressable key={option} accessibilityRole="button" accessibilityState={{ selected: difficulty === option }} onPress={() => setDifficulty(option)} style={[styles.difficultyButton, difficulty === option && styles.difficultySelected]}><AppText variant="bodyStrong" color={difficulty === option ? colors.white : colors.ink}>{option}</AppText></Pressable>)}</View>
              <AppText variant="bodyStrong">Gym <AppText variant="caption" color={colors.muted}>(optional)</AppText></AppText>
              <TextInput accessibilityLabel="Gym for this workout" value={gym} onChangeText={setGym} placeholder="Gym name" placeholderTextColor={colors.muted} style={styles.optionalInput} />
              <AppText variant="section" style={styles.smallerHeading}>Anything to consider next time?</AppText>
              <AppText variant="body" color={colors.muted}>You can mention muscles to focus on, fatigue, equipment, or anything else. Feedback is optional.</AppText>
              <TextInput accessibilityLabel="Post-workout reflection for future suggestions" value={reflection} onChangeText={setReflection} multiline placeholder="e.g. I'd like more upper-back work next time…" placeholderTextColor={colors.muted} style={[styles.optionalInput, styles.reflectionInput]} />
              <AppText variant="caption" color={colors.muted}>Saved with this session. Later, AI may use it to propose a change for your approval, never to modify your routine silently.</AppText>
              <Pressable accessibilityRole="button" onPress={() => { saveRecord(); training.setReviewDecision(session.id, 'deferred'); training.setDraft(null); router.replace('/'); }} style={styles.mainButton}><AppText variant="bodyStrong" color={colors.white} style={styles.mainButtonLabel}>Save workout and go Home</AppText></Pressable>
              <View style={styles.reviewSection}>
                <AppText variant="section" style={styles.smallerHeading}>Review your next workout</AppText>
                <AppText variant="body" color={colors.muted}>Compare your logged sets with previous sessions and review a possible next step. No routine changes happen automatically.</AppText>
                <Pressable accessibilityRole="button" onPress={() => { saveRecord(); training.setDraft(null); router.push({ pathname: '/review', params: { sessionId: session.id } }); }} style={styles.cancelButton}><AppText variant="bodyStrong" color={colors.atlantic}>Review now</AppText></Pressable>
                <Pressable accessibilityRole="button" onPress={() => { saveRecord(); training.setReviewDecision(session.id, 'deferred'); training.setDraft(null); const planned = training.plannedWorkouts.find((item) => item.session.id === session.id); router.replace(planned ? { pathname: '/training', params: { date: planned.dateKey } } : '/training'); }} style={styles.cancelButton}><AppText variant="bodyStrong" color={colors.atlantic}>Save and review later</AppText></Pressable>
              </View>
            </View>
          )}
          <View style={styles.bottomSpace} />
        </ScrollView>

        {finishPrompt && (
          <View style={styles.confirmOverlay}>
            <Pressable accessibilityLabel="Dismiss finish confirmation" onPress={() => setFinishPrompt(false)} style={StyleSheet.absoluteFill} />
            <View style={styles.confirmPanel}>
              <AppText variant="section">Finish workout?</AppText>
              <AppText variant="body" color={colors.muted}>{completedSets} of {totalSets} planned sets are logged. You can finish even if some sets are incomplete.</AppText>
              <Pressable accessibilityRole="button" onPress={() => { training.markComplete(session.id); saveRecord(); training.setDraft(null); setFinishPrompt(false); setRestRunning(false); setPhase('finished'); }} style={styles.mainButton}><AppText variant="bodyStrong" color={colors.white}>Finish now</AppText></Pressable>
              <Pressable accessibilityRole="button" onPress={() => setFinishPrompt(false)} style={styles.cancelButton}><AppText variant="bodyStrong" color={colors.atlantic}>Keep working out</AppText></Pressable>
            </View>
          </View>
        )}
        <ExerciseManagementSheet key={detailId ?? 'manager'} visible={managerOpen} onClose={() => { setManagerOpen(false); setDetailId(null); }} sessionTitle={session.title} exercises={exercises} customExercises={training.customExercises} onCreateExercise={training.createCustomExercise} initialDetailId={detailId} progression={Object.fromEntries(exercises.map((item) => [item.id, training.progressionFor(item.id)]))}
          loggedSetCounts={Object.fromEntries(Object.entries(logs).map(([id, sets]) => [id, sets.filter((set) => set.done).length]))}
          onAdd={(item) => training.addExercise(session, item)}
          onRemove={(id) => {
            training.removeExercise(session, id);
            setLogs((current) => { const next = { ...current }; delete next[id]; return next; });
            if (currentId === id) setCurrentId(exercises.find((item) => item.id !== id)?.id ?? '');
          }}
          onReplace={(id, item) => {
            training.replaceExercise(session, id, item);
            setLogs((current) => { const next = { ...current }; delete next[id]; return next; });
            if (currentId === id) setCurrentId(item.id);
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas }, shell: { flex: 1 },
  header: { minHeight: 69, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerButton: { minWidth: 58, minHeight: 44, justifyContent: 'center' },
  headerTitle: { fontSize: 24 },
  content: { width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center', paddingTop: spacing.x4 },
  storageWarning: { borderLeftWidth: 3, borderColor: '#A14B3F', padding: spacing.x4, gap: spacing.x2, backgroundColor: colors.quiet, marginBottom: spacing.x4 },
  overview: { gap: spacing.x3 },
  leaveActions: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line, marginTop: spacing.x5, paddingTop: spacing.x2, gap: spacing.x1 },
  leaveButton: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: spacing.x3 },
  relatedSessions: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingTop: spacing.x5, marginTop: spacing.x6, gap: spacing.x3 },
  overviewSummary: { flexDirection: 'row', gap: spacing.x8, paddingTop: spacing.x5 },
  deferredReview: { minHeight: 49, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  gymLabel: { marginTop: spacing.x3 },
  optionalInput: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, minHeight: 51, fontSize: 16, color: colors.ink, padding: spacing.x3 },
  overviewList: { marginTop: spacing.x6 },
  overviewRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.x3 },
  smallerHeading: { fontSize: 22, lineHeight: 28 },
  textButton: { minHeight: 44, justifyContent: 'center' },
  summaryRow: { minHeight: 62, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line, flexDirection: 'row', alignItems: 'center', gap: spacing.x3 },
  itemIndex: { width: 19, textAlign: 'center' }, summaryName: { flex: 1 },
  runningTitle: { marginTop: spacing.x2, marginBottom: spacing.x2, fontSize: 21 },
  browseRow: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingBottom: spacing.x3, marginBottom: spacing.x3 },
  browseAction: { flexDirection: 'row', gap: 5, alignItems: 'center', minHeight: 44, paddingHorizontal: spacing.x1 },
  progressTrack: { height: 7, backgroundColor: colors.line, borderRadius: radius.circle, marginTop: spacing.x5, overflow: 'hidden' },
  progressFill: { backgroundColor: colors.atlantic, height: '100%' },
  exerciseHeading: { marginTop: spacing.x8, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingTop: spacing.x6, gap: spacing.x2 },
  exerciseTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.x2 },
  exerciseTitle: { fontSize: 36, lineHeight: 42 },
  manageRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.x2, minHeight: 56, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, marginTop: spacing.x3 },
  tableHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.x2, marginTop: spacing.x5, minHeight: 38 },
  setCell: { width: 40, textAlign: 'center' },
  inputCell: { flex: 1, flexBasis: 0, minWidth: 0, textAlign: 'center' },
  doneCell: { width: 49, alignItems: 'center', justifyContent: 'center' },
  setRow: { flexDirection: 'row', gap: spacing.x2, alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line, minHeight: 71 },
  setInput: { borderWidth: 1, borderColor: '#AAB9BD', borderRadius: radius.small, height: 47, color: colors.ink, fontSize: 21, fontFamily: typography.medium, paddingHorizontal: spacing.x1 },
  inputDone: { backgroundColor: colors.quiet, borderColor: colors.line },
  doneCircle: { width: 31, height: 31, borderWidth: 2, borderColor: colors.muted, borderRadius: radius.circle, alignItems: 'center', justifyContent: 'center' },
  doneActive: { backgroundColor: colors.atlantic, borderColor: colors.atlantic },
  validation: { marginTop: spacing.x2 },
  notesBlock: { gap: spacing.x2, marginTop: spacing.x6 },
  noteInput: { minHeight: 78, textAlignVertical: 'top' },
  restRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.x6, marginBottom: spacing.x6, gap: spacing.x2, flexWrap: 'wrap' },
  restTime: { fontSize: 23, lineHeight: 30 },
  restIcon: { width: 36, height: 36, backgroundColor: colors.quiet, borderRadius: radius.circle, alignItems: 'center', justifyContent: 'center' },
  modeButton: { flexDirection: 'row', gap: 2, alignItems: 'center', minHeight: 42 },
  mainButton: { backgroundColor: colors.atlantic, borderRadius: radius.small, minHeight: 57, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.x4, marginTop: spacing.x4 },
  mainButtonLabel: { fontSize: 19 }, disabled: { opacity: 0.4 },
  reopenAction: { minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.x2, marginTop: spacing.x3 },
  allExercises: { marginTop: spacing.x7, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  allHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 68 },
  allRow: { flexDirection: 'row', alignItems: 'center', minHeight: 66, gap: spacing.x3, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  addExercise: { minHeight: 55, flexDirection: 'row', alignItems: 'center', gap: spacing.x2 },
  finished: { gap: spacing.x4, marginTop: spacing.x8 },
  reviewSection: { borderTopWidth: 1, borderColor: colors.line, paddingTop: spacing.x5, marginTop: spacing.x3, gap: spacing.x3 },
  reflectionInput: { minHeight: 112, textAlignVertical: 'top' },
  difficultyRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x2 },
  difficultyButton: { borderWidth: 1, borderColor: colors.line, minHeight: 44, borderRadius: radius.small, paddingHorizontal: spacing.x3, justifyContent: 'center' },
  difficultySelected: { backgroundColor: colors.atlantic, borderColor: colors.atlantic },
  confirmOverlay: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  confirmPanel: { backgroundColor: colors.surface, borderTopLeftRadius: radius.large, borderTopRightRadius: radius.large, padding: spacing.x6, gap: spacing.x4 },
  cancelButton: { minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  missing: { flex: 1, justifyContent: 'center', padding: spacing.x6, gap: spacing.x4 },
  bottomSpace: { height: 65 },
});
