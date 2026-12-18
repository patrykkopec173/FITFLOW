import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '../components/AppIcon';
import { AppText } from '../components/AppText';
import { colors, layout, radius, spacing } from '../design/tokens';
import { useTraining } from '../state/TrainingContext';
import { buildProgressionReview } from '../utils/progressionReview';

export default function ProgressionReviewScreen() {
  const { sessionId } = useLocalSearchParams<{ sessionId?: string }>();
  const training = useTraining();
  const { width } = useWindowDimensions();
  const record = training.records.find((item) => item.sessionId === sessionId);
  const planned = training.plannedWorkouts.find((item) => item.session.id === sessionId);
  const routine = planned ? training.routines.find((item) => item.id === planned.routineId) : undefined;
  const review = record ? buildProgressionReview(record, training.records, routine) : null;
  const decision = sessionId ? training.reviewDecisions[sessionId] : undefined;
  const [proposedReps, setProposedReps] = useState(review?.proposal ? String(review.proposal.proposedReps) : '');
  const [reflectionDraft, setReflectionDraft] = useState(record?.reflection ?? '');
  const [notice, setNotice] = useState('');

  const leave = (destination: 'home' | 'training') => {
    if (sessionId) training.updateRecordReflection(sessionId, reflectionDraft);
    if (sessionId && !decision) training.setReviewDecision(sessionId, 'deferred');
    router.replace(destination === 'home' ? '/' : planned ? { pathname: '/training', params: { date: planned.dateKey } } : '/training');
  };
  const apply = () => {
    if (!sessionId || !routine || !review?.proposal) return;
    const result = training.approveRepTarget({
      routineId: routine.id,
      sessionId,
      exerciseId: review.proposal.exerciseId,
      expectedReps: review.proposal.currentReps,
      requestedReps: Number(proposedReps),
    });
    setNotice('error' in result ? result.error : 'Applied to your reusable routine. Existing scheduled workouts were not changed.');
  };
  const saveReflection = () => {
    if (!sessionId) return;
    training.updateRecordReflection(sessionId, reflectionDraft);
    setNotice('Your note was saved with this completed workout. No routine targets were changed.');
  };

  return <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
    <View style={styles.header}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back to Training" onPress={() => leave('training')} style={styles.headerControl}><Ionicons name="chevron-back" size={25} color={colors.ink} /></Pressable>
      <AppText variant="section">Progression review</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel="Close review" onPress={() => leave('training')} style={styles.headerControl}><AppText variant="bodyStrong" color={colors.atlantic}>Close</AppText></Pressable>
    </View>
    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator contentContainerStyle={[styles.content, { paddingHorizontal: width <= 370 ? spacing.x4 : spacing.x5 }]}>
      {!record || !review ? <View style={styles.section}>
        <AppText variant="section">Workout record unavailable</AppText>
        <AppText variant="body" color={colors.muted}>Return to Training to choose a completed workout.</AppText>
        <Pressable accessibilityRole="button" onPress={() => router.replace('/training')} style={styles.primaryButton}><AppText variant="bodyStrong" color={colors.white}>Back to Training</AppText></Pressable>
      </View> : <>
        <AppText variant="eyebrow" color={colors.muted}>AFTER YOUR WORKOUT</AppText>
        <AppText variant="display" style={styles.title}>{record.sessionTitle}</AppText>
        <AppText variant="body" color={colors.muted}>Review what you actually logged before considering any change. This is a rule-based preview, not live AI coaching.</AppText>
        <View style={styles.section}>
          <AppText variant="section">What the record shows</AppText>
          {review.observations.map((item) => <View key={item.exerciseId} style={styles.observation}>
            <AppText variant="bodyStrong">{item.name}</AppText>
            <AppText variant="body" color={colors.muted}>{item.current}{item.previous ? ` · ${item.previous}` : ' · No earlier logged performance'}</AppText>
          </View>)}
          {record.difficulty && <AppText variant="body" color={colors.muted}>Your difficulty check-in: {record.difficulty}</AppText>}
        </View>

        <View style={styles.section}>
          <AppText variant="section">A considered next step</AppText>
          <AppText variant="body" color={colors.muted}>{review.explanation}</AppText>
          {decision === 'dismissed' ? <View style={styles.message}>
            <AppText variant="bodyStrong">Suggestion dismissed</AppText>
            <AppText variant="body" color={colors.muted}>Your routine is unchanged. You can reconsider the option if you want.</AppText>
            {review.proposal && <Pressable accessibilityRole="button" onPress={() => { if (sessionId) training.setReviewDecision(sessionId, 'deferred'); }} style={styles.secondaryButton}><AppText variant="bodyStrong" color={colors.atlantic}>Reconsider suggestion</AppText></Pressable>}
          </View> : review.proposal && decision !== 'accepted' ? <View style={styles.suggestion}>
            <AppText variant="eyebrow" color={colors.atlantic}>OPTIONAL · LIMITED EVIDENCE</AppText>
            <AppText variant="section">{review.proposal.exerciseName}</AppText>
            <View style={styles.changeRow}>
              <View style={styles.changeHalf}><AppText variant="caption" color={colors.muted}>CURRENT TARGET</AppText><AppText variant="stat">{review.proposal.currentReps}</AppText><AppText variant="caption" color={colors.muted}>reps per set</AppText></View>
              <Ionicons name="arrow-forward" size={21} color={colors.atlantic} />
              <View style={styles.changeHalf}><AppText variant="caption" color={colors.muted}>PROPOSED TARGET</AppText><TextInput accessibilityLabel="Edit proposed reps" keyboardType="number-pad" value={proposedReps} onChangeText={setProposedReps} style={styles.repInput} /><AppText variant="caption" color={colors.muted}>editable reps</AppText></View>
            </View>
            <AppText variant="bodyStrong">Why this appeared</AppText>
            <AppText variant="body" color={colors.muted}>{review.proposal.evidence}</AppText>
            <AppText variant="body" color={colors.muted}>{review.proposal.rationale}</AppText>
            <AppText variant="bodyStrong">{review.question}</AppText>
            <Pressable accessibilityRole="button" onPress={apply} style={styles.primaryButton}><AppText variant="bodyStrong" color={colors.white}>Apply this change to my routine</AppText></Pressable>
            <Pressable accessibilityRole="button" onPress={() => { if (sessionId) training.setReviewDecision(sessionId, 'dismissed'); setNotice('Suggestion dismissed. Your routine is unchanged.'); }} style={styles.secondaryButton}><AppText variant="bodyStrong" color={colors.atlantic}>Dismiss suggestion</AppText></Pressable>
          </View> : decision === 'accepted' ? <View style={styles.message}><AppText variant="bodyStrong" color={colors.atlantic}>Change accepted</AppText><AppText variant="body">Your saved routine was updated only after approval. Previously scheduled workouts were left unchanged.</AppText></View> : <View style={styles.message}>
            <AppText variant="bodyStrong">No automatic changes</AppText>
            <AppText variant="body" color={colors.muted}>{review.question}</AppText>
            {!routine && <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/plan', params: { fromSessionId: sessionId } })} style={styles.secondaryButton}><AppText variant="bodyStrong" color={colors.atlantic}>Create a reusable routine from this workout</AppText></Pressable>}
          </View>}
        </View>

        <View style={styles.section}>
          <AppText variant="section">Your perspective</AppText>
          <AppText variant="body" color={colors.muted}>Anything about effort, equipment, recovery or your goals that the log cannot tell us? This stays attached to the completed workout.</AppText>
          <TextInput accessibilityLabel="Note for the next workout review" multiline value={reflectionDraft} onChangeText={setReflectionDraft} placeholder="Optional notes for next time" placeholderTextColor={colors.muted} style={styles.noteInput} />
          <Pressable accessibilityRole="button" onPress={saveReflection} style={styles.secondaryButton}><AppText variant="bodyStrong" color={colors.atlantic}>Save my note</AppText></Pressable>
        </View>
        {!!notice && <View style={styles.notice}><AppText variant="body" color={colors.ink}>{notice}</AppText></View>}
        <Pressable accessibilityRole="button" onPress={() => leave('home')} style={styles.primaryButton}><AppText variant="bodyStrong" color={colors.white}>Save note &amp; go Home</AppText></Pressable>
        <Pressable accessibilityRole="button" onPress={() => leave('training')} style={styles.secondaryButton}><AppText variant="bodyStrong" color={colors.atlantic}>Save note &amp; return to Training</AppText></Pressable>
        <AppText variant="caption" color={colors.muted}>General progressive-training principles can guide a conversation, but these suggestions are not professional assessment. Only you can approve a routine edit.</AppText>
      </>}
      <View style={{ height: 72 }} />
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  header: { minHeight: 69, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingHorizontal: spacing.x4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerControl: { minWidth: 55, minHeight: 48, justifyContent: 'center' },
  content: { width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center', paddingTop: spacing.x6, gap: spacing.x4 },
  title: { fontSize: 35, lineHeight: 41 },
  section: { borderTopWidth: 1, borderColor: colors.line, marginTop: spacing.x3, paddingTop: spacing.x5, gap: spacing.x3 },
  observation: { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingVertical: spacing.x3, gap: spacing.x1 },
  suggestion: { borderLeftWidth: 3, borderColor: colors.atlantic, backgroundColor: colors.quiet, padding: spacing.x4, gap: spacing.x3, marginTop: spacing.x2 },
  changeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.x2 },
  changeHalf: { flex: 1, alignItems: 'center', gap: spacing.x1 },
  repInput: { borderWidth: 1, borderColor: colors.atlantic, borderRadius: radius.small, backgroundColor: colors.surface, width: 73, minHeight: 53, textAlign: 'center', fontSize: 27, color: colors.ink },
  primaryButton: { backgroundColor: colors.atlantic, minHeight: 54, borderRadius: radius.small, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.x3, marginTop: spacing.x2 },
  secondaryButton: { borderWidth: 1, borderColor: colors.line, minHeight: 48, borderRadius: radius.small, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.x3 },
  message: { gap: spacing.x3, paddingVertical: spacing.x2 },
  noteInput: { minHeight: 104, borderWidth: 1, borderColor: colors.line, borderRadius: radius.small, padding: spacing.x3, textAlignVertical: 'top', backgroundColor: colors.surface, fontSize: 16, color: colors.ink },
  notice: { borderLeftWidth: 3, borderColor: colors.atlantic, padding: spacing.x4, backgroundColor: colors.quiet },
});
