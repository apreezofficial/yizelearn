import type {ColorValue} from 'react-native';
import React, {useEffect, useRef} from 'react';
import {Animated, Easing, StyleSheet, View, type ViewStyle} from 'react-native';
import {colors, radius} from '../theme/tokens';

/** The dark chalkboard panel used for highlights, such as the continue card and "On the board". */
export function ChalkCard({children, style}: {children: React.ReactNode; style?: ViewStyle}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/** Liquid-refill progress bar: glides smoothly to the target percentage with a gentle flowing sheen. */
export function ProgressBar({value, track = colors.sandLine, fill = colors.sky, height = 6}: {value: number; track?: ColorValue; fill?: ColorValue; height?: number}) {
  const clamped = Math.max(0, Math.min(100, value));
  const width = useRef(new Animated.Value(0)).current;
  const wave = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(width, {
      toValue: clamped,
      duration: 950,
      delay: 120,
      easing: Easing.bezier(0.16, 1, 0.3, 1),
      useNativeDriver: false,
    }).start();
  }, [clamped, width]);

  useEffect(() => {
    if (clamped <= 0) return;
    const loop = Animated.loop(
      Animated.timing(wave, {
        toValue: 1,
        duration: 1900,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [clamped, wave]);

  return (
    <View style={[styles.track, {height, backgroundColor: track, borderRadius: height / 2}]} accessibilityRole="progressbar" accessibilityValue={{min: 0, max: 100, now: clamped}}>
      <Animated.View
        style={{
          width: width.interpolate({inputRange: [0, 100], outputRange: ['0%', '100%']}),
          height: '100%',
          backgroundColor: fill,
          borderRadius: height / 2,
          overflow: 'hidden',
        }}>
        {clamped > 0 && (
          <Animated.View
            style={[
              styles.sheen,
              {
                transform: [{translateX: wave.interpolate({inputRange: [0, 1], outputRange: [-70, 260]})}],
              },
            ]}
          />
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {backgroundColor: colors.chalk, borderRadius: radius.card + 6, padding: 18},
  track: {overflow: 'hidden', width: '100%'},
  sheen: {position: 'absolute', top: 0, bottom: 0, width: 64, backgroundColor: 'rgba(255,255,255,0.32)', borderRadius: 999},
});
