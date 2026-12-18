import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Ionicons from './AppIcon';
import { AppText } from './AppText';
import { bodyPartOptions, equipmentOptions, exerciseCatalog, filterExercises, liftTypeOptions, substitutionOptions, type ExerciseFilters } from '../data/exercises';
import { colors, layout, radius, spacing } from '../design/tokens';
import { suggestAlternativeExercises, type RecommendationSource } from '../utils/exerciseRecommendations';
import type { NewExercise } from '../state/TrainingContext';
import type { Exercise } from '../types/fitness';

type Props = {
  visible: boolean;
  onClose: () => void;
  sessionTitle: string;
  exercises: Exercise[];
  onAdd: (exercise: Exercise) => void;
  onRemove: (exerciseId: string) => void;
  onReplace: (oldId: string, replacement: Exercise) => void;
  loggedSetCounts?: Record<string, number>;
  initialDetailId?: string | null;
  progression?: Record<string, string[]>;
  customExercises: Exercise[];
  onCreateExercise: (exercise: NewExercise) => Exercise;
};
type Mode = 'list' | 'add' | 'create' | 'substitute' | 'remove' | 'detail' | 'review';
const emptyFilters: ExerciseFilters = { query: '', muscles: [], equipment: [], liftType: '' };

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[styles.chip, selected && styles.chipSelected]}>
    <AppText variant="caption" color={selected ? colors.white : colors.ink}>{label}</AppText>
  </Pressable>;
}

export function ExerciseManagementSheet({ visible, onClose, sessionTitle, exercises, onAdd, onRemove, onReplace, loggedSetCounts = {}, initialDetailId, progression = {}, customExercises, onCreateExercise }: Props) {
  const [mode, setMode] = useState<Mode>(initialDetailId ? 'detail' : 'list');
  const [previousMode, setPreviousMode] = useState<Mode>('list');
  const [target, setTarget] = useState<Exercise | null>(initialDetailId ? (exerciseCatalog.find((item) => item.id === initialDetailId) ?? exercises.find((item) => item.id === initialDetailId) ?? null) : null);
  const [candidate, setCandidate] = useState<Exercise | null>(null);
  const [filters, setFilters] = useState<ExerciseFilters>(emptyFilters);
  const [newName, setNewName] = useState('');
  const [newMuscles, setNewMuscles] = useState<string[]>([]);
  const [newEquipment, setNewEquipment] = useState('');
  const [newType, setNewType] = useState<'Compound' | 'Isolation' | ''>('');
  const [newMovement, setNewMovement] = useState('');
  const [newSets, setNewSets] = useState('3');
  const [newReps, setNewReps] = useState('10');
  const [formError, setFormError] = useState('');
  const [alternativeRequest, setAlternativeRequest] = useState('');
  const [suggestedAlternatives, setSuggestedAlternatives] = useState<Exercise[]>([]);
  const [suggestionSource, setSuggestionSource] = useState<RecommendationSource>('local-preview');
  const [suggestionError, setSuggestionError] = useState('');
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);

  const startCreating = () => {
    setNewName(''); setNewMuscles([]); setNewEquipment(''); setNewType('');
    setNewMovement(''); setNewSets('3'); setNewReps('10'); setFormError(''); setMode('create');
  };
  const createExercise = (addToSession: boolean) => {
    const name = newName.trim();
    const sets = Number(newSets);
    const reps = Number(newReps);
    if (name.length < 3) { setFormError('Give the exercise a name of at least 3 characters.'); return; }
    if ([...exerciseCatalog, ...customExercises].some((entry) => entry.name.trim().toLowerCase() === name.toLowerCase())) { setFormError('An exercise with that name already exists. Find it in the list instead.'); return; }
    if (!newMuscles.length || !newEquipment || !newType) { setFormError('Choose a target muscle, movement type and equipment.'); return; }
    if (!Number.isInteger(sets) || sets < 1 || sets > 10 || !Number.isInteger(reps) || reps < 1 || reps > 100) { setFormError('Enter 1–10 sets and 1–100 reps.'); return; }
    const created = onCreateExercise({ name, muscles: newMuscles, equipment: newEquipment, liftType: newType, movement: newMovement.trim() || 'User-defined', sets, reps: String(reps) });
    if (addToSession) onAdd(created);
    close();
  };

  const close = () => { setMode('list'); setTarget(null); setCandidate(null); setFilters(emptyFilters); setSuggestedAlternatives([]); setAlternativeRequest(''); setSuggestionError(''); onClose(); };
  const goBack = () => {
    if (mode === 'detail') setMode(previousMode);
    else if (mode === 'review') setMode(target ? 'substitute' : 'add');
    else if (mode === 'create') setMode('add');
    else setMode('list');
    if (mode !== 'detail') setCandidate(null);
  };
  const openDetails = (exercise: Exercise, origin: Mode) => {
    const reference = [...exerciseCatalog, ...customExercises].find((entry) => entry.id === exercise.id);
    setCandidate(reference ? { ...reference, sets: exercise.sets, reps: exercise.reps } : exercise);
    setPreviousMode(origin); setMode('detail');
  };
  const startSubstitution = (exercise: Exercise) => {
    setTarget(exercise); setCandidate(null); setFilters(emptyFilters); setAlternativeRequest(''); setSuggestedAlternatives([]); setSuggestionError(''); setMode('substitute');
  };
  const findAlternatives = async () => {
    if (!target || suggestionsLoading) return;
    setSuggestionsLoading(true);
    const excluded = exercises.map((exercise) => exercise.id).filter((id) => id !== target.id);
    const result = await suggestAlternativeExercises(target, alternativeRequest, excluded, customExercises);
    setSuggestionsLoading(false);
    if ('error' in result) { setSuggestionError(result.error); setSuggestedAlternatives([]); return; }
    setSuggestionError(''); setSuggestionSource(result.source); setSuggestedAlternatives(result.exercises); setFilters(emptyFilters);
  };
  const toggleMulti = (key: 'muscles' | 'equipment', value: string) => setFilters((old) => ({ ...old, [key]: old[key].includes(value) ? old[key].filter((entry) => entry !== value) : [...old[key], value] }));

  const available = useMemo(() => {
    if (mode === 'substitute' || (mode === 'review' && target)) {
      if (!target) return [];
      const excluded = exercises.map((item) => item.id).filter((id) => id !== target.id);
      const curated = substitutionOptions(target, excluded, customExercises).map((option) => option.alternative);
      const merged = [...suggestedAlternatives.filter((item) => !excluded.includes(item.id)), ...curated];
      return filterExercises(merged.filter((item, index) => merged.findIndex((first) => first.id === item.id) === index), filters);
    }
    return filterExercises([...exerciseCatalog, ...customExercises].filter((item) => !exercises.some((existing) => existing.id === item.id)), filters);
  }, [mode, target, exercises, filters, customExercises, suggestedAlternatives]);

  const suggestion = target && candidate ? substitutionOptions(target, [], customExercises).find((option) => option.alternative.id === candidate.id) : undefined;
  const activeDetails = candidate ?? target;
  const heading = mode === 'list' ? `Exercises in ${sessionTitle}` : mode === 'add' ? 'Find an exercise' : mode === 'create' ? 'Create your exercise' : mode === 'substitute' ? 'Choose a substitute' : mode === 'remove' ? 'Remove exercise?' : mode === 'review' ? 'Review replacement' : 'Exercise details';

  return <Modal visible={visible} transparent animationType="slide" onRequestClose={close} statusBarTranslucent>
    <View style={styles.backdrop}>
      <Pressable accessibilityLabel="Close exercise list" onPress={close} style={StyleSheet.absoluteFill} />
      <View style={styles.sheet}>
        <View style={styles.grabber} />
        <View style={styles.headingRow}>
          {mode !== 'list' && <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={goBack} style={styles.iconButton}><Ionicons name="chevron-back" size={24} color={colors.ink} /></Pressable>}
          <View style={styles.headingText}>
            <AppText variant="section" style={styles.title}>{heading}</AppText>
            <AppText variant="caption" color={colors.muted}>{mode === 'list' ? `${exercises.length} in this session` : mode === 'substitute' ? `For ${target?.name ?? ''} · review before replacing` : 'Review before changing your workout'}</AppText>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} style={styles.iconButton}><Ionicons name="close" size={24} color={colors.ink} /></Pressable>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator contentContainerStyle={styles.scrollContent}>
          {mode === 'list' && <>
            {exercises.map((exercise) => <View key={exercise.id} style={styles.exerciseRow}>
              <Pressable accessibilityRole="button" accessibilityLabel={`View ${exercise.name} information`} onPress={() => { setTarget(exercise); openDetails(exercise, 'list'); }} style={styles.exerciseLabel}>
                <AppText variant="bodyStrong">{exercise.name}</AppText><AppText variant="caption" color={colors.muted}>{exercise.sets} × {exercise.reps} · {exerciseCatalog.find((item) => item.id === exercise.id)?.equipment ?? exercise.equipment ?? 'Equipment not specified'}</AppText>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={`Substitute ${exercise.name}`} onPress={() => startSubstitution(exercise)} style={styles.iconButton}><Ionicons name="swap-horizontal-outline" size={22} color={colors.atlantic} /></Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${exercise.name}`} onPress={() => { setTarget(exercise); setMode('remove'); }} style={styles.iconButton}><Ionicons name="trash-outline" size={20} color={colors.muted} /></Pressable>
            </View>)}
            <Pressable accessibilityRole="button" onPress={() => { setTarget(null); setFilters(emptyFilters); setMode('add'); }} style={styles.addRow}><Ionicons name="add-circle-outline" size={22} color={colors.atlantic} /><AppText variant="bodyStrong" color={colors.atlantic}>Add exercise</AppText></Pressable>
          </>}

          {(mode === 'add' || mode === 'substitute') && <>
            <View style={styles.searchRow}><Ionicons name="search-outline" color={colors.muted} size={20} /><TextInput value={filters.query} onChangeText={(query) => setFilters((old) => ({ ...old, query }))} placeholder="Search exercises or muscles" placeholderTextColor={colors.muted} accessibilityLabel="Search exercises" style={styles.searchInput} /></View>
            {mode === 'substitute' && <View style={styles.suggestionTool}>
              <AppText variant="bodyStrong">Need a different option?</AppText>
              <AppText variant="caption" color={colors.muted}>Describe a preference or equipment constraint. Suggestions appear in the exercise list below.</AppText>
              <View style={styles.suggestionInputRow}>
                <TextInput accessibilityLabel="Describe alternative exercise needs" value={alternativeRequest} onChangeText={(value) => { setAlternativeRequest(value); setSuggestionError(''); }} placeholder="e.g. dumbbells only" placeholderTextColor={colors.muted} maxLength={250} style={styles.suggestionInput} />
                <Pressable accessibilityRole="button" accessibilityLabel="Suggest alternative exercises" disabled={suggestionsLoading} onPress={findAlternatives} style={[styles.suggestionAction, suggestionsLoading && { opacity: 0.5 }]}><AppText variant="bodyStrong" color={colors.white}>{suggestionsLoading ? 'Finding…' : 'Suggest'}</AppText></Pressable>
              </View>
              {!!suggestionError && <AppText variant="caption" color="#A14B3F">{suggestionError}</AppText>}
              {!!suggestedAlternatives.length && <AppText variant="caption" color={colors.muted}>{suggestedAlternatives.length} {suggestionSource === 'cloudflare-ai' ? 'AI-suggested' : 'locally matched'} alternatives moved to the top of this list. Select one to review.</AppText>}
            </View>}
            {mode === 'add' && <Pressable accessibilityRole="button" accessibilityLabel="Create a custom exercise" onPress={startCreating} style={styles.createLink}>
              <Ionicons name="create-outline" size={20} color={colors.atlantic} />
              <View style={{ flex: 1 }}><AppText variant="bodyStrong" color={colors.atlantic}>Create your own exercise</AppText><AppText variant="caption" color={colors.muted}>Not in the library? Add it yourself.</AppText></View>
              <Ionicons name="chevron-forward" size={20} color={colors.atlantic} />
            </Pressable>}
            <View style={styles.filterHeader}><AppText variant="bodyStrong">Target muscles</AppText><Pressable accessibilityRole="button" onPress={() => setFilters(emptyFilters)}><AppText variant="caption" color={colors.atlantic}>Clear filters</AppText></Pressable></View>
            <View style={styles.chips}>{bodyPartOptions.map((muscle) => <Chip key={muscle} label={muscle} selected={filters.muscles.includes(muscle)} onPress={() => toggleMulti('muscles', muscle)} />)}</View>
            <AppText variant="bodyStrong" style={styles.filterTitle}>Movement type</AppText>
            <View style={styles.chips}>{liftTypeOptions.map((kind) => <Chip key={kind} label={kind} selected={filters.liftType === kind} onPress={() => setFilters((old) => ({ ...old, liftType: old.liftType === kind ? '' : kind }))} />)}</View>
            <AppText variant="bodyStrong" style={styles.filterTitle}>Equipment available</AppText>
            <View style={styles.chips}>{equipmentOptions.map((equipment) => <Chip key={equipment} label={equipment} selected={filters.equipment.includes(equipment)} onPress={() => toggleMulti('equipment', equipment)} />)}</View>
            <View style={styles.resultsHeader}><AppText variant="bodyStrong">{available.length} {mode === 'substitute' ? 'suitable alternatives' : 'exercises'}</AppText><AppText variant="caption" color={colors.muted}>Illustrative local library</AppText></View>
            {available.length === 0 && <AppText variant="body" color={colors.muted} style={styles.empty}>No matching exercises. Try clearing one filter.</AppText>}
            {available.map((item) => <View key={item.id} style={styles.catalogRow}>
              <Pressable accessibilityRole="button" accessibilityLabel={`View ${item.name} details`} onPress={() => openDetails(item, mode)} style={styles.exerciseLabel}>
                <AppText variant="bodyStrong">{item.name}{suggestedAlternatives.some((suggested) => suggested.id === item.id) ? <AppText variant="caption" color={colors.atlantic}> · Suggested</AppText> : null}</AppText><AppText variant="caption" color={colors.muted}>{item.id.startsWith('custom-') ? 'Your exercise · ' : ''}{item.muscles?.[0]} · {item.liftType} · {item.equipment}</AppText>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={mode === 'add' ? `Add ${item.name}` : `Review ${item.name} as a substitute`} onPress={() => {
                if (mode === 'add') { onAdd(item); close(); }
                else { setCandidate(item); setMode('review'); }
              }} style={styles.iconButton}><Ionicons name={mode === 'add' ? 'add-circle-outline' : 'chevron-forward'} size={23} color={colors.atlantic} /></Pressable>
            </View>)}
            <View style={styles.guidance}><Ionicons name="information-circle-outline" size={19} color={colors.atlantic} /><AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>Suggestions use Cloudflare AI when connected; otherwise this is a local matching preview. All replacements need your approval.</AppText></View>
          </>}

          {mode === 'create' && <View style={styles.createForm}>
            <AppText variant="body" color={colors.muted}>Make an exercise available for this session and future workouts. You choose how to classify it.</AppText>
            <AppText variant="bodyStrong">Exercise name</AppText>
            <TextInput accessibilityLabel="New exercise name" value={newName} onChangeText={(value) => { setNewName(value); setFormError(''); }} placeholder="e.g. Landmine row" placeholderTextColor={colors.muted} maxLength={80} style={styles.formInput} />
            <AppText variant="bodyStrong">Muscles targeted</AppText>
            <View style={styles.chips}>{bodyPartOptions.map((muscle) => <Chip key={muscle} label={muscle} selected={newMuscles.includes(muscle)} onPress={() => setNewMuscles((current) => current.includes(muscle) ? current.filter((entry) => entry !== muscle) : [...current, muscle])} />)}</View>
            <AppText variant="bodyStrong">Movement type</AppText>
            <View style={styles.chips}>{liftTypeOptions.map((kind) => <Chip key={kind} label={kind} selected={newType === kind} onPress={() => setNewType(kind)} />)}</View>
            <AppText variant="bodyStrong">Equipment</AppText>
            <View style={styles.chips}>{equipmentOptions.map((equipment) => <Chip key={equipment} label={equipment} selected={newEquipment === equipment} onPress={() => setNewEquipment(equipment)} />)}</View>
            <AppText variant="bodyStrong">Movement description <AppText variant="caption" color={colors.muted}>(optional)</AppText></AppText>
            <TextInput accessibilityLabel="Exercise movement description" value={newMovement} onChangeText={setNewMovement} placeholder="e.g. Horizontal pull" placeholderTextColor={colors.muted} maxLength={100} style={styles.formInput} />
            <View style={styles.formNumbers}>
              <View style={styles.numberField}><AppText variant="bodyStrong">Sets</AppText><TextInput accessibilityLabel="Planned sets" keyboardType="number-pad" value={newSets} onChangeText={setNewSets} style={styles.formInput} /></View>
              <View style={styles.numberField}><AppText variant="bodyStrong">Reps</AppText><TextInput accessibilityLabel="Planned reps" keyboardType="number-pad" value={newReps} onChangeText={setNewReps} style={styles.formInput} /></View>
            </View>
            {!!formError && <AppText variant="body" color="#A14B3F">{formError}</AppText>}
            <Pressable accessibilityRole="button" onPress={() => createExercise(true)} style={styles.primaryAction}><AppText variant="bodyStrong" color={colors.white}>Save and add to workout</AppText></Pressable>
            <Pressable accessibilityRole="button" onPress={() => createExercise(false)} style={styles.secondaryAction}><AppText variant="bodyStrong" color={colors.atlantic}>Save to my exercise library only</AppText></Pressable>
            <AppText variant="caption" color={colors.muted}>Your custom exercises are saved on this device. Syncing between devices will require an optional account later.</AppText>
          </View>}

          {mode === 'detail' && activeDetails && <View style={styles.detail}>
            <AppText variant="workout">{activeDetails.name}</AppText>
            <AppText variant="body" color={colors.muted}>{activeDetails.movement ?? 'Movement details coming later'}</AppText>
            <View style={styles.detailGrid}>
              <View><AppText variant="caption" color={colors.muted}>MUSCLES</AppText><AppText variant="bodyStrong">{activeDetails.muscles?.join(', ') ?? 'Not classified yet'}</AppText></View>
              <View><AppText variant="caption" color={colors.muted}>EQUIPMENT</AppText><AppText variant="bodyStrong">{activeDetails.equipment ?? 'Not specified'}</AppText></View>
              <View><AppText variant="caption" color={colors.muted}>MOVEMENT</AppText><AppText variant="bodyStrong">{activeDetails.liftType ?? 'Unclassified'}</AppText></View>
            </View>
            <View style={styles.history}><AppText variant="section">Your progression</AppText>
              {progression[activeDetails.id]?.length ? progression[activeDetails.id].map((entry, i) => <AppText key={i} variant="body">{entry}</AppText>) : <AppText variant="body" color={colors.muted}>No sets logged in completed sessions yet. Your own performance will appear here as you record workouts.</AppText>}
            </View>
            {previousMode === 'add' && <Pressable accessibilityRole="button" onPress={() => { onAdd(activeDetails); close(); }} style={styles.primaryAction}><AppText variant="bodyStrong" color={colors.white}>Add to workout</AppText></Pressable>}
            {previousMode === 'substitute' && <Pressable accessibilityRole="button" onPress={() => { setCandidate(activeDetails); setMode('review'); }} style={styles.primaryAction}><AppText variant="bodyStrong" color={colors.white}>Review as substitute</AppText></Pressable>}
          </View>}

          {mode === 'review' && target && candidate && <View style={styles.decision}>
            <AppText variant="caption" color={colors.muted}>REPLACE {target.name}</AppText>
            <AppText variant="workout">{candidate.name}</AppText>
            <AppText variant="bodyStrong">Why it may work</AppText><AppText variant="body">{suggestion?.why ?? 'It overlaps with the original muscle focus. Confirm this works for your plan.'}</AppText>
            <AppText variant="bodyStrong">What changes</AppText><AppText variant="body">{suggestion?.tradeoff ?? 'Movement, equipment and difficulty may differ.'}</AppText>
            {!!loggedSetCounts[target.id] && <AppText variant="body" color="#A14B3F">This action removes {loggedSetCounts[target.id]} logged set(s) from this session.</AppText>}
            <Pressable accessibilityRole="button" onPress={() => { onReplace(target.id, candidate); close(); }} style={styles.primaryAction}><AppText variant="bodyStrong" color={colors.white}>Accept for this workout</AppText></Pressable>
            <Pressable accessibilityRole="button" onPress={goBack} style={styles.secondaryAction}><AppText variant="bodyStrong" color={colors.atlantic}>Review other options</AppText></Pressable>
          </View>}

          {mode === 'remove' && target && <View style={styles.decision}>
            <AppText variant="body">Remove <AppText variant="bodyStrong">{target.name}</AppText> from this session?</AppText>
            {!!loggedSetCounts[target.id] && <AppText variant="body" color="#A14B3F">This will remove {loggedSetCounts[target.id]} logged set(s).</AppText>}
            <Pressable accessibilityRole="button" onPress={() => { onRemove(target.id); goBack(); }} style={styles.primaryAction}><AppText variant="bodyStrong" color={colors.white}>Remove exercise</AppText></Pressable>
            <Pressable accessibilityRole="button" onPress={goBack} style={styles.secondaryAction}><AppText variant="bodyStrong" color={colors.atlantic}>Keep exercise</AppText></Pressable>
          </View>}
        </ScrollView>
        <AppText variant="caption" color={colors.muted} style={styles.footnote}>Changes affect this session only. The saved routine is not altered automatically.</AppText>
      </View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.surface, width: '100%', alignSelf: 'center', maxWidth: 570, maxHeight: '91%', minHeight: 300, borderTopLeftRadius: radius.large, borderTopRightRadius: radius.large, paddingHorizontal: spacing.x5, paddingBottom: spacing.x5 },
  grabber: { width: 48, height: 5, backgroundColor: '#C8D1D4', borderRadius: radius.circle, alignSelf: 'center', marginTop: spacing.x3, marginBottom: spacing.x4 },
  headingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.x4, gap: spacing.x2 },
  headingText: { flex: 1, gap: 2 }, title: { fontSize: 23, lineHeight: 28 },
  iconButton: { width: layout.minimumTouchTarget, height: layout.minimumTouchTarget, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { paddingBottom: spacing.x6 },
  exerciseRow: { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, minHeight: 68, flexDirection: 'row', alignItems: 'center' },
  exerciseLabel: { flex: 1, gap: 3, paddingVertical: spacing.x3, justifyContent: 'center' },
  addRow: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: spacing.x3, marginTop: spacing.x3 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.x2, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.canvas, borderRadius: radius.small, height: 50, paddingHorizontal: spacing.x3 },
  searchInput: { flex: 1, height: 48, fontSize: 16, color: colors.ink },
  suggestionTool: { gap: spacing.x2, marginTop: spacing.x4, paddingBottom: spacing.x3, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  suggestionInputRow: { flexDirection: 'row', gap: spacing.x2, alignItems: 'center' },
  suggestionInput: { flex: 1, minHeight: 46, paddingHorizontal: spacing.x3, backgroundColor: colors.canvas, borderColor: colors.line, borderWidth: 1, borderRadius: radius.small, color: colors.ink, fontSize: 16 },
  suggestionAction: { minWidth: 96, minHeight: 46, paddingHorizontal: spacing.x3, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.atlantic, borderRadius: radius.small },
  createLink: { minHeight: 65, flexDirection: 'row', alignItems: 'center', gap: spacing.x3, borderBottomWidth: 1, borderColor: colors.line, marginTop: spacing.x2 },
  filterHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.x5, marginBottom: spacing.x2 },
  filterTitle: { marginTop: spacing.x4, marginBottom: spacing.x2 }, chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x2 },
  chip: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, paddingVertical: 8, paddingHorizontal: 11, minHeight: 37, justifyContent: 'center' },
  chipSelected: { backgroundColor: colors.atlantic, borderColor: colors.atlantic },
  resultsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.x2, marginTop: spacing.x6, borderBottomWidth: 1, borderColor: colors.line, paddingBottom: spacing.x2 },
  catalogRow: { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, minHeight: 65, flexDirection: 'row', alignItems: 'center' },
  empty: { paddingVertical: spacing.x6 },
  guidance: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.x2, marginTop: spacing.x5, padding: spacing.x3, backgroundColor: colors.canvas, borderRadius: radius.small },
  createForm: { gap: spacing.x3, paddingVertical: spacing.x2 },
  formInput: { minHeight: 49, backgroundColor: colors.canvas, borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, color: colors.ink, fontSize: 16, paddingHorizontal: spacing.x3 },
  formNumbers: { flexDirection: 'row', gap: spacing.x4 },
  numberField: { flex: 1, gap: spacing.x2 },
  detail: { gap: spacing.x3, paddingVertical: spacing.x3 }, detailGrid: { gap: spacing.x3, marginTop: spacing.x3 },
  history: { borderTopWidth: 1, borderColor: colors.line, marginTop: spacing.x5, paddingTop: spacing.x5, gap: spacing.x2 },
  decision: { gap: spacing.x3, paddingVertical: spacing.x3 },
  primaryAction: { backgroundColor: colors.atlantic, borderRadius: radius.small, minHeight: 52, justifyContent: 'center', alignItems: 'center', padding: spacing.x3, marginTop: spacing.x3 },
  secondaryAction: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  footnote: { paddingTop: spacing.x3, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
});
