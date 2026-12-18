import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from './AppIcon';
import { AppText } from './AppText';
import { colors, spacing } from '../design/tokens';
import { fullDate, parseDateKey } from '../utils/calendar';
import type { RoutineOccurrence, RoutineTimeline as Timeline } from '../utils/routineTimeline';

type Props = {
  timeline: Timeline;
  onOpenDate: (dateKey: string) => void;
  excludeSessionId?: string;
  showEmpty?: boolean;
};

const statusLabel: Record<RoutineOccurrence['status'], string> = {
  completed: 'Completed',
  'in-progress': 'Unfinished',
  'not-logged': 'Not logged',
  scheduled: 'Planned',
};

function dateLabel(key: string): string {
  const parsed = parseDateKey(key);
  return parsed ? `${fullDate(parsed)} ${parsed.year}` : key;
}

export function RoutineTimeline({ timeline, onOpenDate, excludeSessionId, showEmpty = true }: Props) {
  const [showAll, setShowAll] = useState(false);
  const past = timeline.past.filter((item) => item.sessionId !== excludeSessionId);
  const upcoming = timeline.upcoming.filter((item) => item.sessionId !== excludeSessionId);
  const count = past.length + upcoming.length;
  if (!count && !showEmpty) return null;
  if (!count) return <AppText variant="body" color={colors.muted}>No dates scheduled yet. Choose Schedule to add this routine to your calendar.</AppText>;

  const renderSection = (label: string, entries: RoutineOccurrence[]) => entries.length > 0 && (
    <View style={styles.section} key={label}>
      <AppText variant="bodyStrong">{label}</AppText>
      {(showAll ? entries : entries.slice(0, 3)).map((entry) => (
        <Pressable key={entry.sessionId} accessibilityRole="button" accessibilityLabel={`View ${dateLabel(entry.dateKey)}: ${statusLabel[entry.status]}`} onPress={() => onOpenDate(entry.dateKey)} style={styles.occurrence}>
          <View style={styles.occurrenceText}>
            <AppText variant="bodyStrong">{dateLabel(entry.dateKey)}</AppText>
            <AppText variant="caption" color={colors.muted}>{entry.description}</AppText>
          </View>
          <View style={styles.occurrenceRight}>
            <AppText variant="caption" color={entry.status === 'completed' ? colors.atlantic : colors.muted}>{statusLabel[entry.status]}</AppText>
            <Ionicons name="chevron-forward" size={17} color={colors.atlantic} />
          </View>
        </Pressable>
      ))}
    </View>
  );

  return <View style={styles.timeline}>
    <AppText variant="caption" color={colors.muted}>{timeline.completedCount} completed · {timeline.past.length + timeline.upcoming.length} total scheduled dates</AppText>
    {renderSection('Previous dates', past)}
    {renderSection('Upcoming dates', upcoming)}
    {(past.length > 3 || upcoming.length > 3) && <Pressable accessibilityRole="button" accessibilityState={{ expanded: showAll }} onPress={() => setShowAll((value) => !value)} style={styles.showAll}>
      <AppText variant="bodyStrong" color={colors.atlantic}>{showAll ? 'Show fewer dates' : `View all ${count} dates`}</AppText>
      <Ionicons name={showAll ? 'chevron-up' : 'chevron-down'} size={18} color={colors.atlantic} />
    </Pressable>}
  </View>;
}

const styles = StyleSheet.create({
  timeline: { gap: spacing.x3, paddingBottom: spacing.x4 },
  section: { gap: spacing.x1 },
  occurrence: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: spacing.x3, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingVertical: spacing.x3 },
  occurrenceText: { flex: 1, gap: spacing.x1 },
  occurrenceRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.x2 },
  showAll: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.x2 },
});
