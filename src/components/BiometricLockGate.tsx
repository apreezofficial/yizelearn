import React, {useCallback, useEffect, useRef, useState} from 'react';
import {AppState, Pressable, StyleSheet, Text, View} from 'react-native';
import {BrandMark} from './BrandLogo';
import {promptBiometric, useBiometricLockEnabled} from '../security/biometrics';
import {colors, fonts, radius, spacing, type} from '../theme/tokens';

const font = {fontFamily: fonts.family};

/**
 * Covers signed-in screens when Face ID / Biometric Lock is enabled, requiring unlock on launch and when returning from background.
 */
export function BiometricLockGate({
  signedIn,
  onLogout,
  children,
}: {
  signedIn: boolean;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  const enabled = useBiometricLockEnabled();
  const [locked, setLocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const appState = useRef(AppState.currentState);
  const promptingRef = useRef(false);
  const wasSignedIn = useRef(false);

  const unlock = useCallback(async () => {
    if (promptingRef.current) return;
    promptingRef.current = true;
    setBusy(true);
    try {
      const ok = await promptBiometric('Unlock Yizelearn');
      if (ok) setLocked(false);
    } finally {
      promptingRef.current = false;
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!signedIn || !enabled) {
      setLocked(false);
      wasSignedIn.current = signedIn;
      return;
    }
    if (!wasSignedIn.current) {
      wasSignedIn.current = true;
      setLocked(true);
      void unlock();
    }
  }, [signedIn, enabled, unlock]);

  useEffect(() => {
    if (!signedIn || !enabled) return;
    const sub = AppState.addEventListener('change', next => {
      if (appState.current === 'background' && next === 'active' && !promptingRef.current) {
        setLocked(true);
        void unlock();
      }
      appState.current = next;
    });
    return () => sub.remove();
  }, [signedIn, enabled, unlock]);

  return (
    <View style={styles.root}>
      {children}
      {locked && signedIn && enabled && (
        <View style={styles.overlay}>
          <View style={styles.card}>
            <BrandMark style={styles.logo} />
            <Text style={[font, styles.title]}>App locked</Text>
            <Text style={[font, styles.subtitle]}>Confirm with Face ID or device passcode to continue.</Text>
            <Pressable
              onPress={() => void unlock()}
              disabled={busy}
              style={({pressed}) => [styles.unlockBtn, pressed && styles.pressed]}
              accessibilityRole="button">
              <Text style={[font, styles.unlockText]}>{busy ? 'Checking…' : 'Unlock'}</Text>
            </Pressable>
            <Pressable onPress={onLogout} style={styles.logoutBtn} accessibilityRole="button">
              <Text style={[font, styles.logoutText]}>Log out instead</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  overlay: {position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center', padding: spacing.screen, zIndex: 999},
  card: {width: '100%', maxWidth: 340, backgroundColor: colors.white, borderRadius: radius.card + 4, borderWidth: 1, borderColor: colors.sandLine, padding: 24, alignItems: 'center', gap: 10},
  logo: {width: 150, height: 48, marginBottom: 4},
  title: {fontSize: type.heading, color: colors.ink, fontFamily: fonts.display},
  subtitle: {fontSize: type.small, color: colors.muted, textAlign: 'center', lineHeight: 20, marginBottom: 8},
  unlockBtn: {width: '100%', height: spacing.button, borderRadius: radius.button, backgroundColor: colors.blue700, alignItems: 'center', justifyContent: 'center'},
  unlockText: {fontSize: type.label, color: colors.onAccent, fontFamily: fonts.bold},
  logoutBtn: {paddingVertical: 10},
  logoutText: {fontSize: type.small, color: colors.danger, fontFamily: fonts.bold},
  pressed: {opacity: 0.8},
});
