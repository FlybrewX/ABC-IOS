import React, { useCallback, useEffect } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

// A tile placed at (x, y) inside a parent that can be dragged or tapped.
// Coordinates passed to the callbacks are the tile's centre in the parent's space.
type Props = {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Return true to accept the drop (the parent then removes or moves the tile); false springs it back. */
  onDrop: (cx: number, cy: number) => boolean;
  onTap?: () => void;
  onMove?: (cx: number, cy: number) => void;
  onRelease?: () => void;
  /** When set, the tile flies to this centre point and shrinks (used after a correct tap). */
  flyTo?: { x: number; y: number } | null;
  /** Change this number to make the tile wobble (wrong answer). */
  shake?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  testID?: string;
  children: React.ReactNode;
};

export const DragTile: React.FC<Props> = ({
  x, y, width, height, onDrop, onTap, onMove, onRelease, flyTo, shake = 0, disabled, style, accessibilityLabel, testID, children,
}) => {
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const scale = useSharedValue(1);
  const rotate = useSharedValue(0);

  useEffect(() => {
    if (!flyTo) return;
    tx.value = withTiming(flyTo.x - (x + width / 2), { duration: 380 });
    ty.value = withTiming(flyTo.y - (y + height / 2), { duration: 380 });
    scale.value = withTiming(0.35, { duration: 380 });
  }, [flyTo, height, scale, tx, ty, width, x, y]);

  useEffect(() => {
    if (!shake) return;
    rotate.value = withSequence(
      withTiming(-12, { duration: 70 }), withTiming(12, { duration: 90 }),
      withTiming(-8, { duration: 80 }), withTiming(0, { duration: 70 }),
    );
  }, [rotate, shake]);

  const handleEnd = useCallback((cx: number, cy: number) => {
    onRelease?.();
    if (!onDrop(cx, cy)) {
      tx.value = withSpring(0, { damping: 14 });
      ty.value = withSpring(0, { damping: 14 });
    }
  }, [onDrop, onRelease, tx, ty]);
  const handleMove = useCallback((cx: number, cy: number) => onMove?.(cx, cy), [onMove]);
  const handleTap = useCallback(() => onTap?.(), [onTap]);

  const cx0 = x + width / 2;
  const cy0 = y + height / 2;
  const pan = Gesture.Pan()
    .enabled(!disabled)
    .minDistance(4)
    .onBegin(() => {
      scale.value = withSpring(1.12);
    })
    .onUpdate(e => {
      tx.value = e.translationX;
      ty.value = e.translationY;
      runOnJS(handleMove)(cx0 + e.translationX, cy0 + e.translationY);
    })
    .onEnd(e => {
      runOnJS(handleEnd)(cx0 + e.translationX, cy0 + e.translationY);
    })
    .onFinalize(() => {
      scale.value = withSpring(1);
    });
  const tap = Gesture.Tap()
    .enabled(!disabled)
    .onEnd(() => {
      runOnJS(handleTap)();
    });

  const animated = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.value },
      { translateY: ty.value },
      { scale: scale.value },
      { rotate: `${rotate.value}deg` },
    ],
    zIndex: tx.value !== 0 || ty.value !== 0 ? 50 : 5,
  }));

  return (
    <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
      <Animated.View
        accessible
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        testID={testID}
        style={[{ position: 'absolute', left: x, top: y, width, height }, style, animated]}
      >
        {children}
      </Animated.View>
    </GestureDetector>
  );
};
