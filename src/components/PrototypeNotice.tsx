import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from './AppIcon';
import { AppText } from './AppText';
import { colors, radius, spacing } from '../design/tokens';

type Props = {
  destination: string | null;
  onDismiss: () => void;
};

/** Honest feedback for routes intentionally excluded from the Home-only milestone. */
export function PrototypeNotice({ destination, onDismiss }: Props) {
  if (!destination) return null;
  return (
    <View style={styles.wrapper} pointerEvents="box-none">
      <View style={styles.notice} accessibilityLiveRegion="polite">
        <View style={styles.copy}>
          <AppText variant="bodyStrong">{destination}</AppText>
          <AppText variant="caption" color={colors.muted}>
            This interaction is reserved for the next approved design milestone.
          </AppText>
        </View>
        <Pressable onPress={onDismiss} accessibilityRole="button" accessibilityLabel="Dismiss notice" style={styles.close}>
          <Ionicons name="close" size={20} color={colors.ink} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: 'absolute', bottom: 83, left: spacing.x4, right: spacing.x4, alignItems: 'center' },
  notice: { maxWidth: 460, width: '100%', backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: radius.medium, flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.x3, paddingHorizontal: spacing.x4 },
  copy: { flex: 1, gap: 3 },
  close: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
});
