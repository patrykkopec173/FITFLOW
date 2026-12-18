import { Pressable, StyleSheet } from 'react-native';
import { usePathname } from 'expo-router';
import { AppText } from './AppText';
import { colors, layout, radius, spacing } from '../design/tokens';
import { useAssistant } from '../state/AssistantContext';
import type { AssistantTopic } from '../utils/assistantConversation';

type Props = { onPress?: () => void };

/** Universal entry point: quiet by default, one user-initiated tap to open. */
export function FloatingAssistantButton({ onPress }: Props) {
  const { open } = useAssistant();
  const pathname = usePathname();
  const topic: AssistantTopic = pathname === '/nutrition' ? 'Nutrition' : pathname === '/progress' || pathname === '/review' ? 'Progress' : pathname === '/training' || pathname === '/plan' || pathname === '/workout' ? 'Training' : 'General';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open AI assistant"
      onPress={onPress ?? (() => open(topic))}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <AppText variant="bodyStrong" color={colors.white} style={styles.text}>AI</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute', right: spacing.x5, bottom: layout.navigationHeight + spacing.x3,
    width: 54, height: 54, borderRadius: radius.circle, backgroundColor: colors.atlantic,
    justifyContent: 'center', alignItems: 'center', zIndex: 2,
  },
  text: { fontSize: 18, lineHeight: 24 },
  pressed: { opacity: 0.8 },
});
