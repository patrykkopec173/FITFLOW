import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Ionicons from './AppIcon';
import { AppText } from './AppText';
import { colors, layout, radius, spacing } from '../design/tokens';
import type { Exercise, TrainingSession } from '../types/fitness';
import { suggestWorkoutExercises, type RecommendationSource } from '../utils/exerciseRecommendations';
import { useProfile } from '../state/ProfileContext';

type Props = {
  visible: boolean;
  session: TrainingSession | undefined;
  customExercises: Exercise[];
  onClose: () => void;
  onAccept: (exercises: Exercise[]) => void;
};

export function WorkoutRequestSheet({ visible, session, customExercises, onClose, onAccept }: Props) {
  const { profile } = useProfile();
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [proposal, setProposal] = useState<Exercise[] | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [interpretation, setInterpretation] = useState('');
  const [source, setSource] = useState<RecommendationSource>('local-preview');
  const [loading, setLoading] = useState(false);
  const close = () => { setProposal(null); setError(''); onClose(); };
  const preview = async () => {
    if (loading) return;
    setLoading(true);
    const result = await suggestWorkoutExercises(description, customExercises);
    setLoading(false);
    if ('error' in result) { setError(result.error); setProposal(null); return; }
    setError(''); setProposal(result.exercises); setSelectedIds(result.exercises.filter((item) => !session?.exercises.some((current) => current.id === item.id)).map((item) => item.id)); setInterpretation(result.interpretation); setSource(result.source);
  };
  const accepted = proposal?.filter((exercise) => selectedIds.includes(exercise.id) && !session?.exercises.some((current) => current.id === exercise.id)) ?? [];

  return <Modal visible={visible} transparent animationType="slide" onRequestClose={close} statusBarTranslucent>
    <View style={styles.backdrop}>
      <Pressable onPress={close} accessibilityLabel="Close workout request" style={StyleSheet.absoluteFill} />
      <View style={styles.sheet}>
        <View style={styles.grabber} />
        <View style={styles.header}>
          <View style={{ flex: 1, gap: 3 }}>
            <AppText variant="section" style={styles.heading}>{proposal ? 'Review your draft' : 'Describe a workout'}</AppText>
            <AppText variant="caption" color={colors.muted}>For {session?.title ?? 'a selected workout'} · You make the final decision</AppText>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} style={styles.iconButton}><Ionicons name="close" color={colors.ink} size={24} /></Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator>
          {!proposal ? <>
            <AppText variant="body">Explain what you want to train, how much time you have, and the equipment available.</AppText>
            {!!(profile.goal || profile.sessionMinutes || profile.equipment) && <View style={styles.profileHint}><AppText variant="caption" color={colors.atlantic}>YOUR SAVED PREFERENCES</AppText><AppText variant="body" color={colors.muted}>{[profile.goal, profile.sessionMinutes ? `${profile.sessionMinutes}-minute sessions` : null, profile.equipment].filter(Boolean).join(' · ')}. Include any of these constraints in your request if helpful.</AppText></View>}
            {!!profile.exercisePreferences && <View style={styles.profileHint}><AppText variant="bodyStrong">Movements to avoid</AppText><AppText variant="body" color={colors.muted}>{profile.exercisePreferences}</AppText><AppText variant="caption" color={colors.muted}>This local matcher cannot reliably interpret your saved restrictions. Check each suggestion manually before adding exercises.</AppText></View>}
            <TextInput accessibilityLabel="Describe the workout you want" value={description} onChangeText={(value) => { setDescription(value); setError(''); }} multiline maxLength={400} placeholder="e.g. 45 minutes, chest and back, dumbbells only" placeholderTextColor={colors.muted} style={styles.requestInput} />
            <AppText variant="caption" color={colors.muted}>Cloudflare AI can suggest movements once connected. Without it, this prototype matches body areas, equipment and approximate duration locally.</AppText>
            {!!error && <View style={styles.error}><AppText variant="body" color="#A14B3F">{error}</AppText></View>}
            <Pressable accessibilityRole="button" disabled={loading} onPress={preview} style={[styles.mainButton, loading && styles.disabled]}><AppText variant="bodyStrong" color={colors.white}>{loading ? 'Finding exercises…' : 'Preview workout options'}</AppText></Pressable>
            <AppText variant="caption" color={colors.muted}>Suggestions are never added without your approval.</AppText>
          </> : <>
            <AppText variant="caption" color={colors.muted}>WHAT WE UNDERSTOOD</AppText>
            <AppText variant="bodyStrong">{interpretation}</AppText>
            <AppText variant="caption" color={colors.muted}>{source === 'cloudflare-ai' ? 'Generated with Cloudflare AI · Please review' : 'Local sample suggestions · Not AI-generated'}</AppText>
            <AppText variant="body" color={colors.muted}>Select the exercises to add to the existing workout. Nothing changes until you accept.</AppText>
            <View style={styles.proposalList}>{proposal.map((exercise, index) => {
              const selected = selectedIds.includes(exercise.id);
              const alreadyAdded = session?.exercises.some((current) => current.id === exercise.id);
              return <Pressable key={exercise.id} disabled={!!alreadyAdded} accessibilityRole="checkbox" accessibilityState={{ checked: selected, disabled: !!alreadyAdded }} onPress={() => setSelectedIds((existing) => selected ? existing.filter((id) => id !== exercise.id) : [...existing, exercise.id])} style={styles.proposalRow}>
                <AppText variant="caption" color={colors.muted} style={styles.index}>{index + 1}</AppText>
                <View style={{ flex: 1, gap: 3 }}><AppText variant="bodyStrong" color={selected ? colors.ink : colors.muted}>{exercise.name}</AppText><AppText variant="caption" color={colors.muted}>{alreadyAdded ? 'Already in workout' : `${exercise.muscles?.[0]} · ${exercise.equipment} · ${exercise.sets} × ${exercise.reps}`}</AppText></View>
                <Ionicons name={selected ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={selected ? colors.atlantic : colors.muted} />
              </Pressable>;
            })}</View>
            <View style={styles.changeSummary}>
              <AppText variant="bodyStrong">Proposed change</AppText>
              <AppText variant="body">Add {accepted.length} exercise{accepted.length === 1 ? '' : 's'} to {session?.title}. Your {session?.exercises.length ?? 0} existing exercises stay in place. Saved routines and other sessions are unchanged.</AppText>
            </View>
            <Pressable disabled={!accepted.length} accessibilityRole="button" onPress={() => { onAccept(accepted); close(); }} style={[styles.mainButton, !accepted.length && styles.disabled]}><AppText variant="bodyStrong" color={colors.white}>Add {accepted.length} to workout</AppText></Pressable>
            <Pressable accessibilityRole="button" onPress={() => setProposal(null)} style={styles.secondary}><AppText variant="bodyStrong" color={colors.atlantic}>Edit description</AppText></Pressable>
            <AppText variant="caption" color={colors.muted}>This preview cannot account for every constraint or training consideration. Future AI suggestions will explain uncertainty and request approval before applying changes.</AppText>
          </>}
        </ScrollView>
      </View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.surface, width: '100%', maxWidth: 570, alignSelf: 'center', maxHeight: '88%', minHeight: 300, borderTopLeftRadius: radius.large, borderTopRightRadius: radius.large, paddingHorizontal: spacing.x5, paddingBottom: spacing.x6 },
  grabber: { width: 48, height: 5, backgroundColor: '#C8D1D4', borderRadius: radius.circle, alignSelf: 'center', marginTop: spacing.x3, marginBottom: spacing.x4 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.x2, marginBottom: spacing.x5 },
  heading: { fontSize: 24, lineHeight: 30 },
  iconButton: { width: layout.minimumTouchTarget, height: layout.minimumTouchTarget, alignItems: 'center', justifyContent: 'center' },
  content: { gap: spacing.x4, paddingBottom: spacing.x5 },
  requestInput: { backgroundColor: colors.canvas, borderColor: colors.line, borderWidth: 1, borderRadius: radius.small, color: colors.ink, minHeight: 144, padding: spacing.x4, textAlignVertical: 'top', fontSize: 17 },
  mainButton: { backgroundColor: colors.atlantic, borderRadius: radius.small, minHeight: 55, justifyContent: 'center', alignItems: 'center', padding: spacing.x3 },
  secondary: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  error: { borderLeftWidth: 3, borderColor: '#A14B3F', paddingHorizontal: spacing.x3 },
  profileHint: { borderLeftWidth: 2, borderColor: colors.atlantic, paddingLeft: spacing.x3, gap: spacing.x2 },
  proposalList: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  proposalRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.x3, minHeight: 70, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  index: { width: 17, textAlign: 'center' },
  changeSummary: { gap: spacing.x2, padding: spacing.x4, backgroundColor: colors.canvas, borderRadius: radius.small },
  disabled: { opacity: 0.4 },
});
