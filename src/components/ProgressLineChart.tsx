import { useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { AppText } from './AppText';
import { colors, spacing } from '../design/tokens';
import { fullDate, parseDateKey } from '../utils/calendar';

export type ChartObservation = { id: string; day: string; value: number };

const numberText = (value: number) => Number(value.toFixed(2)).toLocaleString('en-IE', { maximumFractionDigits: 2 });
const compactDay = (day: string) => {
  const parsed = parseDateKey(day);
  return parsed ? fullDate(parsed) : day;
};

/** Lightweight React Native chart: no generated values or web-only graphics. */
export function ProgressLineChart({ points, unit, label }: { points: ChartObservation[]; unit: string; label: string }) {
  const { width } = useWindowDimensions();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const recent = points.slice(-28);
  const selected = recent.find((point) => point.id === selectedId) ?? recent.at(-1);
  const selectedIndex = selected ? recent.findIndex((point) => point.id === selected.id) : -1;
  const graphWidth = Math.max(215, Math.min(width, 480) - (width <= 370 ? 32 : 40) - 48);
  const graphHeight = 168;
  if (!recent.length) return null;

  const observedMin = Math.min(...recent.map((point) => point.value));
  const observedMax = Math.max(...recent.map((point) => point.value));
  const spread = observedMax - observedMin;
  const pad = spread > 0 ? spread * 0.18 : Math.max(0.5, observedMax * 0.03);
  const axisMin = Math.max(0, observedMin - pad);
  const axisMax = observedMax + pad;
  const scale = Math.max(0.001, axisMax - axisMin);
  const coordinates = recent.map((point, index) => ({
    ...point,
    x: recent.length === 1 ? graphWidth / 2 : 18 + index / (recent.length - 1) * (graphWidth - 36),
    y: (axisMax - point.value) / scale * graphHeight,
  }));

  return <View style={styles.root} accessibilityLabel={`${label}: ${recent.length} actual measurements`}>
    <View style={styles.chartRow}>
      <View style={styles.scale}>
        <AppText variant="caption" color={colors.muted}>{numberText(axisMax)}</AppText>
        <AppText variant="caption" color={colors.muted}>{numberText(axisMin)}</AppText>
      </View>
      <View style={[styles.plot, { width: graphWidth, height: graphHeight }]}>
        {[0, 0.5, 1].map((fraction) => <View key={fraction} pointerEvents="none" style={[styles.guide, { top: graphHeight * fraction, width: graphWidth }]} />)}
        {coordinates.slice(1).map((point, index) => {
          const previous = coordinates[index];
          const dx = point.x - previous.x;
          const dy = point.y - previous.y;
          const length = Math.hypot(dx, dy);
          return <View pointerEvents="none" key={`${previous.id}-${point.id}`} style={[styles.segment, {
            left: (point.x + previous.x - length) / 2,
            top: (point.y + previous.y) / 2 - 1.5,
            width: length,
            transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }],
          }]} />;
        })}
        {coordinates.map((point) => <Pressable key={point.id} accessibilityRole="button" accessibilityLabel={`${compactDay(point.day)}: ${numberText(point.value)} ${unit}`} accessibilityState={{ selected: selected?.id === point.id }} onPress={() => setSelectedId(point.id)} style={[styles.pointTarget, { left: point.x - 18, top: point.y - 18 }]}>
          <View style={[styles.dot, selected?.id === point.id && styles.activeDot]} />
        </Pressable>)}
      </View>
    </View>
    <View style={styles.dateAxis}><AppText variant="caption" color={colors.muted}>{compactDay(recent[0].day)}</AppText><AppText variant="caption" color={colors.muted}>{compactDay(recent.at(-1)!.day)}</AppText></View>
    <View style={styles.selection}><View style={{ flex: 1, gap: spacing.x1 }}><AppText variant="caption" color={colors.muted}>{selected ? compactDay(selected.day) : ''}</AppText><AppText variant="bodyStrong">{selected ? `${numberText(selected.value)} ${unit}` : ''}</AppText></View><AppText variant="caption" color={colors.muted}>{selectedIndex + 1} / {recent.length}</AppText></View>
    {recent.length > 1 && <View style={styles.pointNavigation}><Pressable accessibilityRole="button" disabled={selectedIndex <= 0} onPress={() => setSelectedId(recent[selectedIndex - 1].id)} style={styles.navigateButton}><AppText variant="bodyStrong" color={selectedIndex <= 0 ? colors.muted : colors.atlantic}>Previous reading</AppText></Pressable><Pressable accessibilityRole="button" disabled={selectedIndex >= recent.length - 1} onPress={() => setSelectedId(recent[selectedIndex + 1].id)} style={styles.navigateButton}><AppText variant="bodyStrong" color={selectedIndex >= recent.length - 1 ? colors.muted : colors.atlantic}>Next reading</AppText></Pressable></View>}
    {points.length > recent.length && <AppText variant="caption" color={colors.muted}>Showing the most recent {recent.length} of {points.length} measurements in this period.</AppText>}
    {recent.length === 1 && <AppText variant="caption" color={colors.muted}>One reading recorded. Add another on a different date to see a trend.</AppText>}
  </View>;
}

const styles = StyleSheet.create({
  root: { gap: spacing.x3 },
  chartRow: { flexDirection: 'row', gap: spacing.x2, paddingTop: spacing.x2 },
  scale: { width: 40, justifyContent: 'space-between', alignItems: 'flex-end', paddingBottom: 0 },
  plot: { position: 'relative' },
  guide: { position: 'absolute', left: 0, height: StyleSheet.hairlineWidth, backgroundColor: colors.line },
  segment: { position: 'absolute', height: 3, borderRadius: 2, backgroundColor: colors.atlantic },
  pointTarget: { position: 'absolute', width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.atlantic, borderWidth: 2, borderColor: colors.canvas },
  activeDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.atlanticStrong, borderColor: colors.white, borderWidth: 3 },
  dateAxis: { marginLeft: 48, flexDirection: 'row', justifyContent: 'space-between' },
  selection: { flexDirection: 'row', alignItems: 'center', gap: spacing.x3, paddingTop: spacing.x3, borderTopWidth: 1, borderColor: colors.line },
  pointNavigation: { flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: colors.line, paddingBottom: spacing.x2 },
  navigateButton: { minHeight: 44, justifyContent: 'center', paddingRight: spacing.x3 },
});
