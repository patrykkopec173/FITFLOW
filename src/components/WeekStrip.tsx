import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from './AppText';
import { colors, radius, spacing } from '../design/tokens';
import type { WeekDay } from '../types/fitness';

type Props = {
  days: WeekDay[];
  selectedDate: number;
  onSelect: (date: number) => void;
};

export function WeekStrip({ days, selectedDate, onSelect }: Props) {
  return (
    <View style={styles.row} accessibilityLabel="Training week, 23 to 29 November">
      {days.map((day) => {
        const selected = selectedDate === day.date;
        return (
          <Pressable
            key={day.date}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${day.fullDay}, ${day.date} November${day.session ? ', workout ' + day.session.status : ', no scheduled workout'}`}
            onPress={() => onSelect(day.date)}
            style={({ pressed }) => [styles.day, selected && styles.selected, pressed && styles.pressed]}
          >
            <AppText variant="caption" color={selected ? colors.white : colors.muted} style={styles.dayName}>
              {day.day}
            </AppText>
            <AppText variant="bodyStrong" color={selected ? colors.white : colors.ink} style={styles.dayNumber}>
              {day.date}
            </AppText>
            <View
              style={[
                styles.indicator,
                day.session && { backgroundColor: selected ? colors.white : colors.atlantic },
              ]}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.x5, marginBottom: spacing.x7 },
  day: { flex: 1, minHeight: 77, maxWidth: 54, alignItems: 'center', justifyContent: 'center', borderRadius: radius.medium, gap: 3 },
  selected: { backgroundColor: colors.atlantic },
  pressed: { opacity: 0.72 },
  dayName: { fontSize: 13, lineHeight: 17 },
  dayNumber: { fontSize: 23, lineHeight: 28 },
  indicator: { height: 5, width: 5, borderRadius: radius.circle, backgroundColor: 'transparent', marginTop: 2 },
});
