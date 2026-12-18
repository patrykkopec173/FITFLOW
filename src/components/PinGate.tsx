import { type ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { AppText } from './AppText';
import { colors } from '../design/tokens';
import { LocalProfiles } from './LocalProfiles';
import { usePin } from '../state/PinContext';

/** A locked profile never mounts the providers that read sensitive local records. */
export function PinGate({ children }: { children: ReactNode }) {
  const pin = usePin();
  if (!pin.ready) return <View style={{ flex:1, justifyContent:'center', alignItems:'center' }}><ActivityIndicator color={colors.atlantic}/><AppText>Opening FitFlow…</AppText></View>;
  if (pin.locked) return <LocalProfiles />;
  return <>{children}</>;
}
