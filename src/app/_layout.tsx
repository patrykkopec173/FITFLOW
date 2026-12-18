import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import {
  Barlow_400Regular,
  Barlow_500Medium,
  Barlow_600SemiBold,
  Barlow_700Bold,
  Barlow_700Bold_Italic,
} from '@expo-google-fonts/barlow';
import { StatusBar } from 'expo-status-bar';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors } from '../design/tokens';
import { TrainingProvider } from '../state/TrainingContext';
import { AssistantProvider } from '../state/AssistantContext';
import { ProfileProvider } from '../state/ProfileContext';
import { PinProvider, usePin } from '../state/PinContext';
import { PinGate } from '../components/PinGate';

function ProfileData() {
  const { scopeId } = usePin();
  // Every screen and state provider is remounted after a profile change.
  // This prevents React state from one user leaking into the next user's UI.
  return <AppProviders key={scopeId}/>;
}
function AppProviders() {
  return <TrainingProvider><ProfileProvider><AssistantProvider>
    <StatusBar style="dark" />
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas } }} />
  </AssistantProvider></ProfileProvider></TrainingProvider>;
}

export default function RootLayout() {
  const [loaded, fontError] = useFonts({
    Barlow_400Regular,
    Barlow_500Medium,
    Barlow_600SemiBold,
    Barlow_700Bold,
    Barlow_700Bold_Italic,
  });

  // A blocked or slow hosted font request must never leave the web preview
  // permanently blank. Browser fallback fonts can render the UI immediately.
  // Native platforms still wait for the bundled typeface on first load.
  if (Platform.OS !== 'web' && !loaded && !fontError) {
    return <View style={{ flex: 1, backgroundColor: colors.canvas }} />;
  }

  return (
    <SafeAreaProvider>
      <PinProvider><PinGate><ProfileData/></PinGate></PinProvider>
    </SafeAreaProvider>
  );
}
