import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePin } from './PinContext';
import { scopedStorageKey } from '../utils/deviceProfiles';
import { decodeProfile, defaultProfile, encodeProfile, PROFILE_STORAGE_KEY, type FitFlowProfile } from '../utils/profile';

type ProfileState = {
  profile: FitFlowProfile;
  ready: boolean;
  editable: boolean;
  warning: string;
  saveProfile: (profile: FitFlowProfile) => Promise<void>;
};

const Context = createContext<ProfileState | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const { scopeId } = usePin();
  const [profile, setProfile] = useState<FitFlowProfile>(defaultProfile);
  const [ready, setReady] = useState(false);
  const [editable, setEditable] = useState(false);
  const [warning, setWarning] = useState('');
  const writes = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(scopedStorageKey(PROFILE_STORAGE_KEY, scopeId)).then((raw) => {
      const restored = decodeProfile(raw);
      if (!active) return;
      setProfile(restored);
      setEditable(true);
    }).catch(() => {
      if (active) setWarning('Your previous profile could not be read. It has not been overwritten.');
    }).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!ready || !editable) return;
    const snapshot = encodeProfile(profile);
    writes.current = writes.current.catch(() => {}).then(() => AsyncStorage.setItem(scopedStorageKey(PROFILE_STORAGE_KEY, scopeId), snapshot))
      .then(() => setWarning('')).catch(() => setWarning('Profile changes are not saving on this device.'));
  }, [ready, editable, profile]);

  const saveProfile = async (next: FitFlowProfile) => {
    if (!ready || !editable) throw new Error('Your saved profile is not ready to edit.');
    const encoded = encodeProfile(next);
    writes.current = writes.current.catch(() => {}).then(() => AsyncStorage.setItem(scopedStorageKey(PROFILE_STORAGE_KEY, scopeId), encoded));
    try {
      await writes.current;
      setProfile(next);
      setWarning('');
    } catch {
      setWarning('Profile changes could not be saved to this device.');
      throw new Error('Profile changes could not be saved. Please try again.');
    }
  };

  return <Context.Provider value={{ profile, ready, editable, warning, saveProfile }}>{children}</Context.Provider>;
}

export function useProfile() {
  const value = useContext(Context);
  if (!value) throw new Error('ProfileProvider must be mounted before using the profile.');
  return value;
}
