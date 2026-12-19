import React, {useMemo, useRef} from 'react';
import {Animated, PanResponder, StyleSheet, useWindowDimensions} from 'react-native';

/**
 * Interactive iOS-style left-edge swipe back gesture.
 * Swiping right from the left ~32pt edge slides the current screen out and navigates back.
 */
export function SwipeBack({
  enabled,
  onBack,
  children,
}: {
  enabled: boolean;
  onBack: () => void;
  children: React.ReactNode;
}) {
  const {width} = useWindowDimensions();
  const tx = useRef(new Animated.Value(0)).current;
  const enabledRef = useRef(enabled);
  const onBackRef = useRef(onBack);
  enabledRef.current = enabled;
  onBackRef.current = onBack;

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (evt, g) =>
          enabledRef.current &&
          evt.nativeEvent.pageX - g.dx <= 36 &&
          g.dx > 10 &&
          Math.abs(g.dx) > Math.abs(g.dy) * 1.35,
        onPanResponderMove: (_, g) => {
          if (g.dx > 0) tx.setValue(g.dx);
        },
        onPanResponderRelease: (_, g) => {
          if (g.dx > Math.min(95, width * 0.28) || g.vx > 0.45) {
            Animated.timing(tx, {
              toValue: width,
              duration: 180,
              useNativeDriver: true,
            }).start(() => {
              tx.setValue(0);
              onBackRef.current();
            });
          } else {
            Animated.spring(tx, {
              toValue: 0,
              bounciness: 6,
              useNativeDriver: true,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.spring(tx, {toValue: 0, useNativeDriver: true}).start();
        },
      }),
    [tx, width],
  );

  return (
    <Animated.View style={[styles.wrap, {transform: [{translateX: tx}]}]} {...pan.panHandlers}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {flex: 1},
});
