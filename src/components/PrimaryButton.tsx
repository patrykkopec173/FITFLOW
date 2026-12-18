import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from './AppIcon';
import { AppText } from './AppText';
import { colors, radius, spacing } from '../design/tokens';

type Props = {
  label: string;
  onPress: () => void;
  contrast?: boolean;
};

export function PrimaryButton({ label, onPress, contrast = false }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.button, contrast ? styles.contrast : styles.standard, pressed && styles.pressed]}
    >
      <View style={styles.textSpace} />
      <AppText variant="bodyStrong" color={colors.white} style={styles.label}>{label}</AppText>
      <Ionicons name="arrow-forward" size={22} color={colors.white} accessible={false} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 62, borderRadius: radius.medium, paddingHorizontal: spacing.x5, alignItems: 'center', justifyContent: 'space-between', flexDirection: 'row' },
  standard: { backgroundColor: colors.atlantic },
  contrast: { backgroundColor: colors.atlanticStrong },
  textSpace: { width: 22 },
  label: { fontSize: 18, lineHeight: 24 },
  pressed: { opacity: 0.85 },
});
