import React from 'react';
import {Image, StyleSheet, View, type ImageStyle, type StyleProp, type ViewStyle, useColorScheme} from 'react-native';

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
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {position: 'relative', overflow: 'visible'},
  img: {width: '100%', height: '100%'},
});
