import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../design/tokens';
import { LocalProfiles } from '../components/LocalProfiles';
export default function ProfilesScreen() {
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}><LocalProfiles onClose={() => router.replace('/profile')}/></SafeAreaView>;
}
