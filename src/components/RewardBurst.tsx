import React, { useEffect } from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import { isPad } from '../utils/device';

type RewardBurstProps = {
  visible: boolean;
  title: string;
  subtitle: string;
  stars?: number;
  style?: ViewStyle;
};

export const RewardBurst: React.FC<RewardBurstProps> = ({
  visible,
  title,
  subtitle,
  stars = 3,
  style,
}) => {
  const scale = useSharedValue(0.9);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (!visible) {
      opacity.value = 0;
      scale.value = 0.9;
      return;
    }

    opacity.value = withTiming(1, { duration: 160 });
    scale.value = withSequence(
      withTiming(1.06, { duration: 180 }),
      withTiming(1, { duration: 140 })
    );
    return () => {
      cancelAnimation(opacity);
      cancelAnimation(scale);
    };
  }, [opacity, scale, visible]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  if (!visible) return null;

  return (
    <Animated.View style={[styles.container, animatedStyle, style]}>
      <View style={styles.card}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <View style={styles.starRow}>
          {Array.from({ length: 3 }, (_, index) => (
            <Text key={index} style={[styles.star, index >= stars && styles.starDim]}>*</Text>
          ))}
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: spacing.lg,
    alignSelf: 'center',
    zIndex: 30,
  },
  card: {
    minWidth: isPad ? 280 : 220,
    borderRadius: 24,
    backgroundColor: '#FFF8D6',
    borderWidth: 2,
    borderColor: '#FFD54A',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  title: {
    ...typography.h3,
    color: colors.primary,
    fontWeight: '900',
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    color: colors.textLight,
    textAlign: 'center',
    marginTop: 2,
  },
  starRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  star: {
    fontSize: isPad ? 30 : 24,
    color: '#F5B700',
    fontWeight: '900',
  },
  starDim: {
    color: '#D9D9D9',
  },
});
