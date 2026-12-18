import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import Ionicons from './AppIcon';
import { AppText } from './AppText';
import { colors, layout, radius, spacing } from '../design/tokens';
import {
  assistantTopics, type AssistantFitnessContext, type AssistantMessage, type AssistantSettings,
  type AssistantTopic, type ExplanationDepth, type FitnessExperience,
} from '../utils/assistantConversation';

type Props = {
  visible: boolean;
  onClose: () => void;
  topic: AssistantTopic;
  onTopicChange: (topic: AssistantTopic) => void;
  messages: AssistantMessage[];
  onSend: (message: string) => void;
  settings: AssistantSettings;
  onSettingsChange: (value: AssistantSettings) => void;
  fitnessContext: AssistantFitnessContext;
  onFollowAction: (message: AssistantMessage) => void;
  warning: string;
  diaryWarning: string;
  aiMode: 'checking' | 'live' | 'offline';
  sending: boolean;
};

const prompts: Record<AssistantTopic, string[]> = {
  Training: ['Help me plan my next workout', 'How should I progress my reps?', 'What should I focus on?'],
  Nutrition: ['What do my food logs show?', 'Help me understand protein', 'How can I improve a meal?'],
  Progress: ['How am I progressing?', 'I feel stuck on a lift', 'Review my last workout'],
  General: ['Help me plan a workout', 'Explain my progress', 'What about my protein?'],
};
const levels: FitnessExperience[] = ['Not set', 'New', 'Regular', 'Experienced'];
const depths: ExplanationDepth[] = ['Simple', 'Balanced', 'Detailed'];

function ChoiceGroup<T extends string>({ title, options, value, onChange }: { title: string; options: readonly T[]; value: T; onChange: (value: T) => void }) {
  return <View style={styles.choiceGroup}>
    <AppText variant="bodyStrong">{title}</AppText>
    <View style={styles.choices}>{options.map((item) => <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: item === value }} onPress={() => onChange(item)} style={[styles.choice, item === value && styles.choiceActive]}><AppText variant="bodyStrong" color={item === value ? colors.white : colors.atlantic}>{item}</AppText></Pressable>)}</View>
  </View>;
}

export function AssistantSheet({ visible, onClose, topic, onTopicChange, messages, onSend, settings, onSettingsChange, fitnessContext, onFollowAction, warning, diaryWarning, aiMode, sending }: Props) {
  const { height, width } = useWindowDimensions();
  const [expanded, setExpanded] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [draft, setDraft] = useState('');
  const [expandedReason, setExpandedReason] = useState<string | null>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const sendText = (value: string) => {
    if (!value.trim()) return;
    onSend(value);
    setDraft('');
    setShowSettings(false);
  };
  const contextLine = !settings.useFitnessContext ? 'Saved profile, measurements, workouts and food are off for replies.' :
    [fitnessContext.profile?.goal ? `Goal: ${fitnessContext.profile.goal}` : null,
      `${fitnessContext.completedCount} completed ${fitnessContext.completedCount === 1 ? 'workout' : 'workouts'}`,
      fitnessContext.lastBodyWeight ? `Weight: ${fitnessContext.lastBodyWeight.kg} kg (${fitnessContext.lastBodyWeight.day})` : null,
      `${fitnessContext.diaryEntryCount} food ${fitnessContext.diaryEntryCount === 1 ? 'entry' : 'entries'}`].filter(Boolean).join(' · ');
  return <Modal visible={visible} transparent animationType="slide" statusBarTranslucent={false} onRequestClose={onClose}>
    <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close assistant" style={StyleSheet.absoluteFill} onPress={onClose} />
      <View style={[styles.sheet, { height: expanded ? Math.min(height - 16, height * .96) : Math.min(height - 28, Math.max(420, height * .76)), paddingHorizontal: width <= 370 ? spacing.x4 : spacing.x5 }]}>
        <View style={styles.dragLine} />
        <View style={styles.header}>
          <View style={styles.headingCopy}><AppText variant="eyebrow" color={colors.atlantic}>FITFLOW / ASSISTANT</AppText><AppText variant="section" style={styles.heading}>Talk it through</AppText></View>
          <Pressable accessibilityRole="button" accessibilityLabel={expanded ? 'Collapse assistant' : 'Expand assistant'} onPress={() => setExpanded((value) => !value)} style={styles.iconButton}><Ionicons name={expanded ? 'chevron-down' : 'chevron-up'} size={24} color={colors.ink} /></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Close assistant" onPress={onClose} style={styles.iconButton}><Ionicons name="close" size={23} color={colors.ink} /></Pressable>
        </View>
        <View style={styles.origin}><AppText variant="caption" color={colors.muted}>{aiMode === 'live' ? 'Cloudflare AI · Live answers' : aiMode === 'checking' ? 'Checking live AI connection…' : 'Live AI not connected · Update required'}</AppText></View>
        <View style={styles.topicTabs} accessibilityRole="tablist">{assistantTopics.map((item) => <Pressable key={item} accessibilityRole="tab" accessibilityState={{ selected: topic === item }} onPress={() => { setShowSettings(false); onTopicChange(item); }} style={[styles.topicTab, topic === item && styles.topicSelected]}><AppText variant="bodyStrong" color={topic === item ? colors.atlantic : colors.muted}>{item}</AppText></Pressable>)}</View>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: showSettings }} onPress={() => setShowSettings((value) => !value)} style={styles.adaptationRow}>
          <View style={styles.adaptationCopy}><AppText variant="bodyStrong" color={colors.atlantic}>{showSettings ? 'Back to conversation' : 'Adapt how I explain things'}</AppText><AppText variant="caption" color={colors.muted}>{settings.trainingExperience} in training · {settings.explanationDepth.toLowerCase()} detail</AppText></View>
          <Ionicons name={showSettings ? 'chevron-up' : 'chevron-down'} size={20} color={colors.atlantic} />
        </Pressable>
        {!!warning && <View style={styles.warning}><AppText variant="bodyStrong">Conversation not saved</AppText><AppText variant="body" color={colors.muted}>{warning}</AppText></View>}
        {showSettings ? <ScrollView style={styles.body} contentContainerStyle={styles.settingsContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator>
          <AppText variant="section">Your preferences</AppText>
          <AppText variant="body" color={colors.muted}>Training knowledge, nutrition knowledge and explanation style are separate. You can change them at any time. Safety information stays the same.</AppText>
          <ChoiceGroup title="Training experience" options={levels} value={settings.trainingExperience} onChange={(level) => onSettingsChange({ ...settings, trainingExperience: level })} />
          <ChoiceGroup title="Nutrition experience" options={levels} value={settings.nutritionExperience} onChange={(level) => onSettingsChange({ ...settings, nutritionExperience: level })} />
          <ChoiceGroup title="Explanation depth" options={depths} value={settings.explanationDepth} onChange={(depth) => onSettingsChange({ ...settings, explanationDepth: depth })} />
          <Pressable accessibilityRole="switch" accessibilityState={{ checked: settings.useFitnessContext }} onPress={() => onSettingsChange({ ...settings, useFitnessContext: !settings.useFitnessContext })} style={styles.contextToggle}>
            <View style={{ flex: 1, gap: spacing.x1 }}><AppText variant="bodyStrong">Use my saved fitness context</AppText><AppText variant="body" color={colors.muted}>Allow FitFlow to use your saved profile, workout and meal data locally. Cloud sharing is a separate choice.</AppText></View>
            <View style={[styles.switch, settings.useFitnessContext && styles.switchActive]}><View style={[styles.switchThumb, settings.useFitnessContext && styles.thumbActive]} /></View>
          </Pressable>
          <Pressable accessibilityRole="switch" accessibilityState={{ checked: settings.shareWithCloudflare }} onPress={() => onSettingsChange({ ...settings, shareWithCloudflare: !settings.shareWithCloudflare })} style={styles.contextToggle}>
            <View style={{ flex: 1, gap: spacing.x1 }}><AppText variant="bodyStrong">Share my saved fitness context with Cloudflare AI</AppText><AppText variant="body" color={colors.muted}>Off by default. When enabled with saved context, profile details and workout/meal summaries are sent to Cloudflare with questions. Turn this off to ask without sending saved records.</AppText></View>
            <View style={[styles.switch, settings.shareWithCloudflare && styles.switchActive]}><View style={[styles.switchThumb, settings.shareWithCloudflare && styles.thumbActive]} /></View>
          </Pressable>
          <AppText variant="caption" color={colors.muted}>Your question and recent messages are sent to the model whenever you ask live AI. Saved records are sent only when both context settings above are enabled.</AppText>
          <Pressable accessibilityRole="button" onPress={() => setShowSettings(false)} style={styles.primaryButton}><AppText variant="bodyStrong" color={colors.white}>Back to conversation</AppText></Pressable>
        </ScrollView> : <>
          <ScrollView ref={scrollRef} style={styles.body} contentContainerStyle={styles.chatContent} keyboardShouldPersistTaps="handled" onContentSizeChange={() => { if (messages.length > 0) scrollRef.current?.scrollToEnd({ animated: false }); }} showsVerticalScrollIndicator>
            <View style={styles.contextNote}><AppText variant="caption" color={colors.atlantic}>CONTEXT IN THIS CONVERSATION</AppText><AppText variant="body" color={colors.muted}>{contextLine}</AppText>{!!diaryWarning && <AppText variant="caption" color={colors.muted}>{diaryWarning}</AppText>}</View>
            {!messages.length && <View style={styles.intro}><AppText variant="section" style={styles.introTitle}>What would you like to work through?</AppText><AppText variant="body" color={colors.muted}>I can help interpret what you’ve logged and explore options. I’ll explain why—and ask before any significant change.</AppText><View style={styles.promptList}>{prompts[topic].map((prompt) => <Pressable key={prompt} accessibilityRole="button" onPress={() => sendText(prompt)} style={styles.prompt}><AppText variant="bodyStrong" color={colors.atlantic} style={{ flex: 1 }}>{prompt}</AppText><Ionicons name="chevron-forward" size={18} color={colors.atlantic} /></Pressable>)}</View></View>}
            {messages.map((message) => <View key={message.id} style={[styles.message, message.role === 'user' ? styles.userMessage : styles.assistantMessage]}>
              <AppText variant="caption" color={message.role === 'user' ? colors.muted : colors.atlantic}>{message.role === 'user' ? 'YOU' : aiMode === 'live' ? 'FITFLOW · LIVE AI' : 'FITFLOW · RESPONSE'}</AppText>
              <AppText variant="body">{message.text}</AppText>
              {message.role === 'assistant' && <>
                {!!message.uncertainty && <AppText variant="caption" color={colors.muted}>{message.uncertainty === 'From your logs' ? 'Basis: ' : 'Uncertainty: '}{message.uncertainty}</AppText>}
                {!!message.reason && <Pressable accessibilityRole="button" accessibilityState={{ expanded: expandedReason === message.id }} onPress={() => setExpandedReason(expandedReason === message.id ? null : message.id)} style={styles.textButton}><AppText variant="bodyStrong" color={colors.atlantic}>{expandedReason === message.id ? 'Hide explanation' : 'Why this answer?'}</AppText></Pressable>}
                {expandedReason === message.id && !!message.reason && <AppText variant="body" color={colors.muted}>{message.reason}</AppText>}
                {!!message.action && <Pressable accessibilityRole="button" onPress={() => onFollowAction(message)} style={styles.actionLink}><AppText variant="bodyStrong" color={colors.atlantic}>{message.action === 'review-workout' ? 'Review logged workout' : message.action === 'open-diary' ? 'Open food diary' : 'Open Training'}</AppText><Ionicons name="chevron-forward" size={18} color={colors.atlantic} /></Pressable>}
              </>}
            </View>)}
          </ScrollView>
          {sending && <AppText variant="caption" color={colors.muted}>Cloudflare AI is preparing a response…</AppText>}
          {aiMode === 'offline' && <AppText variant="caption" color={colors.muted}>This build cannot generate live answers until the Worker AI endpoint is deployed.</AppText>}
          <View style={styles.composer}>
            <TextInput accessibilityLabel="Ask FitFlow a fitness question" value={draft} onChangeText={setDraft} placeholder="Ask about training, meals or progress…" placeholderTextColor={colors.muted} multiline maxLength={500} style={styles.input} />
            <Pressable accessibilityRole="button" accessibilityLabel="Send message" accessibilityState={{ disabled: !draft.trim() }} disabled={!draft.trim() || sending} onPress={() => sendText(draft)} style={[styles.sendButton, !draft.trim() && styles.sendDisabled]}><Ionicons name="arrow-forward" size={22} color={colors.white} /></Pressable>
          </View>
        </>}
        <AppText variant="caption" color={colors.muted} style={styles.disclaimer}>No automatic changes to your workout or nutrition targets.</AppText>
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.canvas, borderTopLeftRadius: radius.large, borderTopRightRadius: radius.large, width: '100%', maxWidth: layout.maxContentWidth + 48, alignSelf: 'center', paddingTop: spacing.x2, paddingBottom: spacing.x4, gap: spacing.x2 },
  dragLine: { width: 42, height: 4, borderRadius: 2, backgroundColor: colors.line, alignSelf: 'center', marginBottom: spacing.x2 },
  header: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: spacing.x1 },
  headingCopy: { flex: 1, gap: 2 }, heading: { fontSize: 24, lineHeight: 29 },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  origin: { marginBottom: spacing.x1 },
  topicTabs: { flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.line },
  topicTab: { flex: 1, minHeight: 46, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderColor: 'transparent' },
  topicSelected: { borderColor: colors.atlantic },
  adaptationRow: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingVertical: spacing.x2, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  adaptationCopy: { flex: 1, gap: 2 },
  body: { flex: 1 }, chatContent: { paddingVertical: spacing.x4, gap: spacing.x4, paddingBottom: spacing.x5 },
  contextNote: { borderLeftWidth: 2, borderColor: colors.atlantic, paddingLeft: spacing.x3, gap: spacing.x1 },
  intro: { gap: spacing.x3, paddingTop: spacing.x3 }, introTitle: { fontSize: 23, lineHeight: 29 },
  promptList: { borderTopWidth: 1, borderColor: colors.line, marginTop: spacing.x2 },
  prompt: { flexDirection: 'row', gap: spacing.x2, alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, minHeight: 53, paddingVertical: spacing.x2 },
  message: { gap: spacing.x2, paddingVertical: spacing.x3 },
  userMessage: { backgroundColor: colors.quiet, borderRadius: radius.small, paddingHorizontal: spacing.x3 },
  assistantMessage: { borderLeftWidth: 2, borderColor: colors.atlantic, paddingLeft: spacing.x3 },
  textButton: { minHeight: 42, justifyContent: 'center', alignSelf: 'flex-start' },
  actionLink: { minHeight: 43, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: spacing.x2 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.x2, paddingTop: spacing.x3, borderTopWidth: 1, borderColor: colors.line },
  input: { backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: radius.small, color: colors.ink, fontSize: 16, minHeight: 50, maxHeight: 100, paddingHorizontal: spacing.x3, paddingVertical: spacing.x3, textAlignVertical: 'top', flex: 1 },
  sendButton: { width: 50, height: 50, borderRadius: radius.small, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.atlantic },
  sendDisabled: { opacity: .48 }, disclaimer: { paddingTop: spacing.x1 },
  settingsContent: { gap: spacing.x5, paddingVertical: spacing.x5, paddingBottom: spacing.x6 },
  choiceGroup: { gap: spacing.x3 }, choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x2 },
  choice: { minHeight: 44, paddingHorizontal: spacing.x3, borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, alignItems: 'center', justifyContent: 'center' },
  choiceActive: { backgroundColor: colors.atlantic, borderColor: colors.atlantic },
  contextToggle: { flexDirection: 'row', gap: spacing.x3, alignItems: 'center', paddingTop: spacing.x4, borderTopWidth: 1, borderColor: colors.line },
  switch: { width: 50, height: 30, backgroundColor: colors.line, borderRadius: radius.circle, justifyContent: 'center', paddingHorizontal: 3 },
  switchActive: { backgroundColor: colors.atlantic }, switchThumb: { width: 24, height: 24, borderRadius: radius.circle, backgroundColor: colors.surface },
  thumbActive: { alignSelf: 'flex-end' },
  primaryButton: { backgroundColor: colors.atlantic, borderRadius: radius.small, minHeight: 52, justifyContent: 'center', alignItems: 'center', paddingHorizontal: spacing.x3 },
  warning: { borderLeftWidth: 3, borderColor: '#A14B3F', padding: spacing.x3, gap: spacing.x1 },
});
