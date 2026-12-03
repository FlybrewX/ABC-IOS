import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, ViewStyle, StyleProp } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { isPad } from '../utils/device';
import { ICONS } from '../data/iconImages';

type Point = { x: number; y: number };

/**
 * A pointing hand that shows a non-reader what to do: it taps `from`, or, when `to` is
 * given, presses at `from` and slides to `to` (a drag). Coordinates are in the parent's space.
 */
export const GuideHand: React.FC<{ from: Point | null | undefined; to?: Point | null; visible: boolean; size?: number }> = ({
  from, to, visible, size = isPad ? 64 : 46,
}) => {
  const t = useSharedValue(0);
  const press = useSharedValue(1);
  const fade = useSharedValue(0);
  const isDrag = !!to;

  useEffect(() => {
    cancelAnimation(t);
    cancelAnimation(press);
    cancelAnimation(fade);
    if (!visible || !from) {
      fade.value = withTiming(0, { duration: 150 });
      return;
    }
    t.value = 0;
    fade.value = withTiming(1, { duration: 250 });
    if (isDrag) {
      // press, slide, lift, pause, repeat
      t.value = withRepeat(withSequence(
        withDelay(350, withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.cubic) })),
        withDelay(450, withTiming(0, { duration: 0 })),
      ), -1);
      press.value = withRepeat(withSequence(
        withTiming(0.82, { duration: 250 }), withDelay(1200, withTiming(1, { duration: 200 })), withDelay(250, withTiming(1, { duration: 0 })),
      ), -1);
    } else {
      press.value = withRepeat(withSequence(withTiming(0.78, { duration: 260 }), withTiming(1, { duration: 260 }), withDelay(500, withTiming(1, { duration: 0 }))), -1);
    }
  }, [fade, from?.x, from?.y, isDrag, press, t, to?.x, to?.y, visible]);

  // The hand art is slim, so draw it a bit larger than the old emoji to read as well.
  const art = size * 1.35;
  const style = useAnimatedStyle(() => {
    const x = from ? from.x + ((to ? to.x : from.x) - from.x) * t.value : 0;
    const y = from ? from.y + ((to ? to.y : from.y) - from.y) * t.value : 0;
    return {
      opacity: fade.value,
      // The fingertip (top centre of the art) sits on the point.
      transform: [{ translateX: x - art * 0.5 }, { translateY: y - art * 0.02 }, { scale: press.value }],
    };
  });

  if (!from) return null;
  return (
    <Animated.View pointerEvents="none" style={[styles.hand, { width: art, height: art }, style]}>
      <Image source={ICONS.guideHand} style={{ width: art, height: art }} resizeMode="contain" accessible={false} />
    </Animated.View>
  );
};

/** The "?" button: replays a game's spoken instructions and its hand guide. */
export const HelpButton: React.FC<{ onPress: () => void; compact?: boolean; style?: StyleProp<ViewStyle> }> = ({ onPress, compact, style }) => {
  const size = isPad && !compact ? 54 : 44;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="How to play"
      testID="game-help"
      hitSlop={6}
      style={({ pressed }) => [styles.help, { width: size, height: size, borderRadius: size * 0.32 }, pressed && styles.pressed, style]}
    >
      <Text style={[styles.helpText, { fontSize: size * 0.5 }]}>?</Text>
    </Pressable>
  );
};

/**
 * When to show the hand: at the start, again whenever the child sits idle for `idleMs`,
 * and on demand from the "?" button. Call `poke()` on any real interaction, or pass an
 * `activity` value that changes whenever the child does something (e.g. the score).
 */
export const useGuide = (activity?: unknown, idleMs = 9000) => {
  const [show, setShow] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clear = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; };
  const poke = useCallback(() => {
    clear();
    setShow(false);
    timer.current = setTimeout(() => setShow(true), idleMs);
  }, [idleMs]);
  const replay = useCallback(() => {
    clear();
    setShow(true);
  }, []);
  const firstActivity = useRef(true);
  useEffect(() => {
    if (firstActivity.current) {
      firstActivity.current = false;
      return;
    }
    poke();
  }, [activity, poke]);
  useEffect(() => clear, []);
  return { show, poke, replay };
};

const styles = StyleSheet.create({
  hand: { position: 'absolute', left: 0, top: 0, zIndex: 95, alignItems: 'center' },
  help: {
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF',
    borderWidth: 2, borderColor: '#E4E9F2',
    shadowColor: '#2F4A6B', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.15, shadowRadius: 5, elevation: 4,
  },
  pressed: { transform: [{ scale: 0.94 }] },
  helpText: { fontWeight: '900', color: '#5B6B86' },
});
