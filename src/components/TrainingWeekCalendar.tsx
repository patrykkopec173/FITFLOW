import { useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from './AppIcon';
import { AppText } from './AppText';
import { colors, layout, radius, spacing } from '../design/tokens';
import { addDays, monthNames, sameDay, weekDates, type CalendarDate } from '../utils/calendar';
import type { TrainingSession } from '../types/fitness';

type Props = {
  selected: CalendarDate;
  onSelect: (date: CalendarDate) => void;
  onToggleMonth: () => void;
  monthOpen: boolean;
  getSessionForDate: (date: CalendarDate) => TrainingSession | undefined;
};

const dayNames = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function TrainingWeekCalendar({ selected, onSelect, onToggleMonth, monthOpen, getSessionForDate }: Props) {
  const days = weekDates(selected);
  const swipeStartX = useRef<number | null>(null);
  const shiftWeek = (weeks: number) => onSelect(addDays(selected, weeks * 7));

  return (
    <View>
      <View style={styles.monthBar}>
        {!monthOpen && <Pressable accessibilityRole="button" accessibilityLabel="Previous week" onPress={() => shiftWeek(-1)} style={styles.arrow}>
          <Ionicons name="chevron-back" size={24} color={colors.ink} />
        </Pressable>}
        <AppText variant="bodyStrong" style={styles.monthLabel}>{monthOpen ? 'Full calendar' : `${monthNames[selected.month]} ${selected.year}`}</AppText>
        {!monthOpen && <Pressable accessibilityRole="button" accessibilityLabel="Next week" onPress={() => shiftWeek(1)} style={styles.arrow}>
          <Ionicons name="chevron-forward" size={24} color={colors.ink} />
        </Pressable>}
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: monthOpen }} onPress={onToggleMonth} style={styles.monthToggle}>
          <AppText variant="bodyStrong" color={colors.atlantic} style={styles.toggleLabel}>{monthOpen ? 'Week view' : 'Month view'}</AppText>
          <Ionicons name={monthOpen ? 'chevron-up' : 'chevron-down'} color={colors.atlantic} size={14} />
        </Pressable>
      </View>
      {!monthOpen && (
        <View style={styles.weekRow} accessibilityLabel="Training week. Swipe horizontally to move by one week."
          onTouchStart={(event) => { swipeStartX.current = event.nativeEvent.pageX; }}
          onTouchEnd={(event) => {
            if (swipeStartX.current === null) return;
            const distance = event.nativeEvent.pageX - swipeStartX.current;
            swipeStartX.current = null;
            if (distance < -60) shiftWeek(1);
            if (distance > 60) shiftWeek(-1);
          }}
        >
          {days.map((day, index) => {
            const active = sameDay(day, selected);
            const session = getSessionForDate(day);
            return (
              <Pressable key={`${day.year}-${day.month}-${day.day}`} onPress={() => onSelect(day)} accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${dayNames[index]}, ${day.day} ${monthNames[day.month]}${session ? `, ${session.status} ${session.title}` : ', no workout'}`}
                style={styles.day}
              >
                <AppText variant="caption" color={colors.muted} style={styles.dayName}>{dayNames[index]}</AppText>
                <View style={[styles.dayCircle, active && styles.activeCircle]}>
                  <AppText variant="bodyStrong" color={active ? colors.white : colors.ink} style={styles.dayNumber}>{day.day}</AppText>
                </View>
                {session?.status === 'completed'
                  ? <Ionicons name="checkmark" size={15} color={colors.ink} />
                  : <View style={[styles.marker, session && styles.scheduled]} />}
              </Pressable>
            );
          })}
        </View>
      )}
      {!monthOpen && (
        <View style={styles.legend}>
          <Ionicons name="checkmark" size={16} color={colors.ink} />
          <AppText variant="caption" color={colors.muted}>Completed</AppText>
          <View style={styles.legendDot} />
          <AppText variant="caption" color={colors.muted}>Scheduled</AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  monthBar: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.x2, marginBottom: spacing.x4 },
  monthLabel: { flex: 1, textAlign: 'center', fontSize: 19, lineHeight: 25 },
  arrow: { width: 35, height: layout.minimumTouchTarget, alignItems: 'center', justifyContent: 'center' },
  monthToggle: { minHeight: layout.minimumTouchTarget, flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: spacing.x2 },
  toggleLabel: { fontSize: 14 },
  weekRow: { flexDirection: 'row', alignItems: 'flex-start' },
  day: { flex: 1, minHeight: 88, alignItems: 'center', justifyContent: 'flex-start', gap: 3 },
  dayName: { marginBottom: 1 },
  dayCircle: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: radius.circle },
  activeCircle: { backgroundColor: colors.atlantic },
  dayNumber: { fontSize: 17 },
  marker: { width: 6, height: 6, borderRadius: radius.circle, backgroundColor: 'transparent' },
  scheduled: { backgroundColor: colors.atlantic },
  legend: { marginTop: spacing.x2, paddingBottom: spacing.x5, flexDirection: 'row', alignItems: 'center', gap: spacing.x2, borderBottomColor: colors.line, borderBottomWidth: StyleSheet.hairlineWidth },
  legendDot: { marginLeft: spacing.x5, width: 7, height: 7, borderRadius: radius.circle, backgroundColor: colors.atlantic },
});
