import React, { useEffect, useState } from 'react';
import { Image, ImageSourcePropType, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

export type MonsterEvent = { type: 'chomp' | 'no' | 'party'; id: number } | null;
export type MonsterColor = 'green' | 'blue' | 'purple' | 'pink';
type Pose = 'idle' | 'open' | 'chomp' | 'no' | 'party';

const POSES: Pose[] = ['idle', 'open', 'chomp', 'no', 'party'];
const SPRITES: Record<MonsterColor, Record<Pose, ImageSourcePropType>> = {
  green: {
    idle: require('../../assets/images/monster/monster-green-idle.png'),
    open: require('../../assets/images/monster/monster-green-open.png'),
    chomp: require('../../assets/images/monster/monster-green-chomp.png'),
    no: require('../../assets/images/monster/monster-green-no.png'),
    party: require('../../assets/images/monster/monster-green-party.png'),
  },
  blue: {
    idle: require('../../assets/images/monster/monster-blue-idle.png'),
    open: require('../../assets/images/monster/monster-blue-open.png'),
    chomp: require('../../assets/images/monster/monster-blue-chomp.png'),
    no: require('../../assets/images/monster/monster-blue-no.png'),
    party: require('../../assets/images/monster/monster-blue-party.png'),
  },
  purple: {
    idle: require('../../assets/images/monster/monster-purple-idle.png'),
    open: require('../../assets/images/monster/monster-purple-open.png'),
    chomp: require('../../assets/images/monster/monster-purple-chomp.png'),
    no: require('../../assets/images/monster/monster-purple-no.png'),
    party: require('../../assets/images/monster/monster-purple-party.png'),
  },
  pink: {
    idle: require('../../assets/images/monster/monster-pink-idle.png'),
    open: require('../../assets/images/monster/monster-pink-open.png'),
    chomp: require('../../assets/images/monster/monster-pink-chomp.png'),
    no: require('../../assets/images/monster/monster-pink-no.png'),
    party: require('../../assets/images/monster/monster-pink-party.png'),
  },
};
// How long a reaction pose stays before the monster goes back to waiting.
const HOLD: Record<'chomp' | 'no' | 'party', number> = { chomp: 750, no: 900, party: 2000 };

type Props = {
  /** Width and height of the square sprite. The mouth centre is at (50%, 56%). */
  size: number;
  color: MonsterColor;
  /** 0..1: how full this round; the monster grows a little rounder. */
  fullness: number;
  /** Opens the mouth wide when a cookie is held close. */
  hungry: boolean;
  event: MonsterEvent;
  reducedMotion?: boolean;
};

// The painted monster: five poses of one character. All five stay mounted and only the
// current one is visible, so a pose change never flickers while an image loads.
export const Monster: React.FC<Props> = ({ size, color, fullness, hungry, event, reducedMotion }) => {
  const bob = useSharedValue(0);
  const turn = useSharedValue(0);
  const squash = useSharedValue(1);
  const [reaction, setReaction] = useState<'chomp' | 'no' | 'party' | null>(null);

  useEffect(() => {
    if (reducedMotion) return;
    bob.value = withRepeat(withSequence(
      withTiming(-size * 0.03, { duration: 900, easing: Easing.inOut(Easing.ease) }),
      withTiming(0, { duration: 900, easing: Easing.inOut(Easing.ease) }),
    ), -1);
  }, [bob, reducedMotion, size]);

  useEffect(() => {
    if (!event) return;
    setReaction(event.type);
    const t = setTimeout(() => setReaction(r => (r === event.type ? null : r)), HOLD[event.type]);
    if (event.type === 'chomp') {
      squash.value = withSequence(
        withTiming(1.1, { duration: 140 }), withTiming(0.94, { duration: 140 }),
        withTiming(1.06, { duration: 140 }), withSpring(1, { damping: 6 }),
      );
    } else if (event.type === 'no') {
      turn.value = withSequence(
        withTiming(-8, { duration: 110 }), withTiming(8, { duration: 140 }),
        withTiming(-6, { duration: 130 }), withTiming(0, { duration: 110 }),
      );
    } else {
      squash.value = withSequence(
        withTiming(1.16, { duration: 180 }), withTiming(0.92, { duration: 160 }),
        withTiming(1.12, { duration: 160 }), withSpring(1, { damping: 5 }),
      );
      turn.value = withSequence(withTiming(-10, { duration: 180 }), withTiming(10, { duration: 260 }), withTiming(0, { duration: 180 }));
    }
    return () => clearTimeout(t);
  }, [event, squash, turn]);

  const pose: Pose = reaction ?? (hungry ? 'open' : 'idle');
  const grow = 1 + Math.min(1, Math.max(0, fullness)) * 0.1;
  // Grow and squash from the feet so the monster stays standing on the ground.
  const bodyStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: bob.value + size * 0.46 },
      { rotate: `${turn.value}deg` },
      { scaleX: grow * (1.5 - squash.value * 0.5) },
      { scaleY: grow * squash.value },
      { translateY: -size * 0.46 },
    ],
  }));

  const sprites = SPRITES[color];
  return (
    <View style={{ width: size, height: size }} pointerEvents="none">
      <Animated.View style={[StyleSheet.absoluteFill, bodyStyle]}>
        {POSES.map(p => (
          <Image
            key={p}
            source={sprites[p]}
            style={[StyleSheet.absoluteFill, { width: size, height: size, opacity: p === pose ? 1 : 0 }]}
            resizeMode="contain"
            fadeDuration={0}
          />
        ))}
      </Animated.View>
    </View>
  );
};
