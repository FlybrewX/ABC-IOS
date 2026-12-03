import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

// Padlock shown on locked activities. Swap the icon for assets/images/ui/lock-badge.png
// once that artwork exists.
export const LockBadge: React.FC<{ size: number }> = ({ size }) => (
  <View
    pointerEvents="none"
    style={[styles.badge, { width: size, height: size, borderRadius: size / 2 }]}
    accessible={false}
  >
    <Ionicons name="lock-closed" size={size * 0.55} color="#7A4B00" />
  </View>
);

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFD34D',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 4,
  },
});
