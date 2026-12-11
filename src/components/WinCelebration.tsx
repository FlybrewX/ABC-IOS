import React, { useEffect, useMemo } from 'react';
import { Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { isPad } from '../utils/device';
import { ICONS } from '../data/iconImages';

const COLORS = ['#FF6B7F', '#4FA8FF', '#FFC93D', '#3FCB8E', '#A07CFF', '#FF8A4C', '#FF9FC0'];
const PIECES = 34;

type Props = {
  /** Big banner text, e.g. "Level 2!". Nothing renders while null. */
  title: string | null;
  /** Small line under the title. */
  subtitle?: string;
  /** Title colour. */
  color?: string;
};

// The shared "you won!" moment: confetti rains over the whole screen and a banner pops in.
// It never takes touches, so a game underneath keeps working.
export const WinCelebration: React.FC<Props> = ({ title, subtitle, color = '#6A57DB' }) => {
  if (!title) return null;
  return (
    <View pointerEvents="none" style={styles.layer}>
      <Confetti />
      <Animated.View entering={ZoomIn.springify().damping(9)} exiting={FadeOut} style={styles.center}>
        <View style={styles.card}>
          <Image source={ICONS.winStars} style={styles.stars} resizeMode="contain" accessible={false} />
          <Text style={[styles.title, { color }]} numberOfLines={1} adjustsFontSizeToFit>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      </Animated.View>
    </View>
  );
};

export const Confetti: React.FC = () => {
  const { width, height } = useWindowDimensions();
  const pieces = useMemo(() => Array.from({ length: PIECES }, (_, i) => ({
    x: Math.random() * width,
    drift: (Math.random() - 0.5) * 120,
    size: 8 + Math.random() * (isPad ? 12 : 8),
    round: i % 3 === 0,
    color: COLORS[i % COLORS.length],
    delay: Math.random() * 500,
    duration: 1700 + Math.random() * 1100,
    spin: 180 + Math.random() * 540,
  })), [width]);
  return (
    <>
      {pieces.map((piece, i) => <Piece key={i} {...piece} fall={height + 40} />)}
    </>
  );
};

const Piece: React.FC<{
  x: number; drift: number; size: number; round: boolean; color: string;
  delay: number; duration: number; spin: number; fall: number;
}> = ({ x, drift, size, round, color, delay, duration, spin, fall }) => {
  const t = useSharedValue(0);
  const sway = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(delay, withTiming(1, { duration, easing: Easing.in(Easing.quad) }));
    sway.value = withRepeat(withSequence(withTiming(1, { duration: 300 }), withTiming(-1, { duration: 300 })), -1, true);
  }, [delay, duration, sway, t]);
  const style = useAnimatedStyle(() => ({
    opacity: t.value === 0 ? 0 : 1 - Math.max(0, t.value - 0.85) / 0.15,
    transform: [
      { translateX: x + drift * t.value + sway.value * 10 },
      { translateY: -30 + fall * t.value },
      { rotate: `${spin * t.value}deg` },
    ],
  }));
  return (
    <Animated.View
      style={[styles.piece, { width: size, height: round ? size : size * 0.55, borderRadius: round ? size / 2 : 2, backgroundColor: color }, style]}
    />
  );
};

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFill, zIndex: 80 },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  card: {
    alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 32, borderWidth: 5, borderColor: '#FFE08A',
    paddingHorizontal: isPad ? 44 : 28, paddingVertical: isPad ? 16 : 10, maxWidth: '80%',
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.18, shadowRadius: 14, elevation: 14,
  },
  // The art is a wide strip in the middle of a square: crop the empty top and bottom.
  stars: { width: isPad ? 150 : 110, height: isPad ? 150 : 110, marginVertical: isPad ? -48 : -35 },
  title: { fontSize: isPad ? 60 : 40, fontWeight: '900' },
  subtitle: { fontSize: isPad ? 22 : 16, fontWeight: '800', color: '#7A6A8C', marginTop: 2 },
  piece: { position: 'absolute', top: 0, left: 0 },
});
