import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle, StyleProp } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { isPad } from '../utils/device';

// Shared header pieces so every game has the same back button and score badge
// (the Color Closet look: a white rounded square with an arrow, and a gold star pill).

type BackProps = {
  onPress: () => void;
  label?: string;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
};

export const GameBackButton: React.FC<BackProps> = ({ onPress, label = 'Back', compact, style }) => {
  const size = isPad && !compact ? 54 : 44;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [
        styles.back,
        { width: size, height: size, borderRadius: size * 0.36 },
        pressed && styles.pressed,
        style,
      ]}
      testID="game-back"
    >
      <Ionicons name="arrow-back" size={isPad && !compact ? 28 : 24} color="#34495C" />
    </Pressable>
  );
};

type BadgeProps = {
  value: number;
  total: number;
  compact?: boolean;
  label?: string;
  style?: StyleProp<ViewStyle>;
};

export const ScoreBadge: React.FC<BadgeProps> = ({ value, total, compact, label, style }) => {
  const big = isPad && !compact;
  return (
    <View
      accessible
      accessibilityLabel={`${value} of ${total}${label ? ` ${label}` : ''}`}
      style={[styles.badge, big && styles.badgeBig, style]}
    >
      <Ionicons name="star" size={big ? 22 : 18} color="#D49B20" />
      <Text style={[styles.badgeText, big && styles.badgeTextBig]}>
        {value} / {total}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  back: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E9E1D6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  pressed: { opacity: 0.7, transform: [{ scale: 0.95 }] },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFF0CB',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#F5DFA6',
  },
  badgeBig: { gap: 8, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10 },
  badgeText: { color: '#7C602D', fontSize: 16, fontWeight: '800' },
  badgeTextBig: { fontSize: 20 },
});
