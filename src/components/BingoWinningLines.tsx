import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import Animated, { cancelAnimation, Easing, useAnimatedProps, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import type { BingoSize } from '../data/alphabetBingo';
import { BINGO_WIN_TIMING, getBingoLineSegments, type BingoLineSegment } from '../data/bingoWin';

const AnimatedLine = Animated.createAnimatedComponent(Line);

const DrawnLine: React.FC<{
  segment: BingoLineSegment; progress: SharedValue<number>; stroke: string; width: number;
}> = ({ segment, progress, stroke, width }) => {
  const { x1, y1, x2, y2 } = segment;
  const animatedProps = useAnimatedProps(() => ({
    x2: x1 + (x2 - x1) * progress.value,
    y2: y1 + (y2 - y1) * progress.value,
  }));
  return <AnimatedLine x1={x1} y1={y1} animatedProps={animatedProps} stroke={stroke} strokeWidth={width} strokeLinecap="round" />;
};

export const BingoWinningLines: React.FC<{
  lines: readonly (readonly number[])[]; size: BingoSize; cellWidth: number; cellHeight: number; gap: number;
}> = ({ lines, size, cellWidth, cellHeight, gap }) => {
  const progress = useSharedValue(0);
  const segments = useMemo(() => getBingoLineSegments(lines, size, cellWidth, cellHeight, gap),
    [lines, size, cellWidth, cellHeight, gap]);
  useEffect(() => {
    progress.value = 0;
    progress.value = withTiming(1, { duration: BINGO_WIN_TIMING.draw, easing: Easing.inOut(Easing.cubic) });
    return () => cancelAnimation(progress);
  }, [progress, lines]);
  const width = cellWidth * size + gap * (size - 1);
  const height = cellHeight * size + gap * (size - 1);
  const strokeWidth = Math.max(8, Math.min(20, Math.min(cellWidth, cellHeight) * 0.13));
  return (
    <View pointerEvents="none" accessible={false} aria-hidden style={styles.overlay} testID="bingo-winning-lines">
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} accessible={false}>
        {segments.map((segment, index) => (
          <React.Fragment key={index}>
            <DrawnLine segment={segment} progress={progress} stroke="#FFF9E9" width={strokeWidth + 6} />
            <DrawnLine segment={segment} progress={progress} stroke="#F4B729" width={strokeWidth} />
          </React.Fragment>
        ))}
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({ overlay: { ...StyleSheet.absoluteFill, zIndex: 5 } });
