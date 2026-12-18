import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from './AppIcon';
import { AppText } from './AppText';
import { colors, radius, spacing } from '../design/tokens';
import { useTraining } from '../state/TrainingContext';

/** In-app return affordance while an active workout is minimised. */
export function ActiveWorkoutBanner() {
  const { draft, getSessionById } = useTraining();
  if (!draft || draft.phase !== 'active') return null;
  const title = getSessionById(draft.sessionId)?.title ?? 'Workout';
  const completed = Object.values(draft.logs).flat().filter((set) => set.done).length;
  return <Pressable accessibilityRole="button" accessibilityLabel={`Resume ${title} workout`} onPress={() => router.push({ pathname: '/workout', params: { sessionId: draft.sessionId } })} style={styles.banner}>
    <View style={styles.dot} />
    <View style={styles.copy}>
      <AppText variant="bodyStrong" color={colors.white}>{title} is in progress</AppText>
      <AppText variant="caption" color={colors.mutedOnDark}>{completed} sets logged · Tap to resume</AppText>
    </View>
    <Ionicons name="arrow-forward" size={22} color={colors.white} />
  </Pressable>;
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: spacing.x3, paddingHorizontal: spacing.x4, paddingVertical: spacing.x3, backgroundColor: colors.slate, borderRadius: radius.small, marginTop: spacing.x3, minHeight: 66 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#91C5C0' },
  copy: { flex: 1, gap: 2 },
});
