import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '../components/AppIcon';
import { AppText } from '../components/AppText';
import { BottomNavigation } from '../components/BottomNavigation';
import { FloatingAssistantButton } from '../components/FloatingAssistantButton';
import { ActiveWorkoutBanner } from '../components/ActiveWorkoutBanner';
import { colors, layout, radius, spacing } from '../design/tokens';
import { useProfile } from '../state/ProfileContext';
import { useTraining } from '../state/TrainingContext';
import { useAssistant } from '../state/AssistantContext';
import { usePin } from '../state/PinContext';
import { PinSettings } from '../components/PinSettings';
import { assessProfileChanges, assessAssistantChanges, type ChangeReview } from '../utils/profileChangeReview';
import { activityChoices, equipmentChoices, goalChoices, type FitFlowProfile } from '../utils/profile';
import type { AssistantSettings, ExplanationDepth, FitnessExperience } from '../utils/assistantConversation';

type Panel = 'personal' | 'goal' | 'training' | 'food' | 'ai' | 'account' | null;
const knowledgeOptions: FitnessExperience[] = ['Not set', 'New', 'Regular', 'Experienced'];
const explanationOptions: ExplanationDepth[] = ['Simple', 'Balanced', 'Detailed'];

function OptionRow<T extends string | number>({ options, selected, onSelect, includeClear = false }: {
  options: readonly T[]; selected: T | null; onSelect: (option: T | null) => void; includeClear?: boolean;
}) {
  const list: (T | null)[] = includeClear ? [null, ...options] : [...options];
  return <View style={styles.options}>{list.map((item) => {
    const active = selected === item;
    return <Pressable key={String(item)} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => onSelect(item)}
      style={[styles.option, active && styles.optionActive]}>
      <AppText variant="bodyStrong" color={active ? colors.white : colors.ink}>{item === null ? 'Not set' : String(item)}</AppText>
    </Pressable>;
  })}</View>;
}

function Field({ title, value, onChange, placeholder, keyboardType = 'default', multiline = false }: {
  title: string; value: string; onChange: (value: string) => void; placeholder: string;
  keyboardType?: 'default' | 'number-pad'; multiline?: boolean;
}) {
  return <View style={styles.field}>
    <AppText variant="bodyStrong">{title}</AppText>
    <TextInput accessibilityLabel={title} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={colors.muted}
      keyboardType={keyboardType} multiline={multiline} maxLength={multiline ? 240 : 80}
      style={[styles.input, multiline && styles.multiline]} />
  </View>;
}

function SettingRow({ label, detail, onPress }: { label: string; detail: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`${label}, ${detail}`} onPress={onPress}
    style={({ pressed }) => [styles.settingRow, pressed && styles.pressed]}>
    <View style={styles.settingCopy}>
      <AppText variant="bodyStrong">{label}</AppText>
      <AppText variant="body" color={colors.muted} numberOfLines={2}>{detail}</AppText>
    </View>
    <Ionicons name="chevron-forward" size={19} color={colors.atlantic} />
  </Pressable>;
}

function SettingGroup({ heading, children }: { heading: string; children: React.ReactNode }) {
  return <View style={styles.group}>
    <AppText variant="eyebrow" color={colors.atlantic}>{heading}</AppText>
    <View style={styles.groupRows}>{children}</View>
  </View>;
}

export default function ProfileScreen() {
  const { width } = useWindowDimensions();
  const { profile, ready, editable, warning, saveProfile } = useProfile();
  const training = useTraining();
  const assistant = useAssistant();
  const pin = usePin();
  const [pinMode, setPinMode] = useState<'create' | 'remove' | null>(null);
  const [review, setReview] = useState<ChangeReview | null>(null);
  const [assistantDraft, setAssistantDraft] = useState<AssistantSettings>(assistant.settings);
  const [panel, setPanel] = useState<Panel>(null);
  const [draft, setDraft] = useState<FitFlowProfile>(profile);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const openPanel = (next: Panel) => { setDraft({ ...profile }); setAssistantDraft({ ...assistant.settings }); setError(''); setPanel(next); };
  const setDraftField = <K extends keyof FitFlowProfile>(key: K, value: FitFlowProfile[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));
  const saveDraft = async () => {
    const name = draft.name.trim();
    const gym = draft.preferredGym.trim();
    const goalDetail = draft.goalDetail.trim();
    const exercisePreferences = draft.exercisePreferences.trim();
    const dietaryRestrictions = draft.dietaryRestrictions.trim();
    const foodPreferences = draft.foodPreferences.trim();
    if (name.length > 64 || gym.length > 80 || goalDetail.length > 240 || exercisePreferences.length > 240 ||
      dietaryRestrictions.length > 240 || foodPreferences.length > 240) {
      setError('Please shorten your text before saving.'); return;
    }
    if (draft.heightCm !== null && (!Number.isInteger(draft.heightCm) || draft.heightCm < 100 || draft.heightCm > 250)) {
      setError('Height must be between 100 and 250 cm, or left blank.'); return;
    }
    if (draft.ageYears !== null && (!Number.isInteger(draft.ageYears) || draft.ageYears < 16 || draft.ageYears > 100)) {
      setError('Age must be between 16 and 100, or left blank.'); return;
    }
    if (draft.weeklyFoodBudgetEuros !== null && (!Number.isInteger(draft.weeklyFoodBudgetEuros) || draft.weeklyFoodBudgetEuros < 10 || draft.weeklyFoodBudgetEuros > 1000)) {
      setError('Weekly food budget must be between €10 and €1,000, or left blank.'); return;
    }
    const next = { ...draft, name, preferredGym: gym, goalDetail, exercisePreferences, dietaryRestrictions, foodPreferences };
    const impacts = assessProfileChanges(profile, next);
    setSaving(true);
    try {
      await saveProfile(next);
      setPanel(null);
      setReview(impacts);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save your profile.'); }
    finally { setSaving(false); }
  };
  const updateAssistant = <K extends keyof AssistantSettings>(key: K, value: AssistantSettings[K]) =>
    setAssistantDraft((current) => ({ ...current, [key]: value }));
  const saveAssistantDraft = async () => {
    const impacts = assessAssistantChanges(assistant.settings, assistantDraft);
    setSaving(true);
    try {
      await assistant.saveSettings(assistantDraft);
      setPanel(null);
      setReview(impacts);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save your AI settings.'); }
    finally { setSaving(false); }
  };
  const goalSummary = profile.goal ? `${profile.goal}${profile.goalDetail ? ` · ${profile.goalDetail}` : ''}` : 'Choose what progress means to you';
  const scheduleSummary = [profile.trainingDays ? `${profile.trainingDays} days/week` : null,
    profile.sessionMinutes ? `${profile.sessionMinutes} minutes` : null, profile.equipment].filter(Boolean).join(' · ') || 'Gym, equipment and schedule';
  const displayName = profile.name.trim() || pin.activeName;
  const latestBodyWeight = [...training.bodyWeightEntries].sort((a, b) => b.day.localeCompare(a.day))[0];
  const panelTitle = panel === 'personal' ? 'Personal details' : panel === 'goal' ? 'Fitness goal' : panel === 'training' ? 'Training preferences' : panel === 'food' ? 'Food & lifestyle' : panel === 'ai' ? 'AI collaboration' : 'Data & account';

  return <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
    <View style={styles.shell}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingHorizontal: width <= 370 ? spacing.x4 : spacing.x5 }]}>
        <View style={styles.topBar}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back to Home" onPress={() => router.replace('/')}
            style={styles.back}><Ionicons name="arrow-back" size={24} color={colors.ink} /></Pressable>
          <AppText variant="brand">fitflow</AppText>
          <View style={styles.barSpace} />
        </View>

        <AppText variant="eyebrow" color={colors.atlantic}>YOUR ACCOUNT</AppText>
        <AppText variant="display" style={styles.title}>Profile</AppText>
        <AppText variant="body" color={colors.muted} style={styles.intro}>Your goals and preferences, set by you. FitFlow won’t change a workout because you edit them.</AppText>
        <ActiveWorkoutBanner />
        {!!warning && <View style={styles.warning}><AppText variant="bodyStrong">Profile storage</AppText><AppText variant="body">{warning}</AppText></View>}

        <View style={styles.identity}>
          <View style={styles.initial}><AppText variant="section" color={colors.onDark}>{displayName.charAt(0).toUpperCase()}</AppText></View>
          <View style={styles.identityCopy}>
            <AppText variant="section" color={colors.onDark}>{displayName}</AppText>
            <AppText variant="body" color={colors.mutedOnDark}>{pin.enabled ? `${pin.activeName} · PIN protected · No cloud backup` : 'Guest access · This device only'}</AppText>
          </View>
        </View>

        <SettingGroup heading="ABOUT YOU">
          <SettingRow label="Personal details" detail={[profile.name || 'Name not set', profile.ageYears ? `${profile.ageYears} years` : null, profile.heightCm ? `${profile.heightCm} cm` : null].filter(Boolean).join(' · ')} onPress={() => openPanel('personal')} />
          <SettingRow label="Body weight" detail={latestBodyWeight ? `${latestBodyWeight.kg} kg · logged ${latestBodyWeight.day}` : 'Not logged yet · add in Progress'} onPress={() => router.push({ pathname: '/progress', params: { detail: 'bodyweight' } })} />
        </SettingGroup>

        <SettingGroup heading="YOUR FITNESS">
          <SettingRow label="Primary goal" detail={goalSummary} onPress={() => openPanel('goal')} />
          <SettingRow label="Training setup" detail={scheduleSummary} onPress={() => openPanel('training')} />
          <SettingRow label="Food & lifestyle" detail={[profile.activityLevel, profile.weeklyFoodBudgetEuros ? `€${profile.weeklyFoodBudgetEuros}/week` : null, profile.dietaryRestrictions ? 'Food restrictions set' : null].filter(Boolean).join(' · ') || 'Daily activity, food needs and budget'} onPress={() => openPanel('food')} />
          <SettingRow label="Nutrition preferences" detail="Meal targets and dietary choices" onPress={() => router.push({ pathname: '/nutrition', params: { setup: 'preferences' } })} />
        </SettingGroup>

        <SettingGroup heading="HOW AI WORKS WITH YOU">
          <SettingRow label="AI collaboration" detail={`Training: ${assistant.settings.trainingExperience} · Nutrition: ${assistant.settings.nutritionExperience} · ${assistant.settings.explanationDepth}`}
            onPress={() => openPanel('ai')} />
          <View style={styles.inlineNote}><AppText variant="body" color={colors.muted}>Your preferences guide explanations. Suggested plan changes still require your approval.</AppText></View>
        </SettingGroup>

        <SettingGroup heading="ACCOUNT & PRIVACY">
          <SettingRow label="Switch or create profile" detail={`${pin.profiles.length} local ${pin.profiles.length === 1 ? 'profile' : 'profiles'} · Separate histories`} onPress={() => router.push('/profiles')} />
          <SettingRow label="Data and backup" detail={pin.enabled ? "Device PIN on · No cloud sync" : "Guest mode · Optional device PIN"} onPress={() => openPanel('account')} />
        </SettingGroup>
        <View style={styles.footnote}><AppText variant="caption" color={colors.muted}>Optional details can be left blank. This version supports an optional device PIN but not verified accounts or cloud backup. Data may be lost if browser storage is cleared.</AppText></View>
        <View style={styles.scrollTail} />
      </ScrollView>
      <FloatingAssistantButton />
      <BottomNavigation activeTab={null} onPendingTab={() => {}} />
    </View>

    <Modal visible={panel !== null} transparent animationType="slide" onRequestClose={() => setPanel(null)}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="Close profile editor" onPress={() => setPanel(null)} />
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <AppText variant="section">{panelTitle}</AppText>
            <Pressable accessibilityRole="button" accessibilityLabel="Close without saving" onPress={() => setPanel(null)} style={styles.close}><Ionicons name="close" size={24} color={colors.ink} /></Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.sheetContent} showsVerticalScrollIndicator={false}>
            {panel === 'personal' && <>
              <AppText variant="body" color={colors.muted}>All details are optional. They inform future guidance when relevant; none are used to calculate calories automatically.</AppText>
              <Field title="Name" value={draft.name} onChange={(value) => setDraftField('name', value)} placeholder="What should FitFlow call you?" />
              <Field title="Age (years)" value={draft.ageYears === null ? '' : String(draft.ageYears)} onChange={(value) => setDraftField('ageYears', value.trim() ? Number(value) : null)} keyboardType="number-pad" placeholder="Optional" />
              <Field title="Height (cm)" value={draft.heightCm === null ? '' : String(draft.heightCm)} onChange={(value) => setDraftField('heightCm', value.trim() ? Number(value) : null)} keyboardType="number-pad" placeholder="Optional" />
              <View style={styles.inlineNote}><AppText variant="body" color={colors.muted}>{latestBodyWeight ? `Last logged weight: ${latestBodyWeight.kg} kg on ${latestBodyWeight.day}.` : 'No body-weight reading saved yet.'} Weight is recorded in Progress so your history stays in one place.</AppText></View>
              <Pressable accessibilityRole="button" onPress={() => { setPanel(null); router.push({ pathname: '/progress', params: { detail: 'bodyweight' } }); }} style={styles.secondaryAction}><AppText variant="bodyStrong" color={colors.atlantic}>View / log body weight</AppText><Ionicons name="chevron-forward" size={19} color={colors.atlantic} /></Pressable>
            </>}
            {panel === 'goal' && <>
              <AppText variant="body" color={colors.muted}>Choose one main goal. This won’t overwrite your routines or progress targets.</AppText>
              <AppText variant="bodyStrong">Main focus</AppText>
              <OptionRow options={goalChoices} selected={draft.goal} includeClear onSelect={(value) => setDraftField('goal', value)} />
              <Field title="What would success look like?" value={draft.goalDetail} onChange={(value) => setDraftField('goalDetail', value)} placeholder="Optional — describe your goal in your own words" multiline />
            </>}
            {panel === 'training' && <>
              <AppText variant="body" color={colors.muted}>These are planning preferences, not fixed rules for every workout.</AppText>
              <AppText variant="bodyStrong">Days per week</AppText>
              <OptionRow options={[2, 3, 4, 5, 6]} selected={draft.trainingDays} includeClear onSelect={(value) => setDraftField('trainingDays', value)} />
              <AppText variant="bodyStrong">Typical session length (minutes)</AppText>
              <OptionRow options={[30, 45, 60, 90]} selected={draft.sessionMinutes} includeClear onSelect={(value) => setDraftField('sessionMinutes', value)} />
              <AppText variant="bodyStrong">Equipment access</AppText>
              <OptionRow options={equipmentChoices} selected={draft.equipment} includeClear onSelect={(value) => setDraftField('equipment', value)} />
              <Field title="Usual gym" value={draft.preferredGym} onChange={(value) => setDraftField('preferredGym', value)} placeholder="Optional — e.g. City Gym" />
              <Field title="Exercises or movements to avoid" value={draft.exercisePreferences} onChange={(value) => setDraftField('exercisePreferences', value)} placeholder="Optional — personal preferences, not a medical assessment" multiline />
            </>}
            {panel === 'food' && <>
              <AppText variant="body" color={colors.muted}>Help FitFlow work with your actual routine and meals. These are preferences, not automated intake prescriptions.</AppText>
              <AppText variant="bodyStrong">Daily activity outside workouts</AppText>
              <OptionRow options={activityChoices} selected={draft.activityLevel} includeClear onSelect={(value) => setDraftField('activityLevel', value)} />
              <Field title="Dietary restrictions or allergies" value={draft.dietaryRestrictions} onChange={(value) => setDraftField('dietaryRestrictions', value)} placeholder="Optional — e.g. avoid peanuts, lactose intolerant" multiline />
              <Field title="Foods you enjoy or avoid" value={draft.foodPreferences} onChange={(value) => setDraftField('foodPreferences', value)} placeholder="Optional — preferences, meal timing, cooking time" multiline />
              <Field title="Weekly food budget (€)" value={draft.weeklyFoodBudgetEuros === null ? '' : String(draft.weeklyFoodBudgetEuros)} onChange={(value) => setDraftField('weeklyFoodBudgetEuros', value.trim() ? Number(value) : null)} keyboardType="number-pad" placeholder="Optional" />
              <AppText variant="caption" color={colors.muted}>Recipe labels cannot guarantee allergen safety. Always verify ingredient packaging. For per-meal macro preferences use Nutrition.</AppText>
            </>}
            {panel === 'ai' && <>
              <AppText variant="body" color={colors.muted}>Training and nutrition knowledge are separate. These choices affect how explanations are framed, not safety standards.</AppText>
              <AppText variant="bodyStrong">Training knowledge</AppText>
              <OptionRow options={knowledgeOptions} selected={assistantDraft.trainingExperience} onSelect={(value) => value && updateAssistant('trainingExperience', value)} />
              <AppText variant="bodyStrong">Nutrition knowledge</AppText>
              <OptionRow options={knowledgeOptions} selected={assistantDraft.nutritionExperience} onSelect={(value) => value && updateAssistant('nutritionExperience', value)} />
              <AppText variant="bodyStrong">Explanation detail</AppText>
              <OptionRow options={explanationOptions} selected={assistantDraft.explanationDepth} onSelect={(value) => value && updateAssistant('explanationDepth', value)} />
              <Pressable accessibilityRole="switch" accessibilityState={{ checked: assistantDraft.useFitnessContext }}
                onPress={() => updateAssistant('useFitnessContext', !assistantDraft.useFitnessContext)} style={styles.contextRow}>
                <View style={styles.settingCopy}><AppText variant="bodyStrong">Use saved fitness context</AppText><AppText variant="body" color={colors.muted}>Allow FitFlow to use relevant profile details, weight, workouts, and meals locally</AppText></View>
                <View style={[styles.switch, assistantDraft.useFitnessContext && styles.switchOn]}><View style={[styles.switchThumb, assistantDraft.useFitnessContext && styles.thumbOn]} /></View>
              </Pressable>
              <Pressable accessibilityRole="switch" accessibilityState={{ checked: assistantDraft.shareWithCloudflare }}
                onPress={() => updateAssistant('shareWithCloudflare', !assistantDraft.shareWithCloudflare)} style={styles.contextRow}>
                <View style={styles.settingCopy}><AppText variant="bodyStrong">Share saved data with Cloudflare AI</AppText><AppText variant="body" color={colors.muted}>Off by default. Share relevant measurements, training and nutrition summaries with Cloudflare only when this and saved context are enabled. Your chat questions are sent whenever you use live AI.</AppText></View>
                <View style={[styles.switch, assistantDraft.shareWithCloudflare && styles.switchOn]}><View style={[styles.switchThumb, assistantDraft.shareWithCloudflare && styles.thumbOn]} /></View>
              </Pressable>
              <AppText variant="caption" color={colors.muted}>Tap Save changes to apply these preferences and review the effect. Live AI requires an updated Cloudflare Worker deployment.</AppText>
            </>}
            {panel === 'account' && <>
              <View style={styles.accountStatus}><AppText variant="bodyStrong">{pin.enabled ? 'Device PIN enabled' : 'Guest mode is active'}</AppText><AppText variant="body" color={colors.muted}>Your workouts, diary and preferences stay on this device. There is no verified cloud account yet.</AppText></View>
              <AppText variant="bodyStrong">Four-digit device PIN</AppText>
              <AppText variant="body" color={colors.muted}>Set a short PIN to unlock this browser when FitFlow opens. This is a convenience screen lock, not secure account sign-in or encryption.</AppText>
              {pin.available ? <>
                {!pin.enabled ? <Pressable accessibilityRole="button" onPress={() => { setPanel(null); setPinMode('create'); }} style={styles.secondaryAction}>
                  <AppText variant="bodyStrong" color={colors.atlantic}>Set up device PIN</AppText><Ionicons name="chevron-forward" size={19} color={colors.atlantic} />
                </Pressable> : <>
                  <Pressable accessibilityRole="button" onPress={() => { setPanel(null); pin.lock(); }} style={styles.secondaryAction}><AppText variant="bodyStrong" color={colors.atlantic}>Lock FitFlow now</AppText><Ionicons name="chevron-forward" size={19} color={colors.atlantic} /></Pressable>
                  {pin.scopeId === 'guest' && <Pressable accessibilityRole="button" onPress={() => { setPanel(null); setPinMode('remove'); }} style={styles.secondaryAction}><AppText variant="bodyStrong" color={colors.atlantic}>Remove device PIN</AppText><Ionicons name="chevron-forward" size={19} color={colors.atlantic} /></Pressable>}
                </>}
              </> : <AppText variant="body" color={colors.muted}>Device PIN is currently available only in the HTTPS web app; a future native version will use secure device storage.</AppText>}
              <AppText variant="bodyStrong">Email linking and recovery</AppText>
              <AppText variant="body" color={colors.muted}>Email verification, account recovery and cross-device sync are not connected. We will not ask for your email or claim it is linked until secure authentication is ready.</AppText>
              <AppText variant="bodyStrong">Where is my information?</AppText>
              <AppText variant="body" color={colors.muted}>Your data is still stored in this browser or device. A PIN does not encrypt it or back it up. Clearing browser data may remove both the PIN and the workout history.</AppText>
            </>}
            {!!error && <AppText variant="body" color="#A14B3F">{error}</AppText>}
            {panel === 'personal' || panel === 'goal' || panel === 'training' || panel === 'food' || panel === 'ai' ? <Pressable disabled={!ready || !editable || saving} accessibilityRole="button" onPress={panel === 'ai' ? () => void saveAssistantDraft() : () => void saveDraft()}
              style={[styles.save, (!ready || !editable || saving) && styles.disabled]}><AppText variant="bodyStrong" color={colors.white}>{saving ? 'Saving…' : 'Save changes'}</AppText></Pressable> :
              <Pressable accessibilityRole="button" onPress={() => setPanel(null)} style={styles.save}><AppText variant="bodyStrong" color={colors.white}>Done</AppText></Pressable>}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
    <PinSettings visible={pinMode !== null} mode={pinMode ?? 'create'} onClose={() => setPinMode(null)} />
    <Modal visible={review !== null} transparent animationType="fade" onRequestClose={() => setReview(null)}>
      <View style={styles.reviewOverlay}>
        <View style={styles.reviewPanel}>
          <ScrollView contentContainerStyle={styles.reviewContent}>
            <AppText variant="eyebrow" color={colors.atlantic}>PROFILE CHANGE REVIEW</AppText>
            <AppText variant="section">Changes applied</AppText>
            <AppText variant="body" color={colors.muted}>FitFlow explains how your updated information may affect future guidance. This review explains the likely effects using defined rules. It is not a live AI assessment of a medical condition.</AppText>
            {review?.impacts.length ? review.impacts.map((item, index) => <View key={`${item.heading}-${index}`} style={styles.impact}>
              <AppText variant="bodyStrong">{item.heading}</AppText>
              <AppText variant="caption" color={colors.atlantic}>{item.changed}</AppText>
              <AppText variant="body">{item.meaning}</AppText>
              <AppText variant="body" color={colors.muted}>To consider: {item.next}</AppText>
            </View>) : <AppText variant="body">Nothing changed, so your existing workout and nutrition plans stay as they are.</AppText>}
            <View style={styles.accountStatus}>
              <AppText variant="bodyStrong">Your plans have not been changed</AppText>
              <AppText variant="body" color={colors.muted}>Any future workout or nutrition adjustments must be reviewed and accepted separately. The suggestions above are not automatically implemented.</AppText>
            </View>
            {review?.hasTraining && <Pressable accessibilityRole="button" style={styles.secondaryAction} onPress={() => { setReview(null); router.push('/training'); }}><AppText variant="bodyStrong" color={colors.atlantic}>Review my training plan</AppText><Ionicons name="chevron-forward" size={19} color={colors.atlantic} /></Pressable>}
            {review?.hasNutrition && <Pressable accessibilityRole="button" style={styles.secondaryAction} onPress={() => { setReview(null); router.push('/nutrition'); }}><AppText variant="bodyStrong" color={colors.atlantic}>Review my nutrition</AppText><Ionicons name="chevron-forward" size={19} color={colors.atlantic} /></Pressable>}
            <Pressable accessibilityRole="button" style={styles.save} onPress={() => setReview(null)}><AppText variant="bodyStrong" color={colors.white}>Done</AppText></Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas }, shell: { flex: 1 },
  content: { width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center' },
  topBar: { marginTop: spacing.x3, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.x7 },
  back: { width: 44, height: 44, justifyContent: 'center' }, barSpace: { width: 44 },
  title: { marginTop: spacing.x2, marginBottom: spacing.x2 }, intro: { maxWidth: 360, marginBottom: spacing.x6 },
  identity: { backgroundColor: colors.slate, padding: spacing.x5, borderRadius: radius.large, flexDirection: 'row', alignItems: 'center', gap: spacing.x4 },
  initial: { width: 56, height: 56, borderRadius: radius.circle, borderColor: '#7B949F', borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  identityCopy: { flex: 1, gap: 2 },
  group: { marginTop: spacing.x7, gap: spacing.x3 },
  groupRows: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  settingRow: { paddingVertical: spacing.x4, minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: spacing.x4,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  settingCopy: { flex: 1, gap: 2 }, pressed: { opacity: 0.7 },
  inlineNote: { marginTop: spacing.x3, maxWidth: 370 },
  footnote: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingTop: spacing.x4, marginTop: spacing.x8 },
  scrollTail: { height: 124 }, warning: { padding: spacing.x4, gap: 4, borderLeftWidth: 3, borderLeftColor: '#A14B3F', backgroundColor: colors.quiet, marginBottom: spacing.x4 },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay, alignItems: 'center' },
  sheet: { width: '100%', maxWidth: layout.maxContentWidth, backgroundColor: colors.canvas, maxHeight: '87%', borderTopLeftRadius: radius.large, borderTopRightRadius: radius.large, paddingBottom: spacing.x4 },
  sheetHeader: { paddingVertical: spacing.x4, paddingHorizontal: spacing.x5, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  close: { width: 44, height: 44, alignItems: 'flex-end', justifyContent: 'center' },
  sheetContent: { paddingHorizontal: spacing.x5, paddingTop: spacing.x5, paddingBottom: spacing.x8, gap: spacing.x5 },
  field: { gap: spacing.x2 }, input: { minHeight: 50, borderColor: colors.line, borderWidth: 1, borderRadius: radius.small, paddingVertical: spacing.x3, paddingHorizontal: spacing.x4,
    fontFamily: 'Barlow_500Medium', fontSize: 16, color: colors.ink, backgroundColor: colors.surface },
  multiline: { minHeight: 93, textAlignVertical: 'top' },
  options: { flexDirection: 'row', gap: spacing.x2, flexWrap: 'wrap' },
  option: { minHeight: 44, paddingHorizontal: spacing.x4, paddingVertical: spacing.x2, borderRadius: radius.small,
    borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, justifyContent: 'center' },
  optionActive: { backgroundColor: colors.atlantic, borderColor: colors.atlantic },
  save: { marginTop: spacing.x4, borderRadius: radius.medium, backgroundColor: colors.atlantic, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.5 },
  secondaryAction: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  contextRow: { minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: spacing.x4, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingVertical: spacing.x3 },
  switch: { width: 48, height: 29, backgroundColor: colors.line, borderRadius: radius.circle, padding: 3, justifyContent: 'center' },
  switchOn: { backgroundColor: colors.atlantic }, switchThumb: { width: 23, height: 23, borderRadius: radius.circle, backgroundColor: colors.white }, thumbOn: { alignSelf: 'flex-end' },
  accountStatus: { borderLeftColor: colors.atlantic, borderLeftWidth: 3, paddingLeft: spacing.x4, gap: spacing.x2, paddingVertical: spacing.x2 },
  reviewOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', alignItems: 'center', padding: spacing.x4 },
  reviewPanel: { width: '100%', maxWidth: layout.maxContentWidth, backgroundColor: colors.canvas, borderRadius: radius.large, maxHeight: '85%' },
  reviewContent: { padding: spacing.x5, gap: spacing.x4 },
  impact: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, paddingTop: spacing.x3, gap: spacing.x2 },
});
