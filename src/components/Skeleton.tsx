import React, {createContext, useContext, useEffect, useRef, useState} from 'react';
import {Animated, Easing, StyleSheet, useColorScheme, View, type DimensionValue} from 'react-native';
import Svg, {Defs, LinearGradient, Rect, Stop} from 'react-native-svg';
import {useReduceMotion} from '../theme/system';
import {colors} from '../theme/tokens';

/** One animation shared by every block on a screen, so the highlight sweeps across them together. */
const Sweep = createContext<Animated.Value | null>(null);

/** A grey block with a light band sweeping across it. */
export function Bar({width = '100%', height = 14, radius = 8}: {width?: DimensionValue; height?: number; radius?: number}) {
  const progress = useContext(Sweep);
  const dark = useColorScheme() === 'dark';
  const [w, setW] = useState(0);
  const band = Math.max(60, w * 0.6);
  return (
    <View
      onLayout={e => setW(e.nativeEvent.layout.width)}
      style={[styles.bar, {width, height, borderRadius: radius}]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {progress && w > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[styles.band, {width: band, transform: [{translateX: progress.interpolate({inputRange: [0, 1], outputRange: [-band, w]})}]}]}>
          <Svg width="100%" height="100%" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id="sweep" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
                <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={dark ? 0.16 : 0.75} />
                <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill="url(#sweep)" />
          </Svg>
        </Animated.View>
      )}
    </View>
  );
}

export type SkeletonShape = 'rows' | 'dashboard' | 'cards';

const Row = ({i}: {i: number}) => (
  <View style={styles.row}>
    <Bar width={36} height={36} radius={18} />
    <View style={styles.lines}>
      <Bar width={`${64 - (i % 3) * 10}%`} height={14} />
      <Bar width={`${38 + (i % 2) * 14}%`} height={11} />
    </View>
    <Bar width={58} height={22} radius={11} />
  </View>
);

/**
 * A shimmering placeholder shaped like the screen that is loading, so nothing jumps when the data arrives.
 * `rows` for lists, `dashboard` for the metric tiles, chart and queue, `cards` for course grids.
 */
export function Skeleton({shape = 'rows', count}: {shape?: SkeletonShape; count?: number}) {
  const progress = useRef(new Animated.Value(0)).current;
  const still = useReduceMotion();
  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(Animated.timing(progress, {toValue: 1, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true}));
    loop.start();
    return () => loop.stop();
  }, [progress, still]);
  const n = (d: number) => Array.from({length: count ?? d}, (_, i) => i);
  return (
    <Sweep.Provider value={still ? null : progress}>
      <View accessible accessibilityRole="progressbar" accessibilityLabel="Loading" accessibilityState={{busy: true}}>
        {shape === 'rows' && n(6).map(i => <Row key={i} i={i} />)}
        {shape === 'dashboard' && (
          <>
            <View style={styles.grid}>
              {n(4).map(i => (
                <View key={i} style={styles.metric}>
                  <Bar width="55%" height={11} />
                  <Bar width="40%" height={26} radius={9} />
                  <Bar width="50%" height={10} />
                </View>
              ))}
            </View>
            <View style={styles.card}>
              <Bar width="62%" height={14} />
              <View style={styles.chart}>
                {[40, 62, 48, 80, 58, 90, 66, 74, 52, 84].map((h, i) => <Bar key={i} width={18} height={h} radius={5} />)}
              </View>
            </View>
            <View style={styles.sectionHead}>
              <Bar width="38%" height={18} />
              <Bar width={74} height={30} radius={10} />
            </View>
            {n(3).map(i => <Row key={i} i={i} />)}
          </>
        )}
        {shape === 'cards' && n(4).map(i => (
          <View key={i} style={styles.course}>
            <Bar height={120} radius={12} />
            <Bar width="80%" height={16} />
            <Bar width="45%" height={12} />
          </View>
        ))}
      </View>
    </Sweep.Provider>
  );
}

const styles = StyleSheet.create({
  bar: {backgroundColor: colors.line, overflow: 'hidden'},
  band: {position: 'absolute', top: 0, bottom: 0, left: 0},
  row: {minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: colors.line, paddingVertical: 8},
  lines: {flex: 1, gap: 8},
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24},
  metric: {width: '47.8%', minHeight: 92, padding: 12, gap: 10, borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line},
  card: {backgroundColor: colors.white, borderRadius: 12, borderWidth: 1, borderColor: colors.line, padding: 14, marginBottom: 24},
  chart: {height: 112, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', paddingTop: 18},
  sectionHead: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10},
  course: {gap: 10, padding: 12, marginBottom: 14, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white},
});
