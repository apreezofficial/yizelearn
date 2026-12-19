import AsyncStorage from '@react-native-async-storage/async-storage';
import {useEffect, useState} from 'react';
import ReactNativeBiometrics, {BiometryTypes} from 'react-native-biometrics';

const LOCK_KEY = '@yizelearn/biometric_lock';
const rnBiometrics = new ReactNativeBiometrics({allowDeviceCredentials: true});

let cachedEnabled = false;
const listeners = new Set<() => void>();

export async function getBiometricInfo(): Promise<{available: boolean; label: string}> {
  try {
    const res = await rnBiometrics.isSensorAvailable();
    if (!res.available) return {available: false, label: 'Device passcode'};
    if (res.biometryType === BiometryTypes.FaceID) return {available: true, label: 'Face ID'};
    if (res.biometryType === BiometryTypes.TouchID) return {available: true, label: 'Touch ID'};
    return {available: true, label: 'Biometrics'};
  } catch {
    return {available: false, label: 'Biometrics'};
  }
}

export async function promptBiometric(promptMessage: string): Promise<boolean> {
  try {
    const res = await rnBiometrics.simplePrompt({promptMessage});
    return res.success;
  } catch {
    return false;
  }
}

export async function restoreBiometricLock(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(LOCK_KEY);
    cachedEnabled = raw === 'true';
  } catch {
    cachedEnabled = false;
  }
  listeners.forEach(l => l());
  return cachedEnabled;
}

export async function setBiometricLock(enabled: boolean) {
  cachedEnabled = enabled;
  listeners.forEach(l => l());
  try {
    await AsyncStorage.setItem(LOCK_KEY, enabled ? 'true' : 'false');
  } catch {
    /* ignore */
  }
}

export function useBiometricLockEnabled(): boolean {
  const [enabled, setEnabled] = useState(cachedEnabled);
  useEffect(() => {
    const update = () => setEnabled(cachedEnabled);
    listeners.add(update);
    update();
    return () => {
      listeners.delete(update);
    };
  }, []);
  return enabled;
}
