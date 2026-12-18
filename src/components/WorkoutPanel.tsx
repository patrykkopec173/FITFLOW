import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from './AppIcon';
import { AppText } from './AppText';
import { PrimaryButton } from './PrimaryButton';
import { colors, radius, spacing } from '../design/tokens';
import type { TrainingSession } from '../types/fitness';

type Props = {
  session?: TrainingSession;
  isToday: boolean;
  onPrimaryAction: (label: string) => void;
};

export function WorkoutPanel({ session, isToday, onPrimaryAction }: Props) {
  const [expanded, setExpanded] = useState(false);
  const isCompleted = session?.status === 'completed';
  const shownExercises = session?.exercises.slice(0, expanded ? undefined : 2) ?? [];

  if (!session) {
    return (
      <View style={styles.container}>
        <AppText variant="eyebrow" color={colors.mutedOnDark}>REST DAY</AppText>
        <AppText variant="workout" color={colors.onDark} style={styles.title}>No session planned</AppText>
        <AppText variant="body" color={colors.mutedOnDark} style={styles.restDescription}>
          Your next planned strength session is on Thursday, 26 November.
        </AppText>
        <PrimaryButton label="View next session" contrast onPress={() => onPrimaryAction('Next session')} />
      </View>
    );
  }

  const actionLabel = isCompleted ? 'View session summary' : isToday ? 'Start workout' : 'View planned workout';
  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <AppText variant="eyebrow" color={colors.mutedOnDark} style={styles.eyebrow}>
          {isCompleted ? 'COMPLETED SESSION' : isToday ? "TODAY'S WORKOUT" : 'PLANNED WORKOUT'}
        </AppText>
        <View style={styles.status}>
          <Ionicons name={isCompleted ? 'checkmark-circle-outline' : 'calendar-outline'} size={15} color={colors.ink} accessible={false} />
          <AppText variant="caption" color={colors.ink} style={styles.statusText}>{isCompleted ? 'Completed' : 'Scheduled'}</AppText>
        </View>
      </View>
      <AppText variant="workout" color={colors.onDark} style={styles.title}>{session.title}</AppText>
      <View style={styles.metadata}>
        <AppText variant="body" color={colors.onDark} style={styles.metaText}>
          {session.exercises.length} exercises  ·  {session.durationMinutes} min
        </AppText>
        <View style={styles.typeGroup}>
          <Ionicons name="barbell-outline" size={17} color={colors.mutedOnDark} accessible={false} />
          <AppText variant="caption" color={colors.mutedOnDark}>Strength</AppText>
        </View>
      </View>

      <View style={styles.exerciseList}>
        {shownExercises.map((exercise) => (
          <View key={exercise.id} style={styles.exerciseRow}>
            <AppText variant="body" color={colors.onDark} style={styles.exerciseName} numberOfLines={2}>
              {exercise.name}
            </AppText>
            <AppText variant="bodyStrong" color={colors.onDark} style={styles.sets}>
              {exercise.sets} × {exercise.reps}
            </AppText>
          </View>
        ))}
      </View>
      {session.exercises.length > 2 && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={expanded ? 'Show fewer exercises' : 'View all exercises'}
          onPress={() => setExpanded((value) => !value)}
          style={({ pressed }) => [styles.viewAll, pressed && { opacity: 0.72 }]}
        >
          <AppText variant="body" color={colors.mutedOnDark}>
            {expanded ? 'Show fewer exercises' : 'View all exercises'}
          </AppText>
          <Ionicons name={expanded ? 'chevron-up' : 'chevron-forward'} size={18} color={colors.mutedOnDark} accessible={false} />
        </Pressable>
      )}
      <PrimaryButton label={actionLabel} contrast onPress={() => onPrimaryAction(actionLabel)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.slate, borderRadius: radius.feature, padding: spacing.x6 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.x2 },
  eyebrow: { flexShrink: 1 },
  status: { flexDirection: 'row', alignItems: 'center', gap: spacing.x2, borderRadius: radius.circle, paddingHorizontal: spacing.x3, minHeight: 30, backgroundColor: colors.status },
  statusText: { fontSize: 13 },
  title: { marginTop: spacing.x4, marginBottom: spacing.x2 },
  restDescription: { marginBottom: spacing.x6 },
  metadata: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'center', gap: spacing.x2, marginBottom: spacing.x7 },
  metaText: { fontSize: 14 },
  typeGroup: { flexDirection: 'row', gap: 5, alignItems: 'center' },
  exerciseList: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#6A787F' },
  exerciseRow: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#6A787F', paddingVertical: spacing.x4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.x3 },
  exerciseName: { flex: 1, fontSize: 15, lineHeight: 21 },
  sets: { fontSize: 15, textAlign: 'right' },
  viewAll: { minHeight: 56, paddingTop: spacing.x2, marginBottom: spacing.x4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
