import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Ionicons from './AppIcon';
import { AppText } from './AppText';
import { colors, layout, radius, spacing } from '../design/tokens';
import {
  calendarCells, monthNames, moveMonth, sameDay, sessionForDate, setMonth, systemToday,
  type CalendarDate,
} from '../utils/calendar';
import type { TrainingSession } from '../types/fitness';

type Props = {
  selected: CalendarDate;
  onSelect: (date: CalendarDate) => void;
  getSessionForDate?: (date: CalendarDate) => TrainingSession | undefined;
};

const weekdays = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function MonthCalendar({ selected, onSelect, getSessionForDate = sessionForDate }: Props) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(selected.year);
  const monthLabel = `${monthNames[selected.month]} ${selected.year}`;
  const cells = calendarCells(selected.year, selected.month);

  return (
    <View>
      <View style={styles.monthBar}>
        <Pressable
          accessibilityRole="button" accessibilityLabel="Previous month"
          onPress={() => onSelect(moveMonth(selected, -1))}
          style={styles.arrowButton}
        >
          <Ionicons name="chevron-back" size={25} color={colors.ink} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Choose month and year, ${monthLabel}`}
          onPress={() => { setPickerYear(selected.year); setPickerOpen(true); }}
          style={styles.monthNameButton}
        >
          <AppText variant="bodyStrong" style={styles.monthName} numberOfLines={1}>{monthLabel}</AppText>
          <Ionicons name="chevron-down" size={14} color={colors.muted} />
        </Pressable>
        <Pressable
          accessibilityRole="button" accessibilityLabel="Next month"
          onPress={() => onSelect(moveMonth(selected, 1))}
          style={styles.arrowButton}
        >
          <Ionicons name="chevron-forward" size={25} color={colors.ink} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Jump to today's date" onPress={() => onSelect(systemToday())} style={styles.todayButton}>
          <AppText variant="bodyStrong" color={colors.atlantic}>Today</AppText>
        </Pressable>
      </View>

      <View style={styles.weekdayRow} accessibilityLabel="Week begins Monday">
        {weekdays.map((day, index) => (
          <View key={index} style={styles.weekdayCell}>
            <AppText variant="caption" color={colors.muted} style={styles.weekdayText}>{day}</AppText>
          </View>
        ))}
      </View>
      <View style={styles.daysGrid}>
        {cells.map((day, index) => {
          if (day === null) return <View key={`empty-${index}`} style={styles.dayCell} />;
          const date = { year: selected.year, month: selected.month, day };
          const session = getSessionForDate(date);
          const active = sameDay(date, selected);
          const completed = session?.status === 'completed';
          return (
            <Pressable
              key={day}
              accessibilityRole="button"
              accessibilityLabel={`${day} ${monthNames[selected.month]} ${selected.year}${completed ? ', completed workout' : session ? ', scheduled workout' : ', no workout'}`}
              accessibilityState={{ selected: active }}
              onPress={() => onSelect(date)}
              style={({ pressed }) => [styles.dayCell, pressed && styles.pressed]}
            >
              <View style={[styles.dateCircle, active && styles.selectedCircle]}>
                <AppText variant="bodyStrong" color={active ? colors.white : colors.ink} style={styles.dayNumber}>{day}</AppText>
              </View>
              {completed ? (
                <Ionicons name="checkmark" size={17} color={colors.ink} style={styles.marker} accessible={false} />
              ) : session ? <View style={styles.dot} /> : null}
            </Pressable>
          );
        })}
      </View>
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <Ionicons name="checkmark" size={18} color={colors.ink} />
          <AppText variant="caption" color={colors.muted}>Completed</AppText>
        </View>
        <View style={styles.legendItem}>
          <View style={styles.legendDot} />
          <AppText variant="caption" color={colors.muted}>Scheduled</AppText>
        </View>
      </View>

      <Modal visible={pickerOpen} transparent animationType="fade" onRequestClose={() => setPickerOpen(false)}>
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setPickerOpen(false)} accessibilityLabel="Close month picker" />
          <View style={styles.picker}>
            <View style={styles.pickerHeader}>
              <AppText variant="section">Jump to month</AppText>
              <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => setPickerOpen(false)} style={styles.pickerClose}>
                <Ionicons name="close" size={23} color={colors.ink} />
              </Pressable>
            </View>
            <View style={styles.yearRow}>
              <Pressable accessibilityRole="button" accessibilityLabel="Previous year" onPress={() => setPickerYear((value) => value - 1)} style={styles.arrowButton}>
                <Ionicons name="chevron-back" size={24} color={colors.ink} />
              </Pressable>
              <AppText variant="bodyStrong" style={styles.yearText}>{pickerYear}</AppText>
              <Pressable accessibilityRole="button" accessibilityLabel="Next year" onPress={() => setPickerYear((value) => value + 1)} style={styles.arrowButton}>
                <Ionicons name="chevron-forward" size={24} color={colors.ink} />
              </Pressable>
            </View>
            <View style={styles.monthGrid}>
              {monthNames.map((month, index) => {
                const chosen = pickerYear === selected.year && index === selected.month;
                return (
                  <Pressable
                    key={month}
                    accessibilityRole="button"
                    accessibilityState={{ selected: chosen }}
                    onPress={() => { onSelect(setMonth(selected, pickerYear, index)); setPickerOpen(false); }}
                    style={[styles.monthOption, chosen && styles.monthOptionSelected]}
                  >
                    <AppText variant="bodyStrong" color={chosen ? colors.white : colors.ink}>{month.slice(0, 3)}</AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  monthBar: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.x3, marginBottom: spacing.x6 },
  arrowButton: { width: layout.minimumTouchTarget, height: layout.minimumTouchTarget, alignItems: 'center', justifyContent: 'center' },
  monthNameButton: { flex: 1, minWidth: 0, minHeight: layout.minimumTouchTarget, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  monthName: { fontSize: 22, lineHeight: 28, letterSpacing: -0.3 },
  todayButton: { minWidth: 57, height: layout.minimumTouchTarget, alignItems: 'flex-end', justifyContent: 'center' },
  weekdayRow: { flexDirection: 'row', marginBottom: spacing.x1 },
  weekdayCell: { width: `${100 / 7}%`, height: 25, alignItems: 'center', justifyContent: 'center' },
  weekdayText: { fontSize: 13 },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: `${100 / 7}%`, height: 53, alignItems: 'center', justifyContent: 'flex-start' },
  dateCircle: { width: 39, height: 39, borderRadius: radius.circle, alignItems: 'center', justifyContent: 'center' },
  selectedCircle: { backgroundColor: colors.atlantic },
  dayNumber: { fontSize: 18, lineHeight: 24 },
  marker: { position: 'absolute', bottom: -1 },
  dot: { width: 7, height: 7, backgroundColor: colors.atlantic, borderRadius: radius.circle, position: 'absolute', bottom: 3 },
  pressed: { opacity: 0.6 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: spacing.x7, marginTop: spacing.x2, paddingBottom: spacing.x6, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.x2 },
  legendDot: { width: 8, height: 8, backgroundColor: colors.atlantic, borderRadius: radius.circle },
  modalOverlay: { flex: 1, justifyContent: 'center', padding: spacing.x5, backgroundColor: colors.overlay },
  picker: { backgroundColor: colors.surface, borderRadius: radius.large, padding: spacing.x5, maxWidth: 460, width: '100%', alignSelf: 'center' },
  pickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pickerClose: { width: layout.minimumTouchTarget, height: layout.minimumTouchTarget, alignItems: 'center', justifyContent: 'center' },
  yearRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginVertical: spacing.x4, gap: spacing.x4 },
  yearText: { minWidth: 78, textAlign: 'center', fontSize: 21 },
  monthGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  monthOption: { flexBasis: '30%', flexGrow: 1, height: 45, alignItems: 'center', justifyContent: 'center', borderRadius: radius.small, backgroundColor: colors.canvas },
  monthOptionSelected: { backgroundColor: colors.atlantic },
});
