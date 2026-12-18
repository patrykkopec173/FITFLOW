import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from './AppIcon';
import { AppText } from './AppText';
import { colors, radius, spacing } from '../design/tokens';
import { fullDate, type CalendarDate } from '../utils/calendar';
import type { TrainingSession } from '../types/fitness';

type Props = {
  selected: CalendarDate;
  session?: TrainingSession;
  onViewExercises: () => void;
  onStart: () => void;
  onPending: (name: string) => void;
};

export function SelectedTrainingSession({ selected, session, onViewExercises, onStart, onPending }: Props) {
  const completed = session?.status === 'completed';
  return (
    <View style={styles.section}>
      <View style={styles.headingRow}>
        <AppText variant="section" style={styles.heading}>{fullDate(selected)}</AppText>
        {session && (
          <View style={styles.status}>
            <Ionicons name={completed ? 'checkmark-circle-outline' : 'calendar-outline'} size={17} color={colors.ink} />
            <AppText variant="caption">{completed ? 'Completed' : 'Scheduled'}</AppText>
          </View>
        )}
      </View>
      {session ? (
        <View style={styles.sessionPanel}>
          <AppText variant="workout" color={colors.onDark} style={styles.title}>{session.title}</AppText>
          <AppText variant="body" color={colors.mutedOnDark} style={styles.metadata}>
            {session.focus}  ·  {session.type}  ·  {session.durationMinutes} min
          </AppText>
          <Pressable accessibilityRole="button" onPress={onViewExercises} style={styles.viewExercises}>
            <AppText variant="bodyStrong" color={colors.onDark}>View exercises ({session.exercises.length})</AppText>
            <Ionicons name="arrow-forward" size={21} color={colors.onDark} />
          </Pressable>
          {!completed && (
            <Pressable accessibilityRole="button" onPress={onStart} style={styles.startButton}>
              <AppText variant="bodyStrong" color={colors.white} style={styles.startLabel}>Start workout</AppText>
            </Pressable>
          )}
        </View>
      ) : (
        <View style={styles.emptyDay}>
          <AppText variant="bodyStrong">No workout scheduled</AppText>
          <AppText variant="body" color={colors.muted} style={styles.emptyCopy}>Leave this day free, or add a session when ready.</AppText>
          <Pressable accessibilityRole="button" onPress={() => onPending('Schedule workout')} style={styles.scheduleAction}>
            <Ionicons name="add" size={18} color={colors.atlantic} />
            <AppText variant="bodyStrong" color={colors.atlantic}>Schedule workout</AppText>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: spacing.x6 },
  headingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.x2, justifyContent: 'space-between', marginBottom: spacing.x4 },
  heading: { flexShrink: 1, fontSize: 23, lineHeight: 29 },
  status: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.x3, gap: 6, backgroundColor: colors.status, borderRadius: radius.circle, minHeight: 32 },
  sessionPanel: { backgroundColor: colors.slate, borderRadius: radius.medium, padding: spacing.x5 },
  title: { fontSize: 30, lineHeight: 36 },
  metadata: { fontSize: 15, lineHeight: 21, marginTop: spacing.x1, marginBottom: spacing.x4 },
  viewExercises: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 53, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#809096' },
  startButton: { backgroundColor: colors.atlanticStrong, minHeight: 54, borderRadius: radius.small, alignItems: 'center', justifyContent: 'center', marginTop: spacing.x1 },
  startLabel: { fontSize: 18 },
  emptyDay: { paddingVertical: spacing.x5, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  emptyCopy: { marginTop: spacing.x2 },
  scheduleAction: { flexDirection: 'row', gap: 6, alignItems: 'center', alignSelf: 'flex-start', minHeight: 44, marginTop: spacing.x3 },
});
