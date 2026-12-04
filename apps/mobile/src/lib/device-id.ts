import * as SecureStore from 'expo-secure-store';
import { NativeModules, Platform } from 'react-native';

const STORAGE_KEY = 'talk_to_krishna_guest_device_id_v1';

let cachedDeviceId: string | null = null;

function generateUuidV4(): string {
  const randomHex = (len: number) =>
    Array.from({ length: len }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  return `${randomHex(8)}-${randomHex(4)}-4${randomHex(3)}-a${randomHex(3)}-${randomHex(12)}`;
}

/**
 * Returns a persistent, device-scoped identifier used to enforce the
 * one-guest-account / 10-credit-trial policy per physical device.
 */
export async function getGuestDeviceId(): Promise<string> {
  if (cachedDeviceId) return cachedDeviceId;

  if (Platform.OS === 'android') {
    try {
      const nativeId = await NativeModules.DeviceIdModule?.getDeviceId?.();
      if (typeof nativeId === 'string' && nativeId.trim().length >= 8) {
        cachedDeviceId = `android:${nativeId.trim()}`;
        return cachedDeviceId;
      }
    } catch {
      // Fall through to persistent SecureStore UUID if native module is unavailable
    }
  }

  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      let existing = window.localStorage.getItem(STORAGE_KEY);
      if (!existing || existing.trim().length < 8) {
        existing = `web:${generateUuidV4()}`;
        window.localStorage.setItem(STORAGE_KEY, existing);
      }
      cachedDeviceId = existing;
      return cachedDeviceId;
    }
    cachedDeviceId = `web:${generateUuidV4()}`;
    return cachedDeviceId;
  }

  try {
    let stored = await SecureStore.getItemAsync(STORAGE_KEY);
    if (!stored || stored.trim().length < 8) {
      stored = `${Platform.OS}:${generateUuidV4()}`;
      await SecureStore.setItemAsync(STORAGE_KEY, stored);
    }
    cachedDeviceId = stored;
    return cachedDeviceId;
  } catch {
    cachedDeviceId = `${Platform.OS}:${generateUuidV4()}`;
    return cachedDeviceId;
  }
}
