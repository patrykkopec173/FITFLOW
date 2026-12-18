import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { AppText } from './AppText';
import { colors, layout, radius, spacing } from '../design/tokens';
import { addDays, dateKey, fullDate, parseDateKey, systemToday } from '../utils/calendar';
import { dayEntries, entryNutrients, foodDiaryEntry, manualDiaryEntry, mealEntries, mealSlots, nutritionTotals, scaleNutrients, searchFoods, validQuantity, type CatalogFood, type DiaryEntry, type MealSlot } from '../utils/foodDiary';

const todayKey = () => dateKey(systemToday());
const formatDay = (key: string) => {
  const day = parseDateKey(key);
  return day ? `${fullDate(day)} ${day.year}` : key;
};
const amount = (n: number) => n.toLocaleString('en-IE', { maximumFractionDigits: 1 });

function MealPicker({ value, onChange }: { value: MealSlot; onChange: (meal: MealSlot) => void }) {
  return <View style={styles.mealPicker}>{mealSlots.map((meal) => <Pressable key={meal} accessibilityRole="button" accessibilityState={{ selected: value === meal }} onPress={() => onChange(meal)} style={[styles.mealChip, value === meal && styles.activeChip]}><AppText variant="bodyStrong" color={value === meal ? colors.white : colors.atlantic}>{meal}</AppText></Pressable>)}</View>;
}

function FoodEntrySheet({ day, initialMeal, onClose, onAdd }: { day: string; initialMeal: MealSlot; onClose: () => void; onAdd: (entry: DiaryEntry) => void }) {
  const [mode, setMode] = useState<'search' | 'manual'>('search');
  const [meal, setMeal] = useState(initialMeal);
  const [query, setQuery] = useState('');
  const [food, setFood] = useState<CatalogFood | null>(null);
  const [grams, setGrams] = useState('100');
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [error, setError] = useState('');
  const quantity = Number(grams.replace(',', '.'));
  const foodValues = food && validQuantity('g', quantity) ? scaleNutrients(food.per100, quantity / 100) : null;

  const add = () => {
    if (mode === 'search') {
      if (!food) { setError('Choose a food from the list.'); return; }
      if (!validQuantity('g', quantity)) { setError('Enter a gram amount between 1 and 3,000.'); return; }
      onAdd(foodDiaryEntry(food, quantity, meal, day));
      return;
    }
    if (!name.trim() || name.length > 120) { setError('Enter a food name.'); return; }
    const inputs = [calories, protein, carbs, fat];
    if (inputs.some((text) => !text.trim())) { setError('Enter each nutrition value, using 0 where appropriate.'); return; }
    const values = inputs.map((text) => Number(text.replace(',', '.')));
    if (values.some((value, index) => !Number.isFinite(value) || value < 0 || value > (index === 0 ? 10000 : 2000))) { setError('Enter valid non-negative calorie and macro amounts.'); return; }
    onAdd(manualDiaryEntry(name, { kcal: values[0], protein: values[1], carbs: values[2], fat: values[3] }, meal, day));
  };

  return <Modal transparent animationType="slide" visible onRequestClose={onClose}><View style={styles.overlay}>
    <Pressable accessibilityRole="button" accessibilityLabel="Close food logger" onPress={onClose} style={StyleSheet.absoluteFill} />
    <View style={styles.sheet}><View style={styles.sheetHeading}><AppText variant="section">Add food</AppText><Pressable accessibilityRole="button" onPress={onClose} style={styles.textButton}><AppText variant="bodyStrong" color={colors.atlantic}>Close</AppText></Pressable></View>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <AppText variant="caption" color={colors.muted}>{formatDay(day)}</AppText>
        <View style={styles.field}><AppText variant="bodyStrong">Meal</AppText><MealPicker value={meal} onChange={setMeal} /></View>
        <View style={styles.modes}>{[{ id: 'search', title: 'Search foods' }, { id: 'manual', title: 'Manual entry' }].map((option) => <Pressable key={option.id} accessibilityRole="button" accessibilityState={{ selected: mode === option.id }} onPress={() => { setMode(option.id as 'search' | 'manual'); setError(''); }} style={[styles.mode, mode === option.id && styles.modeActive]}><AppText variant="bodyStrong" color={mode === option.id ? colors.white : colors.atlantic}>{option.title}</AppText></Pressable>)}</View>
        {mode === 'search' ? <>
          <TextInput accessibilityLabel="Search common foods" value={query} onChangeText={(next) => { setQuery(next); setFood(null); setError(''); }} placeholder="Search e.g. rice, chicken, oats" placeholderTextColor={colors.muted} style={styles.input} />
          <AppText variant="caption" color={colors.muted}>Starter catalog · approximate nutrition per 100 g</AppText>
          {!food && <View style={styles.foodChoices}>{searchFoods(query).slice(0, 12).map((item) => <Pressable key={item.id} accessibilityRole="button" onPress={() => { setFood(item); setError(''); }} style={styles.foodChoice}><AppText variant="bodyStrong" style={{ flex: 1 }}>{item.name}</AppText><AppText variant="caption" color={colors.muted}>~{item.per100.kcal} kcal</AppText></Pressable>)}{!searchFoods(query).length && <AppText variant="body" color={colors.muted}>No matching foods. Use Manual entry to add the values from your packaging.</AppText>}</View>}
          {food && <View style={styles.selectedFood}><Pressable accessibilityRole="button" onPress={() => setFood(null)} style={styles.textButton}><AppText variant="bodyStrong" color={colors.atlantic}>Change food</AppText></Pressable><AppText variant="section">{food.name}</AppText><View style={styles.field}><AppText variant="bodyStrong">Amount eaten (g)</AppText><TextInput accessibilityLabel="Food amount in grams" value={grams} onChangeText={setGrams} keyboardType="decimal-pad" style={styles.input} placeholder="100" placeholderTextColor={colors.muted} /></View>{foodValues && <AppText variant="body" color={colors.muted}>~{amount(foodValues.kcal)} kcal · {amount(foodValues.protein)} g protein · {amount(foodValues.carbs)} g carbs · {amount(foodValues.fat)} g fat</AppText>}</View>}
        </> : <>
          <AppText variant="body" color={colors.muted}>Enter nutrition for the amount you actually ate (one serving). Use your food label where possible.</AppText>
          <View style={styles.field}><AppText variant="bodyStrong">Food name</AppText><TextInput accessibilityLabel="Custom food name" value={name} onChangeText={setName} placeholder="e.g. Homemade sandwich" placeholderTextColor={colors.muted} style={styles.input} /></View>
          <View style={styles.twoColumns}>{([{ label: 'Calories (kcal)', value: calories, set: setCalories }, { label: 'Protein (g)', value: protein, set: setProtein }, { label: 'Carbs (g)', value: carbs, set: setCarbs }, { label: 'Fat (g)', value: fat, set: setFat }] as const).map((item) => <View key={item.label} style={styles.numberColumn}><AppText variant="bodyStrong">{item.label}</AppText><TextInput accessibilityLabel={item.label} value={item.value} onChangeText={item.set} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={colors.muted} style={styles.input} /></View>)}</View>
        </>}
        {!!error && <AppText variant="body" color="#A14B3F">{error}</AppText>}
        <Pressable accessibilityRole="button" onPress={add} style={styles.primaryButton}><AppText variant="bodyStrong" color={colors.white}>Add to {meal.toLowerCase()}</AppText></Pressable>
      </ScrollView>
    </View>
  </View></Modal>;
}

export function NutritionDiary({ entries, day, onDayChange, onAddEntry, onUpdateEntry, onRemoveEntry, onOpenRecipes }: {
  entries: DiaryEntry[];
  day: string;
  onDayChange: (day: string) => void;
  onAddEntry: (entry: DiaryEntry) => void;
  onUpdateEntry: (entry: DiaryEntry) => void;
  onRemoveEntry: (id: string) => void;
  onOpenRecipes: () => void;
}) {
  const [dateOpen, setDateOpen] = useState(false);
  const [dateDraft, setDateDraft] = useState(day);
  const [dateError, setDateError] = useState('');
  const [addMeal, setAddMeal] = useState<MealSlot | null>(null);
  const [editing, setEditing] = useState<DiaryEntry | null>(null);
  const [quantityDraft, setQuantityDraft] = useState('');
  const [editMeal, setEditMeal] = useState<MealSlot>('Lunch');
  const [editError, setEditError] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const logs = dayEntries(entries, day);
  const total = nutritionTotals(logs);
  const shiftDay = (days: number) => { const parsed = parseDateKey(day); if (parsed) onDayChange(dateKey(addDays(parsed, days))); };
  const openEdit = (entry: DiaryEntry) => {
    setEditing(entry); setQuantityDraft(String(entry.quantity)); setEditMeal(entry.meal); setEditError(''); setDeleteConfirm(false);
  };
  const saveEdit = () => {
    if (!editing) return;
    const quantity = Number(quantityDraft.replace(',', '.'));
    if (!validQuantity(editing.unit, quantity)) { setEditError('Enter a valid amount (grams or portions).'); return; }
    onUpdateEntry({ ...editing, quantity, meal: editMeal });
    setEditing(null);
  };
  const jumpToDate = () => {
    const key = dateDraft.trim();
    if (!parseDateKey(key) || key > todayKey()) { setDateError('Enter a valid date on or before today (YYYY-MM-DD).'); return; }
    onDayChange(key); setDateOpen(false); setDateError('');
  };

  return <View style={styles.diary}>
    <View style={styles.dayControls}><Pressable accessibilityRole="button" accessibilityLabel="Previous diary day" onPress={() => shiftDay(-1)} style={styles.dateArrow}><AppText variant="section" color={colors.atlantic}>‹</AppText></Pressable><Pressable accessibilityRole="button" onPress={() => { setDateDraft(day); setDateOpen((value) => !value); }} style={styles.dateTitle}><AppText variant="caption" color={colors.muted}>FOOD DIARY</AppText><AppText variant="section">{formatDay(day)}</AppText></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Next diary day" disabled={day >= todayKey()} onPress={() => shiftDay(1)} style={styles.dateArrow}><AppText variant="section" color={day >= todayKey() ? colors.muted : colors.atlantic}>›</AppText></Pressable></View>
    {dateOpen && <View style={styles.dateJump}><AppText variant="body">Go to a date</AppText><TextInput accessibilityLabel="Diary date YYYY-MM-DD" value={dateDraft} onChangeText={setDateDraft} autoCapitalize="none" placeholder="YYYY-MM-DD" placeholderTextColor={colors.muted} style={styles.input} />{!!dateError && <AppText variant="body" color="#A14B3F">{dateError}</AppText>}<Pressable accessibilityRole="button" onPress={jumpToDate} style={styles.textButton}><AppText variant="bodyStrong" color={colors.atlantic}>Show date</AppText></Pressable></View>}

    <View style={styles.summary}><AppText variant="caption" color={colors.mutedOnDark}>TOTAL LOGGED</AppText><View style={styles.calories}><AppText variant="stat" color={colors.onDark}>{total.kcal.toLocaleString('en-IE')}</AppText><AppText variant="body" color={colors.mutedOnDark}>kcal</AppText></View><View style={styles.macroSummary}>{([{ title: 'Protein', value: total.protein }, { title: 'Carbs', value: total.carbs }, { title: 'Fat', value: total.fat }] as const).map((item) => <View key={item.title} style={styles.macroCell}><AppText variant="bodyStrong" color={colors.onDark}>{amount(item.value)} g</AppText><AppText variant="caption" color={colors.mutedOnDark}>{item.title}</AppText></View>)}</View><AppText variant="caption" color={colors.mutedOnDark}>Logged intake, not a recommended calorie target.</AppText></View>

    <View style={styles.diaryActions}><Pressable accessibilityRole="button" onPress={() => setAddMeal('Breakfast')} style={styles.primaryButton}><AppText variant="bodyStrong" color={colors.white}>Add food</AppText></Pressable><Pressable accessibilityRole="button" onPress={onOpenRecipes} style={styles.secondaryButton}><AppText variant="bodyStrong" color={colors.atlantic}>Browse recipes</AppText></Pressable></View>
    {mealSlots.map((meal) => {
      const food = mealEntries(logs, meal);
      const macros = nutritionTotals(food);
      return <View key={meal} style={styles.mealSection}>
        <View style={styles.mealHeading}><View style={{ gap: 2 }}><AppText variant="section">{meal}</AppText><AppText variant="caption" color={colors.muted}>{food.length ? `~${macros.kcal} kcal · ${amount(macros.protein)} g protein` : 'Nothing logged'}</AppText></View><Pressable accessibilityRole="button" onPress={() => setAddMeal(meal)} style={styles.addButton}><AppText variant="bodyStrong" color={colors.atlantic}>Add</AppText></Pressable></View>
        {food.map((entry) => { const values = entryNutrients(entry); return <View key={entry.id} style={styles.loggedRow}><Pressable accessibilityRole="button" accessibilityLabel={`Edit ${entry.name}`} onPress={() => openEdit(entry)} style={styles.loggedMain}><AppText variant="bodyStrong">{entry.name}</AppText><AppText variant="caption" color={colors.muted}>{amount(entry.quantity)} {entry.unit === 'g' ? 'g' : entry.quantity === 1 ? entry.unit : `${entry.unit}s`} · ~{values.kcal} kcal · {amount(values.protein)} g protein</AppText></Pressable><Pressable accessibilityRole="button" onPress={() => openEdit(entry)} style={styles.addButton}><AppText variant="bodyStrong" color={colors.atlantic}>Edit</AppText></Pressable></View>; })}
      </View>;
    })}
    <AppText variant="caption" color={colors.muted} style={styles.disclaimer}>Foods use general reference averages; recipes use approximate ingredient values. For accurate nutrition tracking, use your product labels. No AI estimates are silently added.</AppText>

    {addMeal && <FoodEntrySheet key={`${day}-${addMeal}`} day={day} initialMeal={addMeal} onClose={() => setAddMeal(null)} onAdd={(entry) => { onAddEntry(entry); setAddMeal(null); }} />}
    <Modal transparent visible={editing !== null} animationType="slide" onRequestClose={() => setEditing(null)}><View style={styles.overlay}><Pressable accessibilityRole="button" accessibilityLabel="Close food editor" onPress={() => setEditing(null)} style={StyleSheet.absoluteFill} /><View style={styles.sheet}><View style={styles.sheetHeading}><AppText variant="section">Edit logged food</AppText><Pressable accessibilityRole="button" onPress={() => setEditing(null)} style={styles.textButton}><AppText variant="bodyStrong" color={colors.atlantic}>Close</AppText></Pressable></View>{editing && <ScrollView keyboardShouldPersistTaps="handled"><AppText variant="bodyStrong">{editing.name}</AppText><View style={styles.field}><AppText variant="bodyStrong">Amount ({editing.unit === 'g' ? 'grams' : editing.unit === 'portion' ? 'portions' : 'servings'})</AppText><TextInput accessibilityLabel="Edit logged food quantity" value={quantityDraft} onChangeText={setQuantityDraft} keyboardType="decimal-pad" style={styles.input} /></View><View style={styles.field}><AppText variant="bodyStrong">Meal</AppText><MealPicker value={editMeal} onChange={setEditMeal} /></View>{!!editError && <AppText variant="body" color="#A14B3F">{editError}</AppText>}<Pressable accessibilityRole="button" style={styles.primaryButton} onPress={saveEdit}><AppText variant="bodyStrong" color={colors.white}>Save changes</AppText></Pressable>{!deleteConfirm ? <Pressable accessibilityRole="button" onPress={() => setDeleteConfirm(true)} style={styles.textButton}><AppText variant="bodyStrong" color="#965148">Remove this entry</AppText></Pressable> : <View style={styles.confirmDelete}><AppText variant="bodyStrong">Remove this logged food?</AppText><AppText variant="body" color={colors.muted}>This will remove it from the daily totals.</AppText><Pressable accessibilityRole="button" style={styles.removeButton} onPress={() => { onRemoveEntry(editing.id); setEditing(null); }}><AppText variant="bodyStrong" color={colors.white}>Yes, remove entry</AppText></Pressable><Pressable accessibilityRole="button" style={styles.textButton} onPress={() => setDeleteConfirm(false)}><AppText variant="bodyStrong" color={colors.atlantic}>Keep entry</AppText></Pressable></View>}</ScrollView>}</View></View></Modal>
  </View>;
}

const styles = StyleSheet.create({
  diary: { gap: spacing.x6, paddingTop: spacing.x5 }, dayControls: { flexDirection: 'row', alignItems: 'center' }, dateArrow: { width: 44, height: 52, alignItems: 'center', justifyContent: 'center' }, dateTitle: { flex: 1, alignItems: 'center', gap: spacing.x1 }, dateJump: { padding: spacing.x4, gap: spacing.x2, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.small },
  summary: { backgroundColor: colors.slate, borderRadius: radius.medium, padding: spacing.x5, gap: spacing.x3 }, calories: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.x2 }, macroSummary: { flexDirection: 'row', borderTopWidth: 1, borderColor: '#576771', paddingTop: spacing.x4, gap: spacing.x3 }, macroCell: { flex: 1, gap: spacing.x1 },
  diaryActions: { flexDirection: 'row', gap: spacing.x2 }, primaryButton: { flex: 1, minHeight: 52, paddingHorizontal: spacing.x4, backgroundColor: colors.atlantic, borderRadius: radius.small, justifyContent: 'center', alignItems: 'center', marginTop: spacing.x3 }, secondaryButton: { flex: 1, minHeight: 52, borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, justifyContent: 'center', alignItems: 'center', marginTop: spacing.x3 },
  mealSection: { borderTopWidth: 1, borderColor: colors.line, paddingTop: spacing.x4, gap: spacing.x2 }, mealHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.x3 }, addButton: { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' }, loggedRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.x3, paddingVertical: spacing.x3, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line }, loggedMain: { flex: 1, gap: spacing.x1 }, disclaimer: { borderTopWidth: 1, borderColor: colors.line, paddingTop: spacing.x4 },
  overlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' }, sheet: { maxHeight: '88%', width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center', backgroundColor: colors.surface, paddingHorizontal: spacing.x5, paddingTop: spacing.x5, paddingBottom: spacing.x8, borderTopLeftRadius: radius.large, borderTopRightRadius: radius.large }, sheetHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.x3 },
  textButton: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' }, input: { minHeight: 49, borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, paddingHorizontal: spacing.x3, backgroundColor: colors.surface, fontSize: 16, color: colors.ink }, field: { gap: spacing.x2, marginTop: spacing.x4, marginBottom: spacing.x3 }, mealPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x2 }, mealChip: { minHeight: 44, borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, paddingHorizontal: spacing.x3, justifyContent: 'center' }, activeChip: { backgroundColor: colors.atlantic, borderColor: colors.atlantic }, modes: { flexDirection: 'row', gap: spacing.x2, marginVertical: spacing.x4 }, mode: { minHeight: 44, paddingHorizontal: spacing.x3, borderRadius: radius.small, borderWidth: 1, borderColor: colors.line, justifyContent: 'center' }, modeActive: { backgroundColor: colors.atlantic, borderColor: colors.atlantic }, foodChoices: { marginTop: spacing.x3, marginBottom: spacing.x3 }, foodChoice: { flexDirection: 'row', alignItems: 'center', minHeight: 50, gap: spacing.x3, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line }, selectedFood: { gap: spacing.x2 }, twoColumns: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x3, marginTop: spacing.x3 }, numberColumn: { width: '47%', gap: spacing.x2 }, confirmDelete: { gap: spacing.x3, marginTop: spacing.x4, padding: spacing.x4, backgroundColor: colors.canvas }, removeButton: { backgroundColor: '#965148', borderRadius: radius.small, minHeight: 49, justifyContent: 'center', alignItems: 'center' },
});
