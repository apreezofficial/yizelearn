import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  StatusBar,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import {ChristmasCap} from './BrandLogo';

const CURTAIN_BLUE = '#2F6DB5';
const LOGO_WIDTH = 290;
const LOGO_HEIGHT = 96;

type SplashStreak = {
  deg: number;
  dx: number;
  dy: number;
  w: number;
  h: number;
  color: string;
  delay: number;
};

type SplashDrop = {
  dx: number;
  dy: number;
  r: number;
  deg: number;
  color: string;
  delay: number;
};

// Primary splashes divert upward toward the top and leftward across the screen, matching the brand palette.
const STREAKS: SplashStreak[] = [
  {deg: -96, dx: -18, dy: -165, w: 68, h: 24, color: '#F0B74A', delay: 140},
  {deg: -80, dx: 24, dy: -138, w: 52, h: 14, color: '#FFFFFF', delay: 170},
  {deg: -130, dx: -110, dy: -135, w: 74, h: 26, color: '#F0B74A', delay: 135},
  {deg: -140, dx: -118, dy: -96, w: 58, h: 18, color: '#74A7E3', delay: 165},
  {deg: 176, dx: -142, dy: -10, w: 66, h: 24, color: '#74A7E3', delay: 145},
  {deg: 190, dx: -128, dy: 30, w: 52, h: 16, color: '#17335A', delay: 175},
  {deg: -22, dx: 96, dy: -46, w: 44, h: 14, color: '#74A7E3', delay: 185},
  {deg: 36, dx: 78, dy: 62, w: 40, h: 13, color: '#F0B74A', delay: 200},
  {deg: 135, dx: -86, dy: 82, w: 46, h: 15, color: '#4F8BCD', delay: 185},
];

const DROPS: SplashDrop[] = [
  {dx: -26, dy: -215, r: 14, deg: -98, color: '#F0B74A', delay: 185},
  {dx: 18, dy: -195, r: 10, deg: -82, color: '#FFFFFF', delay: 205},
  {dx: -138, dy: -175, r: 16, deg: -130, color: '#74A7E3', delay: 175},
  {dx: -150, dy: -118, r: 11, deg: -146, color: '#F0B74A', delay: 210},
  {dx: -172, dy: -6, r: 15, deg: 178, color: '#17335A', delay: 185},
  {dx: -152, dy: 44, r: 10, deg: 164, color: '#FFFFFF', delay: 220},
  {dx: 122, dy: -56, r: 10, deg: -24, color: '#F0B74A', delay: 225},
  {dx: 96, dy: 84, r: 9, deg: 40, color: '#74A7E3', delay: 235},
];

/** Bounces the transparent Yizelearn logo onto screen with top-and-left directional brand color splashes before lifting away. */
export function LaunchIntro({children}: {children: React.ReactNode}) {
  const {height, width} = useWindowDimensions();
  const [visible, setVisible] = useState(true);
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoY = useRef(new Animated.Value(28)).current;
  const scaleX = useRef(new Animated.Value(0.55)).current;
  const scaleY = useRef(new Animated.Value(0.55)).current;
  const glow = useRef(new Animated.Value(0)).current;
  const ring = useRef(new Animated.Value(0)).current;
  const exit = useRef(new Animated.Value(0)).current;
  const curve = useRef(new Animated.Value(0)).current;
  const entrance = useRef(new Animated.Value(0)).current;

  const streakVals = useMemo(() => STREAKS.map(() => new Animated.Value(0)), []);
  const dropVals = useMemo(() => DROPS.map(() => new Animated.Value(0)), []);

  useEffect(() => {
    let mounted = true;
    let completed = false;
    let animation: Animated.CompositeAnimation | undefined;
    const finish = () => {
      if (!mounted || completed) {return;}
      completed = true;
      animation?.stop();
      entrance.setValue(1);
      setVisible(false);
    };
    const failsafe = setTimeout(finish, 4800);
    const preference = AccessibilityInfo.addEventListener('reduceMotionChanged', reduced => {
      if (reduced) {finish();}
    });
    const start = (reduced: boolean) => {
      if (!mounted || completed) {return;}
      if (reduced) {
        finish();
        return;
      }
      const splashAnims = [
        ...streakVals.map((v, idx) =>
          Animated.sequence([
            Animated.delay(STREAKS[idx].delay),
            Animated.timing(v, {toValue: 1, duration: 860, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: true}),
          ]),
        ),
        ...dropVals.map((v, idx) =>
          Animated.sequence([
            Animated.delay(DROPS[idx].delay),
            Animated.timing(v, {toValue: 1, duration: 780, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: true}),
          ]),
        ),
      ];

      animation = Animated.sequence([
        Animated.parallel([
          Animated.timing(logoOpacity, {toValue: 1, duration: 150, useNativeDriver: true}),
          Animated.timing(glow, {toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true}),
          // Impact squash-and-stretch bounce
          Animated.sequence([
            Animated.parallel([
              Animated.timing(logoY, {toValue: -10, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: true}),
              Animated.timing(scaleX, {toValue: 1.16, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: true}),
              Animated.timing(scaleY, {toValue: 0.84, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: true}),
            ]),
            Animated.parallel([
              Animated.timing(logoY, {toValue: 5, duration: 150, easing: Easing.inOut(Easing.cubic), useNativeDriver: true}),
              Animated.timing(scaleX, {toValue: 0.93, duration: 150, easing: Easing.inOut(Easing.cubic), useNativeDriver: true}),
              Animated.timing(scaleY, {toValue: 1.1, duration: 150, easing: Easing.inOut(Easing.cubic), useNativeDriver: true}),
            ]),
            Animated.parallel([
              Animated.timing(logoY, {toValue: 0, duration: 160, easing: Easing.out(Easing.cubic), useNativeDriver: true}),
              Animated.timing(scaleX, {toValue: 1, duration: 160, easing: Easing.out(Easing.cubic), useNativeDriver: true}),
              Animated.timing(scaleY, {toValue: 1, duration: 160, easing: Easing.out(Easing.cubic), useNativeDriver: true}),
            ]),
          ]),
          Animated.sequence([
            Animated.delay(150),
            Animated.timing(ring, {toValue: 1, duration: 720, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: true}),
          ]),
          ...splashAnims,
        ]),
        Animated.delay(120),
        Animated.parallel([
          Animated.timing(exit, {toValue: 1, duration: 680, easing: Easing.bezier(0.65, 0, 0.2, 1), useNativeDriver: true}),
          Animated.timing(curve, {toValue: 1, duration: 680, easing: Easing.bezier(0.65, 0, 0.2, 1), useNativeDriver: true}),
          Animated.timing(entrance, {toValue: 1, duration: 680, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: true}),
        ]),
      ]);
      animation.start(({finished}) => {if (finished) {finish();}});
    };
    AccessibilityInfo.isReduceMotionEnabled().then(start, () => start(false));
    return () => {
      mounted = false;
      clearTimeout(failsafe);
      preference.remove();
      animation?.stop();
    };
  }, [logoOpacity, logoY, scaleX, scaleY, glow, ring, exit, curve, entrance, streakVals, dropVals]);

  return (
    <View style={styles.root}>
      <Animated.View
        style={[styles.content, visible && {
          opacity: entrance.interpolate({inputRange: [0, 1], outputRange: [0.6, 1]}),
          transform: [
            {translateY: entrance.interpolate({inputRange: [0, 1], outputRange: [32, 0]})},
            {scale: entrance.interpolate({inputRange: [0, 1], outputRange: [0.97, 1]})},
          ],
        }]}
        pointerEvents={visible ? 'none' : 'auto'}
        accessibilityElementsHidden={visible}
        importantForAccessibility={visible ? 'no-hide-descendants' : 'auto'}>
        {children}
      </Animated.View>
      {visible && (
        <Animated.View
          accessibilityLabel="yizelearn is opening"
          accessibilityRole="text"
          style={[styles.curtain, {
            transform: [{translateY: exit.interpolate({inputRange: [0, 1], outputRange: [0, -height * 1.12]})}],
            borderBottomLeftRadius: curve.interpolate({inputRange: [0, 0.45, 1], outputRange: [0, width * 0.5, width * 0.35]}),
            borderBottomRightRadius: curve.interpolate({inputRange: [0, 0.45, 1], outputRange: [0, width * 0.14, width * 0.35]}),
          }]}>
          <StatusBar barStyle="light-content" />

          {/* Ambient glow */}
          <Animated.View
            style={[styles.glow, {
              opacity: glow.interpolate({inputRange: [0, 1], outputRange: [0, 0.32]}),
              transform: [{scale: glow.interpolate({inputRange: [0, 1], outputRange: [0.6, 1.15]})}],
            }]}
          />

          {/* Gold impact shockwave */}
          <Animated.View
            style={[styles.ring, {
              opacity: ring.interpolate({inputRange: [0, 0.15, 1], outputRange: [0, 0.72, 0]}),
              transform: [{scale: ring.interpolate({inputRange: [0, 1], outputRange: [0.4, 2.7]})}],
            }]}
          />

          {/* Directional color splash streams (biased Top & Left) */}
          {STREAKS.map((st, idx) => {
            const v = streakVals[idx];
            return (
              <Animated.View
                key={`s-${idx}`}
                style={[styles.splashBase, {
                  width: st.w,
                  height: st.h,
                  borderRadius: st.h / 2,
                  backgroundColor: st.color,
                  opacity: v.interpolate({inputRange: [0, 0.14, 0.76, 1], outputRange: [0, 1, 0.92, 0]}),
                  transform: [
                    {translateX: v.interpolate({inputRange: [0, 1], outputRange: [0, st.dx]})},
                    {translateY: v.interpolate({inputRange: [0, 1], outputRange: [0, st.dy]})},
                    {rotate: `${st.deg}deg`},
                    {scaleX: v.interpolate({inputRange: [0, 0.35, 1], outputRange: [0.35, 1.25, 0.75]})},
                    {scaleY: v.interpolate({inputRange: [0, 0.35, 1], outputRange: [0.5, 1.05, 0.65]})},
                  ],
                }]}
              />
            );
          })}

          {/* Velocity-stretched splash droplets */}
          {DROPS.map((d, idx) => {
            const v = dropVals[idx];
            return (
              <Animated.View
                key={`d-${idx}`}
                style={[styles.splashBase, {
                  width: d.r * 1.4,
                  height: d.r * 0.9,
                  borderRadius: d.r,
                  backgroundColor: d.color,
                  opacity: v.interpolate({inputRange: [0, 0.15, 0.68, 1], outputRange: [0, 1, 0.9, 0]}),
                  transform: [
                    {translateX: v.interpolate({inputRange: [0, 1], outputRange: [0, d.dx]})},
                    {translateY: v.interpolate({inputRange: [0, 1], outputRange: [0, d.dy]})},
                    {rotate: `${d.deg}deg`},
                    {scale: v.interpolate({inputRange: [0, 0.3, 1], outputRange: [0.4, 1.1, 0.5]})},
                  ],
                }]}
              />
            );
          })}

          {/* Bouncing transparent logo */}
          <Animated.View
            accessible={false}
            style={{
              opacity: logoOpacity,
              transform: [{translateY: logoY}, {scaleX}, {scaleY}],
            }}>
            <Image source={require('../assets/brand/logo.png')} style={styles.logoMark} resizeMode="contain" />
            <ChristmasCap size={56} style={styles.splashCap} />
          </Animated.View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: CURTAIN_BLUE},
  content: {flex: 1},
  curtain: {position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: CURTAIN_BLUE, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', zIndex: 100},
  glow: {position: 'absolute', width: 280, height: 280, borderRadius: 140, backgroundColor: '#74A7E3'},
  ring: {position: 'absolute', width: 120, height: 120, borderRadius: 60, borderWidth: 3, borderColor: '#F0B74A'},
  splashBase: {position: 'absolute'},
  logoMark: {width: LOGO_WIDTH, height: LOGO_HEIGHT},
  splashCap: {top: -16, left: -2},
});
