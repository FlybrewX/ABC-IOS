import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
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

type Props = {
  size: number;
  /** [body, darker edge, belly] */
  colors: [string, string, string];
  /** 0..1: how full this round; the monster grows a little rounder. */
  fullness: number;
  /** Opens the mouth wide when a cookie is held close. */
  hungry: boolean;
  event: MonsterEvent;
  reducedMotion?: boolean;
};

// A round, friendly monster built from views so every part can animate:
// it bobs while waiting, opens wide when a cookie comes close, chomps, and shakes its head.
export const Monster: React.FC<Props> = ({ size, colors, fullness, hungry, event, reducedMotion }) => {
  const bob = useSharedValue(0);
  const mouth = useSharedValue(0.45);
  const turn = useSharedValue(0);
  const squash = useSharedValue(1);
  const blink = useSharedValue(1);

  useEffect(() => {
    if (reducedMotion) return;
    bob.value = withRepeat(withSequence(
      withTiming(-size * 0.03, { duration: 900, easing: Easing.inOut(Easing.ease) }),
      withTiming(0, { duration: 900, easing: Easing.inOut(Easing.ease) }),
    ), -1);
    blink.value = withRepeat(withSequence(
      withTiming(1, { duration: 2600 }), withTiming(0.1, { duration: 90 }), withTiming(1, { duration: 110 }),
    ), -1);
  }, [blink, bob, reducedMotion, size]);

  useEffect(() => {
    mouth.value = withSpring(hungry ? 1 : 0.45, { damping: 12 });
  }, [hungry, mouth]);

  useEffect(() => {
    if (!event) return;
    if (event.type === 'chomp') {
      mouth.value = withSequence(
        withTiming(0.05, { duration: 120 }), withTiming(0.6, { duration: 120 }),
        withTiming(0.05, { duration: 120 }), withTiming(0.6, { duration: 120 }),
        withTiming(0.45, { duration: 160 }),
      );
      squash.value = withSequence(withTiming(1.12, { duration: 160 }), withSpring(1, { damping: 6 }));
    } else if (event.type === 'no') {
      turn.value = withSequence(
        withTiming(-10, { duration: 110 }), withTiming(10, { duration: 140 }),
        withTiming(-8, { duration: 130 }), withTiming(0, { duration: 110 }),
      );
      mouth.value = withSequence(withTiming(0.12, { duration: 120 }), withTiming(0.45, { duration: 500 }));
    } else {
      squash.value = withSequence(
        withTiming(1.2, { duration: 180 }), withTiming(0.9, { duration: 160 }),
        withTiming(1.15, { duration: 160 }), withSpring(1, { damping: 5 }),
      );
      turn.value = withSequence(withTiming(-14, { duration: 180 }), withTiming(14, { duration: 260 }), withTiming(0, { duration: 180 }));
    }
  }, [event, mouth, squash, turn]);

  const grow = 1 + Math.min(1, Math.max(0, fullness)) * 0.12;
  const bodyStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: bob.value },
      { rotate: `${turn.value}deg` },
      { scaleX: grow * (2 - squash.value) * 0.5 + grow * 0.5 },
      { scaleY: grow * squash.value },
    ],
  }));
  const mouthStyle = useAnimatedStyle(() => ({ height: size * 0.06 + size * 0.24 * mouth.value }));
  const eyeStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: blink.value }] }));

  const [body, edge, belly] = colors;
  const eye = size * 0.22;
  return (
    <View style={{ width: size, height: size }} pointerEvents="none">
      <Animated.View style={[StyleSheet.absoluteFill, bodyStyle]}>
        {/* horns */}
        <View style={[styles.horn, { left: size * 0.2, top: size * 0.02, width: size * 0.13, height: size * 0.2, borderRadius: size * 0.07, backgroundColor: '#FFE08A', transform: [{ rotate: '-18deg' }] }]} />
        <View style={[styles.horn, { right: size * 0.2, top: size * 0.02, width: size * 0.13, height: size * 0.2, borderRadius: size * 0.07, backgroundColor: '#FFE08A', transform: [{ rotate: '18deg' }] }]} />
        {/* feet */}
        <View style={[styles.part, { left: size * 0.2, bottom: 0, width: size * 0.22, height: size * 0.12, borderRadius: size * 0.06, backgroundColor: edge }]} />
        <View style={[styles.part, { right: size * 0.2, bottom: 0, width: size * 0.22, height: size * 0.12, borderRadius: size * 0.06, backgroundColor: edge }]} />
        {/* arms */}
        <View style={[styles.part, { left: size * 0.02, top: size * 0.52, width: size * 0.16, height: size * 0.28, borderRadius: size * 0.08, backgroundColor: body, borderColor: edge, borderWidth: 3, transform: [{ rotate: '25deg' }] }]} />
        <View style={[styles.part, { right: size * 0.02, top: size * 0.52, width: size * 0.16, height: size * 0.28, borderRadius: size * 0.08, backgroundColor: body, borderColor: edge, borderWidth: 3, transform: [{ rotate: '-25deg' }] }]} />
        {/* body */}
        <View style={[styles.part, {
          left: size * 0.1, top: size * 0.1, width: size * 0.8, height: size * 0.82, borderRadius: size * 0.4,
          backgroundColor: body, borderColor: edge, borderWidth: Math.max(3, size * 0.02), borderBottomWidth: Math.max(6, size * 0.05),
        }]} />
        <View style={[styles.part, { left: size * 0.3, top: size * 0.58, width: size * 0.4, height: size * 0.3, borderRadius: size * 0.2, backgroundColor: belly, opacity: 0.85 }]} />
        {/* shine */}
        <View style={[styles.part, { left: size * 0.22, top: size * 0.2, width: size * 0.14, height: size * 0.08, borderRadius: size * 0.05, backgroundColor: 'rgba(255,255,255,0.5)', transform: [{ rotate: '-30deg' }] }]} />
        {/* eyes */}
        {[0.24, 0.54].map(left => (
          <Animated.View key={left} style={[styles.part, eyeStyle, {
            left: size * left, top: size * 0.24, width: eye, height: eye, borderRadius: eye / 2,
            backgroundColor: '#FFFFFF', borderColor: edge, borderWidth: 2, alignItems: 'center', justifyContent: 'center',
          }]}>
            <View style={{ width: eye * 0.5, height: eye * 0.5, borderRadius: eye * 0.25, backgroundColor: '#2B2240', marginTop: eye * 0.12 }}>
              <View style={{ width: eye * 0.16, height: eye * 0.16, borderRadius: eye * 0.08, backgroundColor: '#FFFFFF', marginLeft: eye * 0.08, marginTop: eye * 0.06 }} />
            </View>
          </Animated.View>
        ))}
        {/* cheeks */}
        <View style={[styles.part, { left: size * 0.2, top: size * 0.47, width: size * 0.1, height: size * 0.06, borderRadius: size * 0.03, backgroundColor: 'rgba(255,120,150,0.45)' }]} />
        <View style={[styles.part, { right: size * 0.2, top: size * 0.47, width: size * 0.1, height: size * 0.06, borderRadius: size * 0.03, backgroundColor: 'rgba(255,120,150,0.45)' }]} />
        {/* mouth: top edge fixed, opens downward */}
        <View style={[styles.part, { left: size * 0.32, top: size * 0.47, width: size * 0.36, alignItems: 'center' }]}>
          <Animated.View style={[mouthStyle, {
            width: size * 0.36, borderBottomLeftRadius: size * 0.18, borderBottomRightRadius: size * 0.18,
            borderTopLeftRadius: size * 0.05, borderTopRightRadius: size * 0.05,
            backgroundColor: '#5A1E3A', overflow: 'hidden', alignItems: 'center',
          }]}>
            <View style={{ flexDirection: 'row', gap: size * 0.05 }}>
              <View style={{ width: size * 0.06, height: size * 0.05, backgroundColor: '#FFFFFF', borderBottomLeftRadius: 4, borderBottomRightRadius: 4 }} />
              <View style={{ width: size * 0.06, height: size * 0.05, backgroundColor: '#FFFFFF', borderBottomLeftRadius: 4, borderBottomRightRadius: 4 }} />
            </View>
            <View style={{ position: 'absolute', bottom: -size * 0.02, width: size * 0.2, height: size * 0.09, borderRadius: size * 0.05, backgroundColor: '#FF7A9A' }} />
          </Animated.View>
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  part: { position: 'absolute' },
  horn: { position: 'absolute' },
});
