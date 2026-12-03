import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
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
});
