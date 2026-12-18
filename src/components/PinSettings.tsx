import { useState } from 'react';
import { Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { AppText } from './AppText';
import { colors, radius, spacing } from '../design/tokens';
import { usePin } from '../state/PinContext';

export function PinSettings({ visible, onClose, mode }: { visible: boolean; onClose: () => void; mode: 'create' | 'remove' }) {
  const pinState = usePin();
  const [first, setFirst] = useState('');
  const [entry, setEntry] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const close = () => { setFirst(''); setEntry(''); setConfirming(false); setError(''); onClose(); };
  const submit = async () => {
    if (entry.length !== 4 || busy) return;
    if (mode === 'create' && !confirming) { setFirst(entry); setEntry(''); setConfirming(true); return; }
    if (mode === 'create' && entry !== first) { setError('Those PINs do not match. Try again.'); setEntry(''); setConfirming(false); return; }
    setBusy(true);
    try {
      if (mode === 'create') await pinState.create(entry);
      else {
        const message = await pinState.remove(entry);
        if (message) { setError(message); setEntry(''); return; }
      }
      close();
    } catch (e) { setError(e instanceof Error ? e.message : 'PIN settings could not be saved.'); }
    finally { setBusy(false); }
  };
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
    <View style={styles.overlay}>
      <View style={styles.panel}>
        <AppText variant="section">{mode === 'create' ? (confirming ? 'Confirm your PIN' : 'Set up device PIN') : 'Remove device PIN'}</AppText>
        <AppText color={colors.muted}>{mode === 'create' ? (confirming ? 'Enter the same four digits again.' : 'Choose four numbers to unlock FitFlow on this device.') : 'Enter your current PIN to turn off the device lock.'}</AppText>
        <TextInput autoFocus accessibilityLabel={mode === 'create' ? 'New four-digit device PIN' : 'Current four-digit device PIN'}
          keyboardType="number-pad" secureTextEntry value={entry} maxLength={4}
          onChangeText={(value) => { setEntry(value.replace(/\D/g, '').slice(0,4)); setError(''); }}
          placeholder="••••" placeholderTextColor={colors.muted} style={styles.input} />
        {!!error && <AppText color="#A14B3F">{error}</AppText>}
        <AppText variant="caption" color={colors.muted}>A PIN here is a convenience lock, not a verified account. Email linking and recovery require a cloud authentication service, which is not connected yet.</AppText>
        <Pressable disabled={entry.length !== 4 || busy} onPress={() => void submit()} accessibilityRole="button" style={[styles.button, (entry.length !== 4 || busy) && styles.disabled]}>
          <AppText variant="bodyStrong" color={colors.white}>{busy ? 'Saving…' : mode === 'remove' ? 'Remove PIN' : confirming ? 'Save PIN' : 'Continue'}</AppText>
        </Pressable>
        <Pressable onPress={close} accessibilityRole="button" style={styles.cancel}><AppText variant="bodyStrong" color={colors.atlantic}>Cancel</AppText></Pressable>
      </View>
    </View>
  </Modal>;
}
const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: colors.overlay },
  panel: { padding: spacing.x6, gap: spacing.x4, width: '100%', maxWidth: 480, backgroundColor: colors.canvas, borderTopLeftRadius: radius.large, borderTopRightRadius: radius.large },
  input: { borderRadius: radius.small, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, textAlign: 'center',
    fontSize: 24, letterSpacing: 12, color: colors.ink, height: 60 },
  button: { backgroundColor: colors.atlantic, borderRadius: radius.medium, minHeight: 52, justifyContent: 'center', alignItems: 'center' },
  disabled: { opacity: 0.5 }, cancel: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
