import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { AppText } from './AppText';
import { colors, layout, radius, spacing } from '../design/tokens';
import { usePin } from '../state/PinContext';

export function LocalProfiles({ onClose }: { onClose?: () => void }) {
  const pin = usePin();
  const [mode, setMode] = useState<'select' | 'create' | 'confirm'>('select');
  const [name, setName] = useState('');
  const [digits, setDigits] = useState('');
  const [first, setFirst] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const doAction = async (action: () => Promise<void>) => {
    setBusy(true); setError('');
    try { await action(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); }
    finally { setBusy(false); }
  };
  const select = (id: string) => doAction(async () => { await pin.selectProfile(id); setDigits(''); });
  const unlock = () => doAction(async () => { const error = await pin.unlock(digits); if (error) throw new Error(error); setDigits(''); onClose?.(); });
  const create = () => doAction(async () => {
    if (digits !== first) { setFirst(''); setDigits(''); setMode('create'); throw new Error('PINs do not match. Choose a new PIN.'); }
    await pin.createProfile(name, digits);
    setDigits(''); setFirst(''); setName(''); onClose?.();
  });
  const displayName = pin.locked ? pin.activeName : pin.activeName;
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.safe}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      <AppText variant="brand" color={colors.atlantic}>fitflow</AppText>
      <AppText variant="eyebrow" color={colors.atlantic}>LOCAL PROFILES</AppText>
      <AppText variant="display">{mode === 'select' ? 'Choose your profile' : 'Create a profile'}</AppText>
      {mode === 'select' ? <>
        <AppText color={colors.muted}>Select a profile, then enter its four-digit PIN. Each profile has separate workout history, meals and AI conversations on this device.</AppText>
        {pin.profiles.map((item) => <Pressable key={item.id} accessibilityRole="button" onPress={() => void select(item.id)} style={[styles.profileRow, item.name === displayName && pin.locked && styles.selected]}>
          <AppText variant="bodyStrong" color={colors.atlantic}>{item.name}</AppText>
          <AppText variant="caption" color={colors.muted}>{item.id === 'guest' ? 'Existing device history' : 'Separate local history'}</AppText>
        </Pressable>)}
        {pin.locked && <>
          <AppText variant="bodyStrong">PIN for {pin.activeName}</AppText>
          <TextInput autoFocus accessibilityLabel="PIN for selected profile" secureTextEntry keyboardType="number-pad" maxLength={4} value={digits} onChangeText={(text) => { setDigits(text.replace(/\D/g,'').slice(0,4)); setError(''); }} style={styles.pinInput} placeholder="••••" placeholderTextColor={colors.muted} />
          <Action label="Unlock selected profile" disabled={busy || digits.length !== 4} onPress={() => void unlock()} />
        </>}
        <Pressable accessibilityRole="button" onPress={() => { setMode('create'); setName(''); setDigits(''); setError(''); }} style={styles.textAction}><AppText variant="bodyStrong" color={colors.atlantic}>Create another profile</AppText></Pressable>
        {pin.canUseGuest && <Pressable accessibilityRole="button" onPress={() => { pin.useGuest(); onClose?.(); }} style={styles.textAction}><AppText variant="bodyStrong" color={colors.atlantic}>Continue as guest (separate data)</AppText></Pressable>}
        {!!onClose && !pin.locked && <Pressable accessibilityRole="button" onPress={onClose} style={styles.textAction}><AppText variant="bodyStrong" color={colors.atlantic}>Back to FitFlow</AppText></Pressable>}
      </> : <>
        <AppText color={colors.muted}>A new profile starts with its own empty data. Existing profiles are preserved. A PIN is a convenience device lock, not a cloud account or encryption.</AppText>
        <AppText variant="bodyStrong">Profile name</AppText>
        <TextInput accessibilityLabel="Name for new local profile" maxLength={48} value={name} onChangeText={setName} placeholder="e.g. Alex" placeholderTextColor={colors.muted} style={styles.nameInput} />
        <AppText variant="bodyStrong">{mode === 'create' ? 'Choose a four-digit PIN' : 'Confirm the four-digit PIN'}</AppText>
        <TextInput accessibilityLabel="Four-digit profile PIN" secureTextEntry keyboardType="number-pad" maxLength={4} value={digits} onChangeText={(text) => { setDigits(text.replace(/\D/g,'').slice(0,4)); setError(''); }} style={styles.pinInput} placeholder="••••" placeholderTextColor={colors.muted}/>
        <Action label={mode === 'create' ? 'Continue' : 'Create local profile'} disabled={busy || digits.length !== 4 || !name.trim()} onPress={() => {
          if (mode === 'create') { setFirst(digits); setDigits(''); setMode('confirm'); }
          else void create();
        }}/>
        <Pressable accessibilityRole="button" onPress={() => { setMode('select'); setDigits(''); setFirst(''); setError(''); }} style={styles.textAction}><AppText color={colors.atlantic} variant="bodyStrong">Back to profiles</AppText></Pressable>
      </>}
      {busy && <ActivityIndicator color={colors.atlantic}/>}
      {!!error && <AppText color="#A14B3F">{error}</AppText>}
      {!!pin.warning && <AppText color="#A14B3F">{pin.warning}</AppText>}
      <AppText variant="caption" color={colors.muted}>For real account privacy and syncing across phones, FitFlow still needs verified sign-in and protected cloud storage. Never share a PIN or use an important password here.</AppText>
    </ScrollView>
  </KeyboardAvoidingView>;
}
function Action({ label, onPress, disabled }: {label: string; onPress: ()=>void; disabled?: boolean}) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.button, disabled && styles.disabled]}><AppText variant="bodyStrong" color={colors.white}>{label}</AppText></Pressable>;
}
const styles = StyleSheet.create({
  safe:{ flex:1, backgroundColor:colors.canvas }, content:{ width:'100%', maxWidth:layout.maxContentWidth, alignSelf:'center', paddingHorizontal:spacing.x5, paddingTop:spacing.x7, paddingBottom:spacing.x8, gap:spacing.x4 },
  profileRow:{ borderWidth:1, borderColor:colors.line, backgroundColor:colors.surface, borderRadius:radius.small, padding:spacing.x4, gap:spacing.x1 },
  selected:{ borderColor:colors.atlantic },
  pinInput:{ minHeight:60, backgroundColor:colors.white, borderWidth:1, borderColor:colors.line, borderRadius:radius.small, textAlign:'center', fontSize:25, letterSpacing:9, color:colors.ink },
  nameInput:{ minHeight:52, backgroundColor:colors.white, borderWidth:1, borderColor:colors.line, borderRadius:radius.small, paddingHorizontal:spacing.x4, color:colors.ink },
  button:{ minHeight:54, borderRadius:radius.small, backgroundColor:colors.atlantic, justifyContent:'center', alignItems:'center' },
  disabled:{ opacity:.48 }, textAction:{ minHeight:48, justifyContent:'center', alignItems:'center' },
});
