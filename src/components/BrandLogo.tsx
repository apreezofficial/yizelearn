import React from 'react';
import {Image, StyleSheet, View, type ImageStyle, type StyleProp, type ViewStyle, useColorScheme} from 'react-native';
import Svg, {Circle, Path, Rect} from 'react-native-svg';

export function isChristmasCapSeason(d = new Date()) {
  return d.getMonth() === 11 && d.getDate() <= 26;
}

export function ChristmasCap({size = 34, style}: {size?: number; style?: StyleProp<ViewStyle>}) {
  if (!isChristmasCapSeason()) return null;
  return (
    <View pointerEvents="none" style={[styles.capWrap, {transform: [{rotate: '-18deg'}]}, style]}>
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Path
          d="M14 40 C16 18, 32 8, 52 16 C44 18, 40 24, 42 40 Z"
          fill="#D92D20"
          stroke="#B42318"
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
        <Path d="M36 13 C44 13, 50 15, 53 20" fill="none" stroke="#B42318" strokeWidth={2} strokeLinecap="round" />
        <Rect x={9} y={36} width={38} height={11} rx={5.5} fill="#FFFFFF" stroke="#D1D5DB" strokeWidth={1.6} />
        <Circle cx={53} cy={21} r={6} fill="#FFFFFF" stroke="#D1D5DB" strokeWidth={1.6} />
      </Svg>
    </View>
  );
}

/** The logo without its dark pill on light screens; the original, light lettering on dark, in dark mode. */
export function BrandMark({style}: {style?: StyleProp<ImageStyle>}) {
  const dark = useColorScheme() === 'dark';
  return (
    <View style={[styles.wrap, style as StyleProp<ViewStyle>]}>
      <Image
        source={dark ? require('../assets/brand/logo.png') : require('../assets/brand/logo-light.png')}
        style={styles.img}
        resizeMode="contain"
        accessibilityLabel="yizelearn"
      />
      <ChristmasCap size={34} style={styles.cap} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {position: 'relative', overflow: 'visible'},
  img: {width: '100%', height: '100%'},
  capWrap: {position: 'absolute'},
  cap: {top: -11, left: -4},
});
