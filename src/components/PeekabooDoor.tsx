import React, { useEffect, useRef, useState } from 'react';
import { Image, ImageSourcePropType, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

const finishes = [
  { name: 'coral', light: '#FFB291', mid: '#F27961', dark: '#A94141', seam: '#BA4B46' },
  { name: 'teal', light: '#8AE0CA', mid: '#38B5A5', dark: '#166A6F', seam: '#257E7D' },
  { name: 'purple', light: '#CAA8F6', mid: '#9A6BD3', dark: '#5F3994', seam: '#794DAE' },
] as const;

type PeekabooDoorProps = {
  letter: string;
  picture?: ImageSourcePropType;
  finish: number;
  position: number;
  revealed: boolean;
  previewTarget: boolean;
  feedback: 'correct' | 'retry' | null;
  disabled: boolean;
  still: boolean;
  width: number;
  height: number;
  gap: number;
  onPress: () => void;
};

export const PeekabooDoor = ({
  letter, picture, finish, position, revealed, previewTarget, feedback, disabled,
  still, width, height, gap, onPress,
}: PeekabooDoorProps) => {
  const palette = finishes[finish];
  const [focused, setFocused] = useState(false);
  const open = useSharedValue(revealed ? 1 : 0);
  const slot = useSharedValue(position);
  const stepOffset = useSharedValue(0);
  const shake = useSharedValue(0);
  const previousPosition = useRef(position);
  const correct = feedback === 'correct';
  const retry = feedback === 'retry';

  useEffect(() => {
    open.value = withTiming(revealed ? 1 : 0, { duration: still ? 0 : 280 });
  }, [open, revealed, still]);

  useEffect(() => {
    slot.value = withTiming(position, {
      duration: still ? 0 : 460,
      easing: Easing.inOut(Easing.cubic),
    });
    if (!still && previousPosition.current !== position) {
      // Give the crossing doors separate paths so their colors stay easy to follow.
      const lift = position > previousPosition.current ? -12 : 7;
      stepOffset.value = withSequence(
        withTiming(lift, { duration: 230 }),
        withTiming(0, { duration: 230 })
      );
    }
    previousPosition.current = position;
  }, [position, slot, stepOffset, still]);

  useEffect(() => {
    if (retry && !still) {
      shake.value = withSequence(
        withTiming(-3, { duration: 55 }),
        withTiming(3, { duration: 75 }),
        withTiming(0, { duration: 80 })
      );
    }
  }, [retry, shake, still]);

  const slide = useAnimatedStyle(() => ({
    zIndex: stepOffset.value < 0 ? 1 : 0,
    transform: [
      { translateX: slot.value * (width + gap) + shake.value },
      { translateY: stepOffset.value },
    ],
  }));
  const swing = useAnimatedStyle(() => ({
    opacity: interpolate(open.value, [0, 0.74, 1], [1, 1, 0]),
    transform: [
      { perspective: 650 },
      { translateX: -width * 0.39 * open.value },
      { rotateY: (-82 * open.value) + 'deg' },
    ],
  }));

  const arch = { borderTopLeftRadius: width / 2, borderTopRightRadius: width / 2 };
  const frameInset = Math.max(5, Math.round(width * 0.054));
  const knobSize = Math.round(width * 0.14);
  const imageSize = Math.round(Math.min(height * 0.34, width * 0.54));
  const letterSize = Math.round(Math.min(height * 0.32, width * 0.62));
  const phrase = revealed ? ', ' + letter : '';

  return (
    <Animated.View style={[styles.slot, { width, height }, slide]}>
      <Pressable
        style={({ pressed }) => [styles.hitArea, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={'Door ' + (position + 1) + ', ' + palette.name + phrase}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onPress={onPress}
        testID={'peekaboo-door-' + (finish + 1)}
      >
        <View style={[styles.frame, arch, focused && !disabled && styles.focused, correct && styles.correctFrame]}>
          <LinearGradient
            colors={correct ? ['#FFFCD0', '#E5BC62', '#BA8A34'] : ['#FFF9DB', '#E6C591', '#B78662']}
            locations={[0, 0.63, 1]}
            style={[StyleSheet.absoluteFill, arch]}
          />
          <View style={[styles.frameLip, arch, { top: 2, left: 2, right: 2 }]} />
          <View style={[styles.aperture, arch, {
            top: frameInset, left: frameInset, right: frameInset, bottom: frameInset,
          }]}>
            {revealed && (
              <LinearGradient
                colors={correct || previewTarget ? ['#FFF3BB', '#FBDB83', '#F4C26A'] : ['#FFFAE9', '#F0DDC5']}
                style={[styles.reveal, { paddingTop: height * 0.14 }]}
                importantForAccessibility="no-hide-descendants"
                accessibilityElementsHidden
                aria-hidden
              >
                <Text
                  style={[styles.letter, { fontSize: letterSize, lineHeight: Math.round(letterSize * 1.1) }]}
                  testID={previewTarget ? 'peekaboo-preview-target' : undefined}
                >
                  {letter}
                </Text>
                {picture && <Image source={picture} style={{ width: imageSize, height: imageSize }} resizeMode="contain" />}
              </LinearGradient>
            )}
            <Animated.View style={[styles.leaf, arch, swing]} pointerEvents="none">
              <LinearGradient
                colors={[palette.light, palette.mid, palette.dark]}
                start={{ x: 0, y: 0 }}
                end={{ x: 0.87, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={[styles.leafTrim, arch]} />
              <View style={[styles.upperPanel, arch, { borderColor: palette.seam }]}>
                <LinearGradient
                  colors={['#FFFFFF27', '#FFFFFF00', '#32172D20']}
                  style={StyleSheet.absoluteFill}
                />
                <View style={[styles.plank, { left: '33%', borderColor: palette.seam }]} />
                <View style={[styles.plank, { left: '66%', borderColor: palette.seam }]} />
              </View>
              <View style={[styles.lowerPanel, { borderColor: palette.seam }]} />
              <View style={[styles.hinge, { top: '43%', width: knobSize * 0.78, height: knobSize * 0.28 }]} />
              <View style={[styles.hinge, { top: '76%', width: knobSize * 0.78, height: knobSize * 0.28 }]} />
              <LinearGradient
                colors={['#FFF9B4', '#F3C555', '#AC6324']}
                style={[styles.knob, { width: knobSize, height: knobSize, borderRadius: knobSize / 2 }]}
              >
                <View style={styles.knobHighlight} />
              </LinearGradient>
            </Animated.View>
          </View>
        </View>
        <LinearGradient
          colors={['#F7E3B6', '#D1A575']}
          style={[styles.step, correct && styles.correctStep]}
        />
        {correct && (
          <View style={styles.star} pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants">
            <Ionicons name="star" color="#A86119" size={Math.max(15, Math.round(width * 0.17))} />
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  slot: { position: 'absolute', left: 0, top: 0 },
  hitArea: { flex: 1 },
  pressed: { opacity: 0.88 },
  frame: {
    flex: 1,
    marginHorizontal: 2,
    marginBottom: 6,
    overflow: 'hidden',
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: '#BA956D',
    borderBottomLeftRadius: 7,
    borderBottomRightRadius: 7,
    backgroundColor: '#D0A977',
  },
  frameLip: {
    position: 'absolute', bottom: 1, borderWidth: 1,
    borderBottomWidth: 0, borderColor: '#FFF8DC',
  },
  focused: { borderColor: '#245859', borderWidth: 3 },
  correctFrame: { borderColor: '#D5912E' },
  aperture: {
    position: 'absolute', overflow: 'hidden', backgroundColor: '#58434A',
    borderBottomLeftRadius: 4, borderBottomRightRadius: 4,
    borderWidth: 1, borderColor: '#8E6255',
  },
  reveal: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center', justifyContent: 'center', gap: 2,
  },
  letter: { fontWeight: '900', color: '#523831', textAlign: 'center', includeFontPadding: false },
  leaf: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  leafTrim: {
    position: 'absolute', top: 2, right: 2, left: 2, bottom: 2,
    borderWidth: 1, borderColor: '#FFFFFF58',
  },
  upperPanel: {
    position: 'absolute', top: '8%', left: '11%', right: '11%', bottom: '27%',
    overflow: 'hidden', borderWidth: 1.5, borderBottomWidth: 2, borderBottomLeftRadius: 10, borderBottomRightRadius: 10,
  },
  plank: { position: 'absolute', top: 0, bottom: 0, borderLeftWidth: 1, opacity: 0.47 },
  lowerPanel: {
    position: 'absolute', top: '77%', left: '11%', right: '11%', bottom: '5%',
    borderRadius: 4, borderWidth: 1.5, borderTopColor: '#FFFFFF37', backgroundColor: '#20132C10',
  },
  hinge: { position: 'absolute', left: 0, backgroundColor: '#F2C675', borderColor: '#A35E37', borderWidth: 1, borderRadius: 3 },
  knob: {
    position: 'absolute', top: '59%', right: '13%', borderWidth: 1, borderColor: '#8B5427',
    shadowColor: '#482237', shadowOpacity: 0.38, shadowRadius: 2,
    shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  knobHighlight: { position: 'absolute', top: '19%', left: '20%', width: '38%', height: '23%', borderRadius: 8, backgroundColor: '#FFFAD9' },
  step: {
    position: 'absolute', left: 0, right: 0, bottom: 0, height: 10,
    borderWidth: 1, borderColor: '#BC956B', borderRadius: 5,
    shadowColor: '#547052', shadowOpacity: 0.22, shadowRadius: 3, shadowOffset: { width: 0, height: 3 }, elevation: 1,
  },
  correctStep: { borderColor: '#CF9D48' },
  star: {
    position: 'absolute', top: '8%', right: '1%', padding: 5, borderRadius: 24,
    borderColor: '#E8B749', borderWidth: 1, backgroundColor: '#FFF0A4', zIndex: 2,
  },
});
