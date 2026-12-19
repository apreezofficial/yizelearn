import AsyncStorage from '@react-native-async-storage/async-storage';
import {useCallback, useEffect, useState} from 'react';
import {Appearance} from 'react-native';

export type ThemeMode = 'system' | 'light' | 'dark';

const STORAGE_KEY = '@yizelearn/theme_mode';
let currentMode: ThemeMode = 'system';
const listeners = new Set<() => void>();

export function applyThemeMode(mode: ThemeMode) {
  currentMode = mode;
  // Appearance.setColorScheme switches DynamicColorIOS and useColorScheme() immediately across the app.
  if (typeof Appearance.setColorScheme === 'function') {
    Appearance.setColorScheme(mode === 'system' ? (null as unknown as 'light') : mode);
  }
  listeners.forEach(l => l());
}

export async function restoreThemeMode() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') {
      applyThemeMode(raw);
    }
  } catch {
    /* keep system default */
  }
}

export async function setThemeModePreference(mode: ThemeMode) {
  applyThemeMode(mode);
  try {
    await AsyncStorage.setItem(STORAGE_KEY, mode);
  } catch {
    /* ignore storage error */
  }
}

export function useThemeMode(): [ThemeMode, (mode: ThemeMode) => void] {
  const [mode, setMode] = useState<ThemeMode>(currentMode);
  useEffect(() => {
    const update = () => setMode(currentMode);
    listeners.add(update);
    update();
    return () => {
      listeners.delete(update);
    };
  }, []);
  const select = useCallback((next: ThemeMode) => {
    void setThemeModePreference(next);
  }, []);
  return [mode, select];
}
