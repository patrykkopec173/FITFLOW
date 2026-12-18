import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { AppText } from './AppText';
import { colors, layout, radius, spacing } from '../design/tokens';
import { type Recipe, type RecipeIngredient } from '../data/recipes';
import { foodCatalog, type CatalogFood } from '../utils/foodDiary';
import { newCustomRecipe, suggestRecipeChange, validateCustomRecipe, type RecipeSuggestion } from '../utils/recipeCustomization';
import { recipeMacros } from '../utils/recipeMath';

type IngredientDraft = { key: string; ingredient: RecipeIngredient; grams: string };
const asDraft = (items: RecipeIngredient[]): IngredientDraft[] => items.map((ingredient, i) => ({ key: `${Date.now()}-${i}`, ingredient: { ...ingredient, per100: { ...ingredient.per100 } }, grams: String(ingredient.grams) }));
const number = (n: number) => n.toLocaleString('en-IE');

function MacroSummary({ recipe, label }: { recipe: Recipe; label: string }) {
  const macros = recipeMacros(recipe);
  return <View style={styles.macroColumn}><AppText variant="caption" color={colors.muted}>{label}</AppText><AppText variant="section">~{number(macros.kcal)} kcal</AppText><AppText variant="caption" color={colors.muted}>{macros.protein} g P · {macros.carbs} g C · {macros.fat} g F</AppText></View>;
}

export function RecipeCustomizer({ recipe, onClose, onSave }: { recipe: Recipe; onClose: () => void; onSave: (recipe: Recipe) => void }) {
  const [mode, setMode] = useState<'edit' | 'suggest'>('edit');
  const [rows, setRows] = useState<IngredientDraft[]>(() => asDraft(recipe.ingredients));
  const [title, setTitle] = useState(`${recipe.title.replace(/ — my version$/, '')} — my version`);
  const [method, setMethod] = useState(recipe.steps.join('\n'));
  const [ingredientQuery, setIngredientQuery] = useState('');
  const [request, setRequest] = useState('');
  const [suggestion, setSuggestion] = useState<RecipeSuggestion | null>(null);
  const [suggestionMessage, setSuggestionMessage] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const parsedIngredients = rows.map((row) => ({ ...row.ingredient, grams: Number(row.grams.trim().replace(',', '.')) }));
  const validIngredients = rows.length > 0 && rows.every((row) => row.grams.trim() && Number.isFinite(Number(row.grams.replace(',', '.'))) && Number(row.grams.replace(',', '.')) >= 1 && Number(row.grams.replace(',', '.')) <= 3000);
  const workingRecipe: Recipe = { ...recipe, ingredients: parsedIngredients };
  const previewable = validIngredients && rows.length <= 20;

  const updateGrams = (key: string, value: string) => {
    setRows((old) => old.map((row) => row.key === key ? { ...row, grams: value } : row)); setFeedback(''); setError('');
  };
  const addIngredient = (food: CatalogFood) => {
    if (rows.length >= 20) { setError('A recipe can have up to 20 ingredients.'); return; }
    setRows((old) => [...old, { key: `${Date.now()}-${Math.random()}`, ingredient: { name: food.name, grams: 100, per100: { ...food.per100 } }, grams: '100' }]);
    setIngredientQuery(''); setError(''); setFeedback('Ingredient added. Check its quantity and method.');
  };
  const requestChange = (text: string) => {
    setRequest(text); setFeedback('');
    if (!previewable) { setSuggestion(null); setSuggestionMessage('Check the ingredient amounts before requesting a change.'); return; }
    const result = suggestRecipeChange(workingRecipe, text);
    setSuggestion(result.suggestion); setSuggestionMessage(result.message);
  };
  const applySuggestion = () => {
    if (!suggestion) return;
    setRows(asDraft(suggestion.ingredients)); setSuggestion(null); setMode('edit'); setFeedback('Suggested change added to your draft. Review the ingredients and instructions before saving.'); setError('');
  };
  const save = () => {
    if (!previewable) { setError('Check all ingredient weights. Use 1–3,000 g for each item.'); setMode('edit'); return; }
    const result = newCustomRecipe(recipe, title, parsedIngredients, method);
    const issue = validateCustomRecipe(result);
    if (issue) { setError(issue); setMode('edit'); return; }
    onSave(result);
  };
  const options = foodCatalog.filter((item) => !ingredientQuery.trim() || item.name.toLowerCase().includes(ingredientQuery.trim().toLowerCase())).slice(0, 8);

  return <Modal transparent visible animationType="slide" onRequestClose={onClose}><View style={styles.overlay}>
    <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="Close recipe customisation" onPress={onClose} />
    <View style={styles.sheet}>
      <View style={styles.heading}><View style={{ flex: 1 }}><AppText variant="caption" color={colors.atlantic}>YOUR VERSION</AppText><AppText variant="section">Customise recipe</AppText></View><Pressable accessibilityRole="button" onPress={onClose} style={styles.close}><AppText variant="bodyStrong" color={colors.atlantic}>Cancel</AppText></Pressable></View>
      <View style={styles.tabs}><Pressable accessibilityRole="button" accessibilityState={{ selected: mode === 'edit' }} onPress={() => setMode('edit')} style={[styles.tab, mode === 'edit' && styles.tabActive]}><AppText variant="bodyStrong" color={mode === 'edit' ? colors.atlantic : colors.muted}>Edit ingredients</AppText></Pressable><Pressable accessibilityRole="button" accessibilityState={{ selected: mode === 'suggest' }} onPress={() => setMode('suggest')} style={[styles.tab, mode === 'suggest' && styles.tabActive]}><AppText variant="bodyStrong" color={mode === 'suggest' ? colors.atlantic : colors.muted}>Explore a change</AppText></Pressable></View>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {mode === 'edit' ? <>
          <AppText variant="body" color={colors.muted}>Start with the original ingredients. Your changes stay in this draft until you save a separate version.</AppText>
          <View style={styles.field}><AppText variant="bodyStrong">Recipe name</AppText><TextInput accessibilityLabel="Name your recipe version" style={styles.input} value={title} onChangeText={setTitle} maxLength={85} /></View>
          <View style={styles.sectionHeading}><AppText variant="section">Ingredients</AppText><AppText variant="caption" color={colors.muted}>Per portion</AppText></View>
          {rows.map((row) => <View key={row.key} style={styles.ingredientRow}><View style={{ flex: 1, gap: 3 }}><AppText variant="bodyStrong">{row.ingredient.name}</AppText><AppText variant="caption" color={colors.muted}>Reference values · approx.</AppText></View><TextInput accessibilityLabel={`${row.ingredient.name} weight in grams`} keyboardType="decimal-pad" value={row.grams} onChangeText={(text) => updateGrams(row.key, text)} style={styles.gramsInput} /><AppText variant="caption" color={colors.muted}>g</AppText><Pressable accessibilityRole="button" accessibilityLabel={`Remove ${row.ingredient.name}`} onPress={() => { setRows((old) => old.filter((item) => item.key !== row.key)); setFeedback('Ingredient removed. Check your method.'); }} style={styles.remove}><AppText variant="bodyStrong" color="#945047">Remove</AppText></Pressable></View>)}
          <View style={styles.field}><AppText variant="bodyStrong">Add an ingredient</AppText><TextInput accessibilityLabel="Search ingredients to add" value={ingredientQuery} onChangeText={setIngredientQuery} style={styles.input} placeholder="Search starter ingredients" placeholderTextColor={colors.muted} />{ingredientQuery.trim() && <View style={styles.matches}>{options.map((item) => <Pressable key={item.id} accessibilityRole="button" onPress={() => addIngredient(item)} style={styles.match}><AppText variant="bodyStrong" style={{ flex: 1 }}>{item.name}</AppText><AppText variant="bodyStrong" color={colors.atlantic}>Add</AppText></Pressable>)}{!options.length && <AppText variant="caption" color={colors.muted}>Not in the reference list. More ingredient sources will come later.</AppText>}</View>}</View>
          {previewable && <View style={styles.preview}><MacroSummary recipe={recipe} label="ORIGINAL" /><MacroSummary recipe={workingRecipe} label="YOUR DRAFT" /></View>}
          <View style={styles.field}><AppText variant="bodyStrong">Preparation steps</AppText><AppText variant="caption" color={colors.muted}>Adapt the original method if you swapped or removed ingredients. Put each step on a new line.</AppText><TextInput accessibilityLabel="Edit recipe preparation steps" multiline textAlignVertical="top" value={method} onChangeText={setMethod} style={styles.methodInput} maxLength={2400} /></View>
          <AppText variant="caption" color={colors.muted}>Custom versions do not receive automatic dietary or allergy-safe labels. Check packaging and cooking instructions.</AppText>
        </> : <>
          <AppText variant="body" color={colors.muted}>Describe one change. For now these are limited, rule-based examples, not a connected AI model. Nothing changes without your approval.</AppText>
          <View style={styles.chips}>{['More protein', 'Lighter meal', 'No dairy', 'Vegetarian option'].map((label) => <Pressable key={label} accessibilityRole="button" onPress={() => requestChange(label)} style={styles.chip}><AppText variant="bodyStrong" color={colors.atlantic}>{label}</AppText></Pressable>)}</View>
          <View style={styles.field}><AppText variant="bodyStrong">What would you change?</AppText><TextInput accessibilityLabel="Describe a recipe change" multiline value={request} onChangeText={(text) => { setRequest(text); setSuggestion(null); setSuggestionMessage(''); }} placeholder="e.g. More protein" placeholderTextColor={colors.muted} style={styles.requestInput} /><Pressable accessibilityRole="button" onPress={() => requestChange(request)} style={styles.outlineButton}><AppText variant="bodyStrong" color={colors.atlantic}>Review suggestion</AppText></Pressable></View>
          {!!suggestionMessage && <AppText variant="body" color={colors.muted}>{suggestionMessage}</AppText>}
          {suggestion && <View style={styles.suggestionPanel}><AppText variant="caption" color={colors.muted}>LOCAL SUGGESTION · REVIEW BEFORE APPLYING</AppText><AppText variant="section">{suggestion.title}</AppText><AppText variant="body">{suggestion.explanation}</AppText><AppText variant="body" color={colors.muted}>Trade-off: {suggestion.tradeOff}</AppText><View style={styles.preview}><MacroSummary recipe={workingRecipe} label="BEFORE" /><MacroSummary recipe={{ ...workingRecipe, ingredients: suggestion.ingredients }} label="PROPOSED" /></View><AppText variant="caption" color={colors.muted}>Estimates from general per-100g ingredient references, not guaranteed nutritional outcomes.</AppText><Pressable accessibilityRole="button" onPress={applySuggestion} style={styles.acceptButton}><AppText variant="bodyStrong" color={colors.white}>Apply to my draft</AppText></Pressable><Pressable accessibilityRole="button" onPress={() => { setSuggestion(null); setSuggestionMessage('Suggestion dismissed. No ingredients changed.'); }} style={styles.close}><AppText variant="bodyStrong" color={colors.atlantic}>Dismiss</AppText></Pressable></View>}
        </>}
        {!!feedback && <AppText variant="body" color={colors.atlantic}>{feedback}</AppText>}
        {!!error && <AppText variant="bodyStrong" color="#945047">{error}</AppText>}
      </ScrollView>
      <View style={styles.footer}><AppText variant="caption" color={colors.muted}>Saving creates a new recipe; the original stays unchanged.</AppText><Pressable accessibilityRole="button" onPress={mode === 'suggest' ? () => setMode('edit') : save} style={styles.saveButton}><AppText variant="bodyStrong" color={colors.white}>{mode === 'suggest' ? 'Review ingredients before saving' : 'Save my version'}</AppText></Pressable></View>
    </View>
  </View></Modal>;
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay },
  sheet: { backgroundColor: colors.surface, maxHeight: '94%', width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center', paddingTop: spacing.x5, borderTopLeftRadius: radius.large, borderTopRightRadius: radius.large },
  heading: { paddingHorizontal: spacing.x5, flexDirection: 'row', gap: spacing.x3, alignItems: 'center', marginBottom: spacing.x3 },
  close: { minHeight: 44, justifyContent: 'center', alignSelf: 'center' },
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.line, paddingHorizontal: spacing.x5 },
  tab: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderColor: 'transparent' },
  tabActive: { borderColor: colors.atlantic },
  content: { paddingHorizontal: spacing.x5, paddingTop: spacing.x5, paddingBottom: spacing.x5, gap: spacing.x4 },
  field: { gap: spacing.x2 }, input: { minHeight: 50, borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, paddingHorizontal: spacing.x3, color: colors.ink, fontSize: 16 },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.x3 },
  ingredientRow: { minHeight: 64, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, flexDirection: 'row', alignItems: 'center', gap: spacing.x2 },
  gramsInput: { width: 62, minHeight: 44, textAlign: 'right', borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, fontSize: 16, paddingHorizontal: spacing.x2, color: colors.ink },
  remove: { minHeight: 44, minWidth: 54, justifyContent: 'center', alignItems: 'flex-end' },
  matches: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, paddingHorizontal: spacing.x3, paddingVertical: spacing.x2 },
  match: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: spacing.x3, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  preview: { flexDirection: 'row', gap: spacing.x3, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.line, paddingVertical: spacing.x4 },
  macroColumn: { flex: 1, gap: spacing.x1 }, methodInput: { minHeight: 132, borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, padding: spacing.x3, fontSize: 16, color: colors.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x2 }, chip: { minHeight: 44, paddingHorizontal: spacing.x3, borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, justifyContent: 'center' },
  requestInput: { minHeight: 90, borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, padding: spacing.x3, fontSize: 16, color: colors.ink, textAlignVertical: 'top' },
  outlineButton: { borderWidth: 1, borderColor: colors.atlantic, borderRadius: radius.small, minHeight: 50, alignItems: 'center', justifyContent: 'center' },
  suggestionPanel: { backgroundColor: colors.canvas, padding: spacing.x4, borderRadius: radius.small, gap: spacing.x3 },
  acceptButton: { backgroundColor: colors.atlantic, minHeight: 50, borderRadius: radius.small, alignItems: 'center', justifyContent: 'center' },
  footer: { borderTopWidth: 1, borderColor: colors.line, paddingHorizontal: spacing.x5, paddingTop: spacing.x3, paddingBottom: spacing.x7, gap: spacing.x2 },
  saveButton: { minHeight: 52, backgroundColor: colors.atlantic, alignItems: 'center', justifyContent: 'center', borderRadius: radius.small },
});
