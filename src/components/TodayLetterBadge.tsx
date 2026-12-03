import React, { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { FadeOut, ZoomIn } from 'react-native-reanimated';
import { letterOfTheDay } from '../data/rewards';
import { isPad } from '../utils/device';

/** Today's letter (the one shown on Home), for games that want to lead with it. */
export const todaysLetter = () => letterOfTheDay(new Date());

// "⭐ Today's letter!" pops in for a few seconds whenever a game asks for today's letter.
export const TodayLetterBadge: React.FC<{ letter: string | null | undefined; top?: number }> = ({ letter, top = isPad ? 84 : 58 }) => {
  const isToday = !!letter && letter.toUpperCase() === todaysLetter();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!isToday) {
      setVisible(false);
      return;
    }
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 3200);
    return () => clearTimeout(timer);
  }, [isToday, letter]);
  if (!visible) return null;
  return (
    <Animated.View
      entering={ZoomIn.springify().damping(10)}
      exiting={FadeOut}
      pointerEvents="none"
      style={[styles.badge, { top }]}
      accessibilityLiveRegion="polite"
      accessibilityLabel={`${letter} is today's letter`}
    >
      <Text style={styles.text}>⭐ Today's letter!</Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  badge: {
    position: 'absolute', alignSelf: 'center', zIndex: 90,
    backgroundColor: '#FFF4C2', borderColor: '#FFC93D', borderWidth: 3, borderRadius: 20,
    paddingHorizontal: isPad ? 18 : 12, paddingVertical: isPad ? 6 : 3,
    shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.15, shadowRadius: 5, elevation: 6,
  },
  text: { fontSize: isPad ? 20 : 14, fontWeight: '900', color: '#A0610A' },
});
