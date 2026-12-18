/**
 * Web preview convenience PIN only. Not a cloud login or an encryption key.
 * Browser storage remains accessible outside this interface. Real account
 * authentication must use a server-verified session and secure device storage.
 */
export const DEVICE_PIN_STORAGE_KEY = '@fitflow/device-pin/v1';
export const PIN_MAX_ATTEMPTS = 5;
export const PIN_COOLDOWN_MS = 60_000;

export type PinRecord = {
  version: 1;
  salt: string;
  digest: string;
  attempts: number;
  blockedUntil: number;
};

export function validPin(pin: string): boolean { return /^\d{4}$/.test(pin); }

const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (value: string) => new Uint8Array((value.match(/.{2}/g) ?? []).map((s) => parseInt(s, 16)));

export function pinCryptoSupported(): boolean {
  return typeof crypto !== 'undefined' && !!crypto.subtle && typeof crypto.getRandomValues === 'function' && typeof TextEncoder !== 'undefined';
}

async function derive(pin: string, salt: string): Promise<string> {
  if (!pinCryptoSupported()) throw new Error('Secure browser cryptography is unavailable here.');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const digest = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(salt), iterations: 210000 }, key, 256);
  return hex(new Uint8Array(digest));
}

export async function createPinRecord(pin: string): Promise<PinRecord> {
  if (!validPin(pin)) throw new Error('Enter exactly four numbers.');
  if (!pinCryptoSupported()) throw new Error('PIN unlock is not supported on this device.');
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  return { version: 1, salt, digest: await derive(pin, salt), attempts: 0, blockedUntil: 0 };
}

export function decodePinRecord(raw: string | null): PinRecord | null {
  if (!raw) return null;
  const record: unknown = JSON.parse(raw);
  if (!record || typeof record !== 'object') throw new Error('Invalid PIN record');
  const p = record as Record<string, unknown>;
  if (p.version !== 1 || typeof p.salt !== 'string' || !/^[0-9a-f]{32}$/.test(p.salt) ||
    typeof p.digest !== 'string' || !/^[0-9a-f]{64}$/.test(p.digest) ||
    typeof p.attempts !== 'number' || !Number.isInteger(p.attempts) || p.attempts < 0 || p.attempts > PIN_MAX_ATTEMPTS ||
    typeof p.blockedUntil !== 'number' || !Number.isFinite(p.blockedUntil) || p.blockedUntil < 0) {
    throw new Error('Invalid PIN record');
  }
  return p as PinRecord;
}

export async function checkPin(pin: string, record: PinRecord, now = Date.now()): Promise<{ ok: boolean; record: PinRecord; message: string }> {
  if (now < record.blockedUntil) return { ok: false, record, message: 'Too many attempts. Try again in about a minute.' };
  if (!validPin(pin)) return { ok: false, record, message: 'Enter your four-digit PIN.' };
  const candidate = await derive(pin, record.salt);
  let different = 0;
  for (let i = 0; i < 64; i++) different |= candidate.charCodeAt(i) ^ record.digest.charCodeAt(i);
  if (different === 0) return { ok: true, record: { ...record, attempts: 0, blockedUntil: 0 }, message: '' };
  const attempts = record.attempts + 1;
  const blocked = attempts >= PIN_MAX_ATTEMPTS;
  return { ok: false, record: { ...record, attempts: blocked ? 0 : attempts, blockedUntil: blocked ? now + PIN_COOLDOWN_MS : 0 },
    message: blocked ? 'Too many attempts. Try again in about a minute.' : 'PIN doesn’t match. Please try again.' };
}
