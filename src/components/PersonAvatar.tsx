import React, {useState} from 'react';
import {Image, StyleSheet, View, type StyleProp, type ViewStyle} from 'react-native';
import {colors} from '../theme/tokens';
import {avatarFor} from '../data/characters';

/**
 * A round picture of a person. Uses their own photo when there is one (and it loads); otherwise one of our illustrated
 * faces, chosen from their name so it never changes.
 */
export function PersonAvatar({name, uri, size = 40, style}: {name: string; uri?: string | null; size?: number; style?: StyleProp<ViewStyle>}) {
  const [broken, setBroken] = useState(false);
  const photo = uri && !broken ? {uri} : null;
  return <View accessible={false} importantForAccessibility="no-hide-descendants" style={[styles.frame, {width: size, height: size, borderRadius: size / 2}, style]}>
    <Image source={photo ?? avatarFor(name)} onError={() => setBroken(true)} resizeMode="cover" accessibilityIgnoresInvertColors style={styles.image} />
  </View>;
}

const styles = StyleSheet.create({
  frame: {backgroundColor: colors.blue100, overflow: 'hidden'},
  image: {width: '100%', height: '100%'},
});
