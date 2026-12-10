import React from 'react';
import {ActivityIndicator, Pressable, StyleSheet, Text, View} from 'react-native';
import {colors, fonts, radius, spacing, type} from '../theme/tokens';
import {haptic} from '../theme/system';
import {RoundButton} from './Catalog';

const font = {fontFamily: fonts.family};

/** Back chevron with a centred title, as on the Cart and Checkout designs. */
export function TitleBar({title, onBack}: {title: string; onBack?: () => void}) {
  return <View style={styles.bar}>{onBack ? <RoundButton icon="back" onPress={onBack} style={styles.plain} label="Back" /> : <View style={styles.spacer} />}<Text style={[font, styles.title]}>{title}</Text><View style={styles.spacer} /></View>;
}

/** Full-width action pinned to the bottom of a screen. */
export function BottomButton({label, onPress, disabled, busy}: {label: string; onPress: () => void; disabled?: boolean; busy?: boolean}) {
  return <View style={styles.bottom}><Pressable onPress={onPress} onPressIn={haptic.tap} disabled={disabled || busy} style={({pressed}) => [styles.button, (disabled || pressed) && styles.dim]} accessibilityRole="button" accessibilityState={{disabled: disabled || busy, busy}}>{busy ? <ActivityIndicator color={colors.onAccent} /> : <Text style={[font, styles.buttonText]}>{label}</Text>}</Pressable></View>;
}

export function PrimaryAction({label, onPress, outline, disabled}: {label: string; onPress?: () => void; outline?: boolean; disabled?: boolean}) {
  return <Pressable onPress={onPress} onPressIn={haptic.tap} disabled={disabled} accessibilityState={{disabled}} style={({pressed}) => [styles.action, outline && styles.outline, (disabled || pressed) && styles.dim]} accessibilityRole="button"><Text style={[font, styles.buttonText, outline && styles.outlineText]}>{label}</Text></Pressable>;
}

const styles = StyleSheet.create({
  bar: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, paddingTop: 6, paddingBottom: 6},
  plain: {backgroundColor: 'transparent'},
  spacer: {width: 44},
  title: {flex: 1, textAlign: 'center', fontSize: type.heading, color: colors.ink, fontFamily: fonts.display},
  bottom: {paddingHorizontal: spacing.screen, paddingVertical: 14, backgroundColor: colors.barBg, borderTopWidth: 1, borderTopColor: colors.line},
  button: {minHeight: spacing.button, paddingVertical: 14, paddingHorizontal: 18, borderRadius: radius.button, backgroundColor: colors.blue700, alignItems: 'center', justifyContent: 'center'},
  dim: {opacity: 0.7},
  buttonText: {fontSize: type.subheading, color: colors.onAccent, fontFamily: fonts.bold},
  action: {minHeight: spacing.button, paddingVertical: 14, paddingHorizontal: 18, borderRadius: radius.button, backgroundColor: colors.blue700, alignItems: 'center', justifyContent: 'center', marginTop: 14},
  outline: {backgroundColor: colors.white, borderWidth: 1, borderColor: colors.sandLine},
  outlineText: {color: colors.ink},
});
