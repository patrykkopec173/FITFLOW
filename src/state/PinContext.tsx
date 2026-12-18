import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { checkPin, createPinRecord, decodePinRecord, DEVICE_PIN_STORAGE_KEY, pinCryptoSupported, type PinRecord } from '../utils/devicePin';
import { DEVICE_PROFILES_KEY, decodeLocalProfiles, emptyLocalIndex, freshLocalProfileId, validLocalName, type LocalProfileIndex } from '../utils/deviceProfiles';

type PinState = {
  ready: boolean;
  available: boolean;
  enabled: boolean;
  locked: boolean;
  warning: string;
  scopeId: string;
  activeName: string;
  profiles: { id: string; name: string }[];
  canUseGuest: boolean;
  create: (pin: string) => Promise<void>;
  createProfile: (name: string, pin: string) => Promise<void>;
  selectProfile: (id: string) => Promise<void>;
  useGuest: () => void;
  unlock: (pin: string) => Promise<string>;
  remove: (pin: string) => Promise<string>;
  lock: () => void;
};
const Context = createContext<PinState | null>(null);

export function PinProvider({ children }: { children: ReactNode }) {
  const available = Platform.OS === 'web' && pinCryptoSupported();
  const [index, setIndex] = useState<LocalProfileIndex>(emptyLocalIndex);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [ready, setReady] = useState(false);
  const [warning, setWarning] = useState('');
  const active = index.profiles.find((item) => item.id === selectedId) || null;

  const save = useCallback(async (next: LocalProfileIndex) => {
    await AsyncStorage.setItem(DEVICE_PROFILES_KEY, JSON.stringify(next));
    setIndex(next); setWarning('');
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      // Preserve the prior single-PIN guest user's data under existing keys.
      // The former PIN becomes a protected "Original profile" on this device.
      const raw = await AsyncStorage.getItem(DEVICE_PROFILES_KEY);
      let restored = decodeLocalProfiles(raw);
      if (!raw) {
        const legacyRaw = await AsyncStorage.getItem(DEVICE_PIN_STORAGE_KEY);
        const legacy = decodePinRecord(legacyRaw);
        if (legacy) {
          restored = { version: 1, profiles: [{ id: 'guest', name: 'Original profile', pin: legacy }], selectedId: 'guest' };
          await AsyncStorage.setItem(DEVICE_PROFILES_KEY, JSON.stringify(restored));
        }
      }
      if (!mounted) return;
      setIndex(restored);
      const chosen = restored.selectedId || restored.profiles[0]?.id || null;
      setSelectedId(chosen);
      setLocked(!!chosen);
    })().catch(() => {
      if (mounted) setWarning('Profile/PIN settings could not be opened. No previous data was overwritten.');
    }).finally(() => { if (mounted) setReady(true); });
    return () => { mounted = false; };
  }, []);

  const create = useCallback(async (pin: string) => {
    if (!ready || !available || warning) throw new Error('PIN setup is not available.');
    if (active) throw new Error('This profile already has a PIN.');
    const record = await createPinRecord(pin);
    const next = { version: 1 as const, profiles: [...index.profiles, { id: 'guest', name: 'Original profile', pin: record }], selectedId: 'guest' };
    await save(next);
    setSelectedId('guest'); setLocked(false);
  }, [ready, available, warning, active, index, save]);

  const createProfile = useCallback(async (name: string, pin: string) => {
    if (!ready || !available || warning) throw new Error('Local profiles cannot be created on this device right now.');
    if (!validLocalName(name)) throw new Error('Enter a profile name (up to 48 characters).');
    const record = await createPinRecord(pin);
    const id = freshLocalProfileId();
    const next = { version: 1 as const, profiles: [...index.profiles, { id, name: name.trim(), pin: record }], selectedId: id };
    await save(next);
    setSelectedId(id); setLocked(false);
  }, [ready, available, warning, index, save]);

  const selectProfile = useCallback(async (id: string) => {
    if (!index.profiles.some((p) => p.id === id)) throw new Error('Profile not found on this device.');
    await save({ ...index, selectedId: id });
    setSelectedId(id); setLocked(true);
  }, [index, save]);

  const unlock = useCallback(async (pin: string): Promise<string> => {
    if (!active) return 'Choose a profile first.';
    if (!available) return 'PIN unlock is not supported on this device.';
    try {
      const result = await checkPin(pin, active.pin);
      await save({ ...index, profiles: index.profiles.map((item) => item.id === active.id ? { ...item, pin: result.record } : item) });
      if (result.ok) setLocked(false);
      return result.message;
    } catch { return 'Unable to verify this PIN. Please try again.'; }
  }, [active, available, index, save]);

  const remove = useCallback(async (pin: string): Promise<string> => {
    if (!active) return 'No PIN is configured.';
    // Removing the PIN for a second profile must not make its records freely accessible.
    if (active.id !== 'guest') return 'A separate local profile needs a PIN. Switch to Guest rather than removing its lock.';
    if (!available) return 'PIN removal unavailable.';
    const result = await checkPin(pin, active.pin);
    if (!result.ok) {
      await save({ ...index, profiles: index.profiles.map((p) => p.id === active.id ? { ...p, pin: result.record } : p) });
      return result.message;
    }
    await save({ ...index, profiles: index.profiles.filter((p) => p.id !== 'guest'), selectedId: index.profiles.find((p) => p.id !== 'guest')?.id || null });
    setSelectedId(null); setLocked(false);
    await AsyncStorage.removeItem(DEVICE_PIN_STORAGE_KEY);
    return '';
  }, [active, available, index, save]);

  const value = useMemo<PinState>(() => ({
    ready, available, enabled: !!active, locked, warning,
    scopeId: active && !locked ? active.id : 'guest',
    activeName: active?.name || 'Guest',
    profiles: index.profiles.map(({ id, name }) => ({ id, name })),
    canUseGuest: !index.profiles.some((item) => item.id === 'guest'),
    create, createProfile, selectProfile,
    useGuest: () => { if (!index.profiles.some((p) => p.id === 'guest')) { setSelectedId(null); setLocked(false); } },
    unlock, remove,
    lock: () => { if (active) setLocked(true); },
  }), [ready, available, active, locked, warning, index, create, createProfile, selectProfile, unlock, remove]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function usePin() {
  const value = useContext(Context);
  if (!value) throw new Error('PinProvider is required.');
  return value;
}
