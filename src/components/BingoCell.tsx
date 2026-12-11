import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import type { BingoCell as Cell } from '../data/alphabetBingo';
import { BingoIcon } from './BingoIcon';

const MARKERS = ['#F48196', '#6CD5C2', '#FFC95D', '#AC94EC', '#83BFF0'];

export const BingoCell: React.FC<{
  cell: Cell; index: number; width: number; height: number; selected: boolean; wrong: boolean;
  winning: boolean; disabled: boolean; onPress: () => void; onFocus: () => void;
}> = ({ cell, index, width, height, selected, wrong, winning, disabled, onPress, onFocus }) => {
  const size = Math.min(width, height);
  const scale = useSharedValue(1);
  const flip = useSharedValue(cell.marked ? 1 : 0);
  useEffect(() => {
    // New boards show letters immediately; correct answers turn over once.
    flip.value = cell.marked ? withTiming(1, { duration: 300 }) : 0;
    return () => cancelAnimation(flip);
  }, [cell.marked, flip]);
  useEffect(() => {
    if (cell.marked) scale.value = withSequence(withTiming(1.12, { duration: 130 }), withTiming(1, { duration: 180 }));
    else if (wrong) scale.value = withSequence(withTiming(0.94, { duration: 90 }), withTiming(1, { duration: 160 }));
    return () => cancelAnimation(scale);
  }, [cell.marked, wrong, scale]);
  const animation = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const frontAnimation = useAnimatedStyle(() => ({
    opacity: flip.value < 0.5 ? 1 : 0,
    transform: [{ perspective: 1000 }, { rotateY: `${flip.value * 180}deg` }],
  }));
  const backAnimation = useAnimatedStyle(() => ({
    opacity: flip.value >= 0.5 ? 1 : 0,
    transform: [{ perspective: 1000 }, { rotateY: `${(flip.value - 1) * 180}deg` }],
  }));
  const faceStyle = [
    styles.face, { borderRadius: Math.min(24, size * 0.22) },
    selected && styles.selected, wrong && styles.wrong, winning && styles.winning,
  ];
  return (
    <Animated.View style={animation}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${cell.display === cell.display.toLowerCase() ? 'Lowercase' : 'Uppercase'} ${cell.letter}${cell.marked ? ', marked' : ''}`}
        accessibilityState={{ selected, disabled: disabled || cell.marked }}
        aria-selected={selected}
        aria-disabled={disabled || cell.marked}
        testID={`bingo-cell-${index}`}
        focusable={!disabled}
        disabled={disabled || cell.marked}
        onFocus={onFocus}
        onPress={onPress}
        style={({ pressed }) => [
          { width, height }, pressed && { opacity: 0.8 },
        ]}
      >
        <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden
          style={[faceStyle, frontAnimation]}>
          <Text style={[styles.letter, { fontSize: Math.min(144, size * 0.7), lineHeight: Math.min(168, size * 0.88) }]}>{cell.display}</Text>
        </Animated.View>
        {cell.marked && (
          <Animated.View testID={`bingo-marker-${index}`} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden
            style={[faceStyle, { backgroundColor: MARKERS[index % MARKERS.length] }, backAnimation]}>
            <BingoIcon size={size * 0.84} />
          </Animated.View>
        )}
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  face: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFEF9', borderWidth: 3, borderColor: '#E8DFF4', backfaceVisibility: 'hidden' },
  selected: { borderColor: '#7354B8', backgroundColor: '#F0E8FF' },
  wrong: { borderColor: '#EB9D53', backgroundColor: '#FFF0DC' },
  winning: { borderColor: '#DFA719', backgroundColor: '#FFF5CC' },
  letter: { color: '#43325F', fontWeight: '800', textAlign: 'center' },
});
