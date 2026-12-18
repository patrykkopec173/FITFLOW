import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from './AppIcon';
import { AppText } from './AppText';
import { colors, layout } from '../design/tokens';

const tabs = [
  { label: 'Home', icon: 'home' },
  { label: 'Training', icon: 'barbell-outline' },
  { label: 'Nutrition', icon: 'restaurant-outline' },
  { label: 'Progress', icon: 'stats-chart-outline' },
] as const;

type TabName = 'Home' | 'Training' | 'Nutrition' | 'Progress';
type Props = { activeTab: TabName | null; onPendingTab: (tab: string) => void };

export function BottomNavigation({ activeTab, onPendingTab }: Props) {
  const openTab = (label: TabName) => {
    if (label === activeTab) return;
    if (label === 'Home') router.replace('/');
    else if (label === 'Training') router.replace('/training');
    else if (label === 'Nutrition') router.replace('/nutrition');
    else if (label === 'Progress') router.replace('/progress');
    else onPendingTab(label);
  };
  return (
    <View style={styles.shell}>
      <View style={styles.row} accessibilityRole="tablist">
        {tabs.map((tab) => {
          const active = tab.label === activeTab;
          return (
            <Pressable
              key={tab.label}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${tab.label} tab${active ? ', selected' : ''}`}
              onPress={() => openTab(tab.label)}
              style={({ pressed }) => [styles.tab, pressed && { opacity: 0.65 }]}
            >
              <Ionicons name={tab.icon} size={21} color={active ? colors.atlantic : colors.muted} accessible={false} />
              <AppText variant="caption" color={active ? colors.atlantic : colors.muted} style={active ? styles.activeLabel : undefined}>
                {tab.label}
              </AppText>
              {active && <View style={styles.selectionBar} />}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { backgroundColor: colors.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  row: { maxWidth: layout.maxContentWidth, width: '100%', alignSelf: 'center', flexDirection: 'row', minHeight: layout.navigationHeight },
  tab: { flex: 1, minHeight: layout.navigationHeight, alignItems: 'center', justifyContent: 'center', gap: 3, position: 'relative' },
  activeLabel: { fontFamily: 'Barlow_600SemiBold' },
  selectionBar: { position: 'absolute', bottom: 0, height: 3, width: 35, backgroundColor: colors.atlantic, borderRadius: 2 },
});
