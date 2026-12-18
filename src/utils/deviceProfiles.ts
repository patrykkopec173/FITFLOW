/** Local profile partitioning; a PIN is not server authentication or encryption. */
import type { PinRecord } from './devicePin';

export const DEVICE_PROFILES_KEY = '@fitflow/device-profiles/v1';
export type LocalProfile = { id: string; name: string; pin: PinRecord };
export type LocalProfileIndex = { version: 1; profiles: LocalProfile[]; selectedId: string | null };
export const emptyLocalIndex = (): LocalProfileIndex => ({ version: 1, profiles: [], selectedId: null });

/** Existing guest data must keep its original keys. */
export function scopedStorageKey(base: string, scopeId: string): string {
  if (scopeId === 'guest') return base;
  if (!/^profile-[a-f0-9]{32}$/.test(scopeId)) throw new Error('Unrecognised local profile ID.');
  return `@fitflow/profiles/${scopeId}/${base.replace(/^@fitflow\//, '')}`;
}
export function validLocalName(value: string): boolean { return value.trim().length >= 1 && value.trim().length <= 48; }
export function freshLocalProfileId(): string {
  if (typeof crypto === 'undefined' || !crypto.getRandomValues) throw new Error('Secure profile ID generation unavailable.');
  return 'profile-' + Array.from(crypto.getRandomValues(new Uint8Array(16)), (value) => value.toString(16).padStart(2,'0')).join('');
}
export function decodeLocalProfiles(raw: string | null): LocalProfileIndex {
  if (!raw) return emptyLocalIndex();
  const data = JSON.parse(raw);
  if (data?.version !== 1 || !Array.isArray(data.profiles) || data.profiles.length > 30 ||
    data.profiles.some((p: any) => !(p.id === 'guest' || /^profile-[a-f0-9]{32}$/.test(p.id || '')) || !validLocalName(p.name || '') || !p.pin || p.pin.version !== 1) ||
    (data.selectedId != null && !data.profiles.some((p: LocalProfile) => p.id === data.selectedId))) {
      throw new Error('Profile index is unreadable. It has not been overwritten.');
  }
  return data as LocalProfileIndex;
}
