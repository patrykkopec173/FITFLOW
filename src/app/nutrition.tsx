import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActiveWorkoutBanner } from '../components/ActiveWorkoutBanner';
import { AppText } from '../components/AppText';
import { BottomNavigation } from '../components/BottomNavigation';
import { FloatingAssistantButton } from '../components/FloatingAssistantButton';
import { NutritionDiary } from '../components/NutritionDiary';
import { RecipeCustomizer } from '../components/RecipeCustomizer';
import { PrototypeNotice } from '../components/PrototypeNotice';
import { colors, layout, radius, spacing } from '../design/tokens';
import { type DietPreference, type MealType, type Recipe } from '../data/recipes';
import { NUTRITION_STORAGE_KEY, decodeNutritionSnapshot, defaultNutritionPreferences, dietChoices, encodeNutritionSnapshot, filteredRecipes, meetsPreferences, recipeMacros, type NutritionPreferences } from '../utils/recipeDiscovery';
import { dateKey, systemToday } from '../utils/calendar';
import { recipeDiaryEntry, validateEntry, type DiaryEntry } from '../utils/foodDiary';
import { useProfile } from '../state/ProfileContext';
import { usePin } from '../state/PinContext';
import { scopedStorageKey } from '../utils/deviceProfiles';

const mealOptions = ['All meals', 'Breakfast', 'Lunch', 'Dinner'] as const;
const approx = (n: number) => `~${n.toLocaleString('en-IE')}`;

function RecipeStats({ recipe, onDark = false }: { recipe: Recipe; onDark?: boolean }) {
  const macros = recipeMacros(recipe);
  return <View style={styles.stats}>
    {([[`${approx(macros.protein)} g`, 'protein'], [approx(macros.kcal), 'kcal'], [`${recipe.minutes} min`, 'prep + cook']] as const).map(([value, label]) => <View key={label} style={{ gap: spacing.x1 }}><AppText variant="bodyStrong" color={onDark ? colors.onDark : colors.ink}>{value}</AppText><AppText variant="caption" color={onDark ? colors.mutedOnDark : colors.muted}>{label}</AppText></View>)}
  </View>;
}

export default function NutritionScreen() {
  const { scopeId } = usePin();
  const { profile } = useProfile();
  const { tab, setup } = useLocalSearchParams<{ tab?: string; setup?: string }>();
  const { width } = useWindowDimensions();
  const [preferences, setPreferences] = useState<NutritionPreferences>(defaultNutritionPreferences);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [diaryEntries, setDiaryEntries] = useState<DiaryEntry[]>([]);
  const [customRecipes, setCustomRecipes] = useState<Recipe[]>([]);
  const [page, setPage] = useState<'recipes' | 'diary'>(tab === 'diary' ? 'diary' : 'recipes');
  const [diaryDay, setDiaryDay] = useState(() => dateKey(systemToday()));
  const [diaryNotice, setDiaryNotice] = useState('');
  const [customSavedNotice, setCustomSavedNotice] = useState('');
  const [ready, setReady] = useState(false);
  const [writable, setWritable] = useState(false);
  const [warning, setWarning] = useState('');
  const writes = useRef<Promise<void>>(Promise.resolve());
  const [savedView, setSavedView] = useState(false);
  const [meal, setMeal] = useState<MealType | 'All meals'>('All meals');
  const [query, setQuery] = useState('');
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [proteinDraft, setProteinDraft] = useState('');
  const [calorieDraft, setCalorieDraft] = useState('');
  const [dietDraft, setDietDraft] = useState<DietPreference>('All diets');
  const [prefsError, setPrefsError] = useState('');
  const [selected, setSelected] = useState<Recipe | null>(null);
  const [customising, setCustomising] = useState(false);
  const [portions, setPortions] = useState(1);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(scopedStorageKey(NUTRITION_STORAGE_KEY, scopeId)).then((raw) => {
      const stored = decodeNutritionSnapshot(raw);
      if (!active) return;
      setPreferences(stored.preferences);
      setSavedIds(stored.savedIds);
      setDiaryEntries(stored.diaryEntries);
      setCustomRecipes(stored.customRecipes);
      if (setup === 'preferences') {
        setProteinDraft(stored.preferences.proteinTarget === null ? '' : String(stored.preferences.proteinTarget));
        setCalorieDraft(stored.preferences.calorieTarget === null ? '' : String(stored.preferences.calorieTarget));
        setDietDraft(stored.preferences.diet);
        setPrefsError('');
        setPrefsOpen(true);
      }
      setWritable(true);
    }).catch(() => {
      if (active) setWarning('Previous Nutrition settings could not be read. They have not been overwritten.');
    }).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, [setup, scopeId]);
  useEffect(() => {
    if (!ready || !writable) return;
    const encoded = encodeNutritionSnapshot(preferences, savedIds, diaryEntries, customRecipes);
    writes.current = writes.current.catch(() => {}).then(async () => { await AsyncStorage.setItem(scopedStorageKey(NUTRITION_STORAGE_KEY, scopeId), encoded); setWarning(''); }).catch(() => setWarning('Your Nutrition changes are not saving on this device.'));
  }, [ready, writable, preferences, savedIds, diaryEntries, customRecipes]);

  const visible = filteredRecipes(preferences, { meal, query, savedOnly: savedView }, savedIds, customRecipes);
  const lead = !savedView ? visible[0] : undefined;
  const rest = lead ? visible.slice(1) : visible;
  const hasTargets = preferences.proteinTarget !== null || preferences.calorieTarget !== null;
  const configured = hasTargets || preferences.diet !== 'All diets';
  const toggleSave = (id: string) => setSavedIds((old) => old.includes(id) ? old.filter((entry) => entry !== id) : [...old, id]);
  const openRecipe = (recipe: Recipe) => { setSelected(recipe); setPortions(1); };
  const saveRecipeVersion = (version: Recipe) => {
    setCustomRecipes((current) => [...current.slice(-49), version]);
    setSavedIds((current) => [...current.filter((id) => id !== version.id), version.id]);
    setSelected(version); setPortions(1); setCustomising(false);
    setSavedView(true); setMeal('All meals'); setQuery('');
    setCustomSavedNotice(preferences.diet === 'All diets' ? 'Your recipe version is saved. Find it in Saved, or log it from these details.' : 'Your recipe version is saved. Your dietary filter may hide it from the feed because edited ingredients have not been checked for dietary suitability.');
  };
  const openPreferences = () => {
    setProteinDraft(preferences.proteinTarget === null ? '' : String(preferences.proteinTarget));
    setCalorieDraft(preferences.calorieTarget === null ? '' : String(preferences.calorieTarget));
    setDietDraft(preferences.diet);
    setPrefsError('');
    setPrefsOpen(true);
  };
  const savePreferences = () => {
    const parse = (text: string, max: number): number | null | 'invalid' => {
      if (!text.trim()) return null;
      const n = Number(text.trim());
      return Number.isInteger(n) && n >= 1 && n <= max ? n : 'invalid';
    };
    const protein = parse(proteinDraft, 120);
    const calories = parse(calorieDraft, 1800);
    if (protein === 'invalid' || calories === 'invalid') { setPrefsError('Protein must be 1–120 g, and calories 1–1,800 kcal. Leave either blank to skip.'); return; }
    setPreferences({ proteinTarget: protein, calorieTarget: calories, diet: dietDraft });
    setPrefsOpen(false);
  };
  const clearFilters = () => { setQuery(''); setMeal('All meals'); setSavedView(false); };
  const addEntry = (entry: DiaryEntry) => {
    const error = validateEntry(entry, dateKey(systemToday()));
    if (error) { setWarning(`The food entry could not be saved: ${error}`); return; }
    setDiaryEntries((current) => [...current, entry]);
    setDiaryNotice(`Added ${entry.name} to ${entry.meal.toLowerCase()}.`);
  };
  const logSelectedRecipe = () => {
    if (!selected) return;
    const today = dateKey(systemToday());
    addEntry(recipeDiaryEntry(selected, recipeMacros(selected), portions, today));
    setSelected(null);
    setDiaryDay(today);
    setPage('diary');
  };

  if (!ready) return <SafeAreaView style={styles.loading}><ActivityIndicator color={colors.atlantic} /><AppText variant="body">Opening Nutrition…</AppText></SafeAreaView>;
  return <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
    <View style={styles.shell}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, { paddingHorizontal: width <= 370 ? spacing.x4 : spacing.x5 }]}>
        <View style={styles.header}><AppText variant="display" style={styles.pageTitle}>Nutrition</AppText><AppText variant="body" color={colors.muted}>{page === 'recipes' ? 'Recipe ideas with ingredients and honest estimates.' : 'Your meals and daily nutrition, logged your way.'}</AppText></View>
        <ActiveWorkoutBanner />
        {!!warning && <View style={styles.warning}><AppText variant="bodyStrong">Changes may not save</AppText><AppText variant="body">{warning}</AppText></View>}
        <View style={styles.sectionTabs}>{([{ key: 'recipes', label: 'Recipes' }, { key: 'diary', label: 'Food diary' }] as const).map((item) => <Pressable key={item.key} accessibilityRole="button" accessibilityState={{ selected: page === item.key }} onPress={() => setPage(item.key)} style={[styles.sectionTab, page === item.key && styles.sectionTabActive]}><AppText variant="bodyStrong" color={page === item.key ? colors.atlantic : colors.muted}>{item.label}</AppText></Pressable>)}</View>

        {page === 'recipes' && <>
        {!!profile.dietaryRestrictions && <View style={styles.warning}>
          <AppText variant="bodyStrong">Your food restrictions</AppText>
          <AppText variant="body" color={colors.muted}>{profile.dietaryRestrictions}</AppText>
          <AppText variant="caption" color={colors.muted}>Recipes are not checked against this free-text note. Review every ingredient and packaging before cooking or logging a meal.</AppText>
        </View>}
        {!!customSavedNotice && <Pressable accessibilityRole="button" onPress={() => setCustomSavedNotice('')} style={styles.diaryFeedback}><AppText variant="body" color={colors.atlantic} style={{ flex: 1 }}>{customSavedNotice}</AppText><AppText variant="caption" color={colors.muted}>Dismiss</AppText></Pressable>}
        <View style={styles.preferenceBand}>
          <AppText variant="eyebrow" color={colors.atlantic}>YOUR MEAL PREFERENCES</AppText>
          <AppText variant="section">{configured ? 'Based on your choices' : 'Make the feed yours'}</AppText>
          <AppText variant="body" color={colors.muted}>{configured ? [preferences.proteinTarget && `${preferences.proteinTarget} g protein goal`, preferences.calorieTarget && `Up to ${preferences.calorieTarget} kcal`, preferences.diet !== 'All diets' && preferences.diet].filter(Boolean).join(' · ') : 'Choose protein, calorie or dietary preferences. All are optional.'}</AppText>
          <Pressable accessibilityRole="button" onPress={openPreferences} style={styles.textAction}><AppText variant="bodyStrong" color={colors.atlantic}>{configured ? 'Edit preferences' : 'Set preferences'}</AppText></Pressable>
        </View>

        <View style={styles.feedHeading}><AppText variant="section">Recipes</AppText><View style={styles.feedTabs}>{[{ label: 'Discover', active: !savedView, action: () => setSavedView(false) }, { label: `Saved (${savedIds.length})`, active: savedView, action: () => setSavedView(true) }].map((tab) => <Pressable key={tab.label} accessibilityRole="button" accessibilityState={{ selected: tab.active }} onPress={tab.action} style={[styles.tabButton, tab.active && styles.tabActive]}><AppText variant="bodyStrong" color={tab.active ? colors.white : colors.atlantic}>{tab.label}</AppText></Pressable>)}</View></View>
        <TextInput accessibilityLabel="Search recipes and ingredients" value={query} onChangeText={setQuery} placeholder="Search recipes or ingredients" placeholderTextColor={colors.muted} style={styles.search} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mealOptions}>{mealOptions.map((option) => <Pressable key={option} accessibilityRole="button" accessibilityState={{ selected: meal === option }} onPress={() => setMeal(option)} style={[styles.mealOption, meal === option && styles.tabActive]}><AppText variant="bodyStrong" color={meal === option ? colors.white : colors.atlantic}>{option}</AppText></Pressable>)}</ScrollView>
        <View style={styles.listLabel}><AppText variant="caption" color={colors.muted}>{visible.length} {visible.length === 1 ? 'recipe' : 'recipes'}{configured && !savedView ? ' · sorted by preferences' : ''}</AppText><AppText variant="caption" color={colors.muted}>Per serving · estimates</AppText></View>

        {visible.length === 0 && <View style={styles.empty}><AppText variant="section">{savedView && savedIds.length === 0 ? 'No saved recipes yet' : 'No matching recipes'}</AppText><AppText variant="body" color={colors.muted}>{savedView && savedIds.length === 0 ? 'Save a recipe from Discover to find it here.' : 'Change your search or preferences to see more ideas.'}</AppText><Pressable onPress={clearFilters} accessibilityRole="button" style={styles.primaryAction}><AppText variant="bodyStrong" color={colors.white}>Browse recipes</AppText></Pressable></View>}
        {!!lead && <Pressable accessibilityRole="button" accessibilityLabel={`View recipe ${lead.title}`} onPress={() => openRecipe(lead)} style={styles.lead}>
          <View style={styles.leadTop}><AppText variant="eyebrow" color={colors.mutedOnDark}>{lead.id.startsWith('custom-') ? 'YOUR RECIPE VERSION' : hasTargets && meetsPreferences(lead, preferences) ? 'FITS YOUR TARGETS' : 'FIRST IN YOUR FEED'}</AppText><AppText variant="caption" color={colors.mutedOnDark}>{lead.meal}</AppText></View>
          <AppText variant="section" color={colors.onDark} style={styles.leadTitle}>{lead.title}</AppText><AppText variant="body" color={colors.mutedOnDark}>{lead.description}</AppText><RecipeStats recipe={lead} onDark />
          <AppText variant="bodyStrong" color={colors.onDark} style={styles.leadLink}>View ingredients & method</AppText>
        </Pressable>}
        <View style={styles.recipeList}>{rest.map((recipe) => <View key={recipe.id} style={styles.recipeRow}>
          <Pressable accessibilityRole="button" accessibilityLabel={`View recipe ${recipe.title}`} onPress={() => openRecipe(recipe)} style={styles.recipeMain}>
            <AppText variant="caption" color={colors.atlantic}>{recipe.id.startsWith('custom-') ? 'Your version · ' : ''}{recipe.meal} · {recipe.minutes} min</AppText><AppText variant="section" style={styles.recipeTitle}>{recipe.title}</AppText>
            <AppText variant="body" color={colors.muted}>{recipe.description}</AppText><View style={styles.recipeNumbers}><AppText variant="bodyStrong">{approx(recipeMacros(recipe).protein)} g protein</AppText><AppText variant="body" color={colors.muted}>{approx(recipeMacros(recipe).kcal)} kcal</AppText></View>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`${savedIds.includes(recipe.id) ? 'Remove saved' : 'Save'} ${recipe.title}`} onPress={() => toggleSave(recipe.id)} style={styles.saveAction}><AppText variant="bodyStrong" color={colors.atlantic}>{savedIds.includes(recipe.id) ? 'Saved' : 'Save'}</AppText></Pressable>
        </View>)}</View>
        <AppText variant="caption" color={colors.muted} style={styles.footer}>Starter recipes only. Nutrition numbers use approximate average ingredients, not verified product labels. Always check packaging for dietary needs and allergens.</AppText>
        </>}
        {page === 'diary' && <>
          {!!diaryNotice && <Pressable accessibilityRole="button" onPress={() => setDiaryNotice('')} style={styles.diaryFeedback}><AppText variant="bodyStrong" color={colors.atlantic}>{diaryNotice}</AppText><AppText variant="caption" color={colors.muted}>Dismiss</AppText></Pressable>}
          <NutritionDiary entries={diaryEntries} day={diaryDay} onDayChange={setDiaryDay} onAddEntry={addEntry} onUpdateEntry={(updated) => setDiaryEntries((current) => current.map((entry) => entry.id === updated.id ? updated : entry))} onRemoveEntry={(id) => setDiaryEntries((current) => current.filter((entry) => entry.id !== id))} onOpenRecipes={() => setPage('recipes')} />
        </>}
        <View style={{ height: 104 }} />
      </ScrollView>
      <FloatingAssistantButton />
      <BottomNavigation activeTab="Nutrition" onPendingTab={setNotice} />
      <PrototypeNotice destination={notice} onDismiss={() => setNotice(null)} />
    </View>

    <Modal transparent visible={prefsOpen} animationType="slide" onRequestClose={() => setPrefsOpen(false)}><View style={styles.overlay}>
      <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="Close meal preferences" onPress={() => setPrefsOpen(false)} />
      <View style={styles.sheet}><View style={styles.sheetHeading}><AppText variant="section">Meal preferences</AppText><Pressable accessibilityRole="button" style={styles.textAction} onPress={() => setPrefsOpen(false)}><AppText variant="bodyStrong" color={colors.atlantic}>Close</AppText></Pressable></View><ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <AppText variant="body" color={colors.muted}>Preferences reorder the starter feed. They are not medical advice, daily energy targets or guaranteed macro matches.</AppText>
        <View style={styles.inputGroup}><AppText variant="bodyStrong">Protein target per meal (g)</AppText><TextInput accessibilityLabel="Protein target per meal" value={proteinDraft} onChangeText={setProteinDraft} keyboardType="number-pad" placeholder="Optional, e.g. 40" placeholderTextColor={colors.muted} style={styles.input} /></View>
        <View style={styles.inputGroup}><AppText variant="bodyStrong">Maximum calories per meal (kcal)</AppText><TextInput accessibilityLabel="Maximum calories per meal" value={calorieDraft} onChangeText={setCalorieDraft} keyboardType="number-pad" placeholder="Optional, e.g. 650" placeholderTextColor={colors.muted} style={styles.input} /></View>
        <View style={styles.inputGroup}><AppText variant="bodyStrong">Dietary preference</AppText>{dietChoices.map((diet) => <Pressable key={diet} accessibilityRole="button" accessibilityState={{ selected: dietDraft === diet }} onPress={() => setDietDraft(diet)} style={styles.dietRow}><AppText variant="bodyStrong" color={dietDraft === diet ? colors.atlantic : colors.ink}>{diet}</AppText>{dietDraft === diet && <AppText variant="caption" color={colors.atlantic}>Selected</AppText>}</Pressable>)}</View>
        {!!prefsError && <AppText variant="body" color="#A14B3F">{prefsError}</AppText>}
        <Pressable accessibilityRole="button" onPress={savePreferences} style={styles.primaryAction}><AppText variant="bodyStrong" color={colors.white}>Apply preferences</AppText></Pressable>
        <Pressable accessibilityRole="button" onPress={() => { setPreferences(defaultNutritionPreferences); setPrefsOpen(false); }} style={styles.textAction}><AppText variant="bodyStrong" color={colors.atlantic}>Clear preferences</AppText></Pressable>
      </ScrollView></View>
    </View></Modal>

    <Modal transparent visible={selected !== null && !customising} animationType="slide" onRequestClose={() => setSelected(null)}><View style={styles.overlay}>
      <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="Close recipe detail" onPress={() => setSelected(null)} />
      <View style={styles.sheet}><View style={styles.sheetHeading}><AppText variant="caption" color={colors.atlantic}>RECIPE DETAILS</AppText><Pressable accessibilityRole="button" style={styles.textAction} onPress={() => setSelected(null)}><AppText variant="bodyStrong" color={colors.atlantic}>Close</AppText></Pressable></View>
        {selected && <ScrollView showsVerticalScrollIndicator={false}>
          <AppText variant="section" style={styles.detailTitle}>{selected.title}</AppText><AppText variant="body" color={colors.muted}>{selected.description}</AppText><RecipeStats recipe={selected} />
          <View style={styles.portionRow}><AppText variant="bodyStrong">Portions</AppText><View style={styles.portionControls}><Pressable accessibilityRole="button" accessibilityLabel="Reduce portions" disabled={portions <= 1} onPress={() => setPortions((count) => Math.max(1, count - 1))} style={styles.portionButton}><AppText variant="section" color={portions <= 1 ? colors.muted : colors.atlantic}>−</AppText></Pressable><AppText variant="bodyStrong">{portions}</AppText><Pressable accessibilityRole="button" accessibilityLabel="Increase portions" disabled={portions >= 4} onPress={() => setPortions((count) => Math.min(4, count + 1))} style={styles.portionButton}><AppText variant="section" color={portions >= 4 ? colors.muted : colors.atlantic}>+</AppText></Pressable></View></View>
          <AppText variant="body" color={colors.muted}>Approximate total for {portions} {portions === 1 ? 'portion' : 'portions'}: {approx(recipeMacros(selected).kcal * portions)} kcal · {approx(recipeMacros(selected).protein * portions)} g protein.</AppText>
          <AppText variant="body" color={colors.muted}>Estimated macros: {approx(recipeMacros(selected).protein * portions)} g protein · {approx(recipeMacros(selected).carbs * portions)} g carbohydrate · {approx(recipeMacros(selected).fat * portions)} g fat.</AppText>
          <Pressable accessibilityRole="button" onPress={logSelectedRecipe} style={styles.primaryAction}><AppText variant="bodyStrong" color={colors.white}>Log {portions} {portions === 1 ? 'portion' : 'portions'} to today’s diary</AppText></Pressable>
          <Pressable accessibilityRole="button" onPress={() => setCustomising(true)} style={styles.customiseAction}><AppText variant="bodyStrong" color={colors.atlantic}>Customise this recipe</AppText><AppText variant="caption" color={colors.muted}>Edit ingredients or review a suggested change</AppText></Pressable>
          <View style={styles.detailSection}><AppText variant="section">Ingredients</AppText>{selected.ingredients.map((item) => <View key={item.name} style={styles.ingredientRow}><AppText variant="body" style={{ flex: 1 }}>{item.name}</AppText><AppText variant="bodyStrong">{item.grams * portions} g</AppText></View>)}</View>
          <View style={styles.detailSection}><AppText variant="section">Method</AppText>{selected.steps.map((step, index) => <View key={step} style={styles.stepRow}><AppText variant="bodyStrong" color={colors.atlantic}>{index + 1}.</AppText><AppText variant="body" style={{ flex: 1 }}>{step}</AppText></View>)}</View>
          {!!selected.tags.length && <AppText variant="caption" color={colors.muted}>Ingredient tags: {selected.tags.join(' · ')}. Verify packaging for allergies.</AppText>}
          <Pressable accessibilityRole="button" style={styles.primaryAction} onPress={() => toggleSave(selected.id)}><AppText variant="bodyStrong" color={colors.white}>{savedIds.includes(selected.id) ? 'Remove from saved' : 'Save this recipe'}</AppText></Pressable>
          <AppText variant="caption" color={colors.muted} style={styles.detailFooter}>Macro figures vary by brand, portion size and preparation. Suggested changes are local rule-based examples; a Cloudflare AI model is not connected.</AppText>
        </ScrollView>}
      </View>
    </View></Modal>
    {selected && customising && <RecipeCustomizer key={selected.id} recipe={selected} onClose={() => setCustomising(false)} onSave={saveRecipeVersion} />}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas }, shell: { flex: 1 }, loading: { flex: 1, backgroundColor: colors.canvas, justifyContent: 'center', alignItems: 'center', gap: spacing.x3 },
  sectionTabs: { flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.line, marginBottom: spacing.x4 }, sectionTab: { flex: 1, minHeight: 54, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderColor: 'transparent' }, sectionTabActive: { borderColor: colors.atlantic },
  diaryFeedback: { flexDirection: 'row', gap: spacing.x3, alignItems: 'center', justifyContent: 'space-between', padding: spacing.x3, borderLeftWidth: 3, borderColor: colors.atlantic, backgroundColor: colors.quiet },
  content: { width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center' }, header: { marginTop: spacing.x6, marginBottom: spacing.x7, gap: spacing.x1 }, pageTitle: { fontSize: 36, lineHeight: 42, fontStyle: 'italic' },
  warning: { padding: spacing.x4, borderLeftWidth: 3, borderColor: '#A14B3F', gap: spacing.x2 },
  preferenceBand: { paddingVertical: spacing.x5, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.line, gap: spacing.x2 }, textAction: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  feedHeading: { marginTop: spacing.x7, marginBottom: spacing.x4, flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x3, justifyContent: 'space-between', alignItems: 'center' }, feedTabs: { flexDirection: 'row', gap: spacing.x2 },
  tabButton: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, minHeight: 44, paddingHorizontal: spacing.x3, justifyContent: 'center' }, tabActive: { backgroundColor: colors.atlantic, borderColor: colors.atlantic },
  search: { minHeight: 53, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, paddingHorizontal: spacing.x4, color: colors.ink, fontSize: 16 },
  mealOptions: { gap: spacing.x2, paddingVertical: spacing.x3 }, mealOption: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, minHeight: 44, paddingHorizontal: spacing.x3, justifyContent: 'center' },
  listLabel: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.x2, flexWrap: 'wrap', marginVertical: spacing.x3 },
  lead: { padding: spacing.x5, backgroundColor: colors.slate, borderRadius: radius.medium, gap: spacing.x3 }, leadTop: { flexDirection: 'row', justifyContent: 'space-between' }, leadTitle: { fontSize: 28, lineHeight: 34 },
  stats: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.x3, paddingVertical: spacing.x3 }, leadLink: { borderTopWidth: 1, borderColor: '#586770', paddingTop: spacing.x4 },
  recipeList: { paddingTop: spacing.x2 }, recipeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.x2, borderBottomWidth: 1, borderColor: colors.line, paddingVertical: spacing.x5 }, recipeMain: { flex: 1, gap: spacing.x2 }, recipeTitle: { fontSize: 22, lineHeight: 28 },
  recipeNumbers: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x4 }, saveAction: { minWidth: 55, minHeight: 50, alignItems: 'center', justifyContent: 'center' },
  primaryAction: { backgroundColor: colors.atlantic, minHeight: 54, marginTop: spacing.x4, borderRadius: radius.small, paddingHorizontal: spacing.x4, alignItems: 'center', justifyContent: 'center' }, empty: { borderTopWidth: 1, borderColor: colors.line, paddingTop: spacing.x6, gap: spacing.x3 }, footer: { marginTop: spacing.x7, paddingTop: spacing.x4, borderTopWidth: 1, borderColor: colors.line },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay }, sheet: { backgroundColor: colors.surface, width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center', maxHeight: '88%', borderTopLeftRadius: radius.large, borderTopRightRadius: radius.large, paddingHorizontal: spacing.x5, paddingTop: spacing.x5, paddingBottom: spacing.x8, gap: spacing.x3 },
  sheetHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.x3 }, inputGroup: { gap: spacing.x2, marginVertical: spacing.x4 }, input: { minHeight: 52, borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, paddingHorizontal: spacing.x4, color: colors.ink, fontSize: 16 }, dietRow: { flexDirection: 'row', minHeight: 49, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, justifyContent: 'space-between', alignItems: 'center', gap: spacing.x3 },
  detailTitle: { fontSize: 28, lineHeight: 34, marginBottom: spacing.x2 }, portionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.x4 }, portionControls: { flexDirection: 'row', alignItems: 'center', gap: spacing.x4 }, portionButton: { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.quiet, borderRadius: radius.small },
  detailSection: { borderTopWidth: 1, borderColor: colors.line, marginTop: spacing.x6, paddingTop: spacing.x4, gap: spacing.x3 }, ingredientRow: { minHeight: 39, flexDirection: 'row', alignItems: 'center', gap: spacing.x3, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line }, stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.x3 }, detailFooter: { paddingVertical: spacing.x5 },
  customiseAction: { marginTop: spacing.x3, minHeight: 62, borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, justifyContent: 'center', alignItems: 'center', gap: spacing.x1, padding: spacing.x2 },
});
