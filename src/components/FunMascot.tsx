import React, { useEffect } from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import { isPad } from '../utils/device';

type MascotMood = 'happy' | 'excited' | 'thinking' | 'cheer';

type FunMascotProps = {
  title: string;
  message: string;
  mood?: MascotMood;
  stickerCount?: number;
  style?: ViewStyle;
};

const FACE_BY_MOOD: Record<MascotMood, string> = {
  happy: '^_^',
  excited: 'o_o',
  thinking: '-_-',
  cheer: '^o^',
};

const COLOR_BY_MOOD: Record<MascotMood, string> = {
  happy: '#FFF2B8',
  excited: '#FFD3E0',
  thinking: '#DFF7FF',
  cheer: '#D9F8E6',
};

export const FunMascot: React.FC<FunMascotProps> = ({
  title,
  message,
  mood = 'happy',
  stickerCount = 0,
  style,
}) => {
  const bob = useSharedValue(0);

  useEffect(() => {
    bob.value = withRepeat(
      withSequence(
        withTiming(-6, { duration: 1200 }),
        withTiming(6, { duration: 1200 })
      ),
      -1,
      true
    );
  }, [bob]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: bob.value }],
  }));

  return (
    <Animated.View style={[styles.card, { backgroundColor: COLOR_BY_MOOD[mood] }, animatedStyle, style]}>
      <View style={styles.topRow}>
        <View style={styles.faceBubble}>
          <Text style={styles.faceText}>{FACE_BY_MOOD[mood]}</Text>
        </View>
        <View style={styles.copyWrap}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
        </View>
      </View>
      <View style={styles.stickerRow}>
        <Text style={styles.stickerLabel}>Stickers</Text>
        <Text style={styles.stickerValue}>{stickerCount}</Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    padding: spacing.md,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.8)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  faceBubble: {
    width: isPad ? 68 : 54,
    height: isPad ? 68 : 54,
    borderRadius: 34,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(0,0,0,0.06)',
  },
  faceText: {
    fontSize: isPad ? 20 : 15,
    fontWeight: '900',
    color: colors.text,
  },
  copyWrap: {
    flex: 1,
  },
  title: {
    ...typography.bodyLarge,
    color: colors.text,
    fontWeight: '900',
  },
  message: {
    ...typography.body,
    color: colors.textLight,
    marginTop: 2,
  },
  stickerRow: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.55)',
    borderRadius: 16,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  stickerLabel: {
    ...typography.label,
    color: colors.textLight,
  },
  stickerValue: {
    ...typography.bodyLarge,
    color: colors.primary,
    fontWeight: '900',
  },
});
