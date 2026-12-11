import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { LOCK_BADGE_IMAGE } from '../data/stickerImages';

// Golden padlock shown on locked activities.
export const LockBadge: React.FC<{ size: number }> = ({ size }) => (
  <View
    pointerEvents="none"
    style={[styles.badge, { width: size, height: size }]}
    accessible={false}
  >
    <Image source={LOCK_BADGE_IMAGE} style={{ width: size, height: size }} resizeMode="contain" />
  </View>
);

// Shown instead of the padlock on a locked game the child hasn't tried yet.
export const TryBadge: React.FC<{ size: number }> = ({ size }) => (
  <View pointerEvents="none" style={[styles.badge, styles.tryBadge, { minWidth: size * 1.5, height: size * 0.8, borderRadius: size * 0.4 }]} accessible={false}>
    <Text style={[styles.tryText, { fontSize: Math.max(11, Math.round(size * 0.38)) }]}>Try!</Text>
  </View>
);

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 4,
  },
  tryBadge: {
    right: -6,
    paddingHorizontal: 8,
    backgroundColor: '#FF8A3D',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  tryText: { color: '#FFFFFF', fontWeight: '900' },
});
