import React, { useEffect, useRef, useState } from 'react';
import { Image, ImageSourcePropType, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { STICKER_IMAGES } from '../data/stickerImages';
import { ICONS, PARADE_IMAGES, PET_IMAGES } from '../data/iconImages';
import * as Haptics from 'expo-haptics';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { onWinCelebration } from '../storage/progress';
import { loadSettings } from '../storage/settings';
import { playSparkleSound } from '../audio/audio';
import type { WinResult } from '../data/rewards';

// Mounted once in App.tsx, above every screen. Games only call celebrateWin(); this
// shows what was earned. It never takes touches, so it cannot block a game.

type Card = { key: number; emoji: string; image?: ImageSourcePropType; title: string; subtitle: string };

const START_DELAY = 1200; // let the game's own win animation begin first
const CARD_TIME = 3200;

export const RewardOverlay: React.FC = () => {
  const [cards, setCards] = useState<Card[]>([]);
  const [parade, setParade] = useState(0);
  const counter = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
    const unsubscribe = onWinCelebration((result: WinResult) => {
      const next: Card[] = [
        ...result.newStickers.map(sticker => ({
          key: ++counter.current,
          emoji: sticker.emoji,
          image: STICKER_IMAGES[sticker.id],
          title: 'New sticker!',
          subtitle: `${sticker.label} is in your sticker book`,
        })),
        ...(result.petGrewTo
          ? [{
              key: ++counter.current,
              emoji: result.petGrewTo.emoji,
              image: PET_IMAGES[result.petGrewTo.level],
              title: result.petGrewTo.level === 1 ? 'Your egg hatched!' : 'Your pet grew!',
              subtitle: `Now a ${result.petGrewTo.name}`,
            }]
          : []),
        ...(result.dailyGoalReached
          ? [{ key: ++counter.current, emoji: '🌟', image: ICONS.dailyGoal, title: 'Daily goal done!', subtitle: '3 games today. Come back tomorrow!' }]
          : []),
      ];
      next.forEach((card, index) => {
        later(START_DELAY + index * CARD_TIME, () => {
          setCards([card]);
          loadSettings().then(settings => playSparkleSound(settings.soundEnabled)).catch(() => undefined);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
        });
      });
      if (next.length) later(START_DELAY + next.length * CARD_TIME, () => setCards([]));
      if (result.surprise) later(START_DELAY + 400, () => setParade(++counter.current));
    });
    return () => {
      unsubscribe();
      timers.current.forEach(clearTimeout);
    };
  }, []);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {parade > 0 && <Parade key={parade} onDone={() => setParade(0)} />}
      {cards.map(card => <RewardCard key={card.key} card={card} />)}
    </View>
  );
};

const RewardCard: React.FC<{ card: Card }> = ({ card }) => {
  const slide = useSharedValue(-160);
  const wiggle = useSharedValue(0);

  useEffect(() => {
    slide.value = withSequence(
      withSpring(0, { damping: 12 }),
      withDelay(CARD_TIME - 900, withTiming(-160, { duration: 350 }))
    );
    wiggle.value = withRepeat(withSequence(withTiming(1, { duration: 180 }), withTiming(-1, { duration: 180 })), 4, true);
  }, [slide, wiggle]);

  const cardStyle = useAnimatedStyle(() => ({ transform: [{ translateY: slide.value }] }));
  const emojiStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${wiggle.value * 12}deg` }] }));

  return (
    <Animated.View style={[styles.card, cardStyle]} accessibilityLiveRegion="polite" accessible
      accessibilityLabel={`${card.title} ${card.subtitle}`}>
      {card.image ? (
        <Animated.Image source={card.image} style={[styles.cardImage, emojiStyle]} resizeMode="contain" />
      ) : (
        <Animated.Text style={[styles.cardEmoji, emojiStyle]}>{card.emoji}</Animated.Text>
      )}
      <View>
        <Text style={styles.cardTitle}>{card.title}</Text>
        <Text style={styles.cardSubtitle}>{card.subtitle}</Text>
      </View>
    </Animated.View>
  );
};

const Parade: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const { width } = useWindowDimensions();
  const x = useSharedValue(-6 * 72);
  const hop = useSharedValue(0);
  const [animals] = useState(() => [...PARADE_IMAGES].sort(() => Math.random() - 0.5).slice(0, 6));

  useEffect(() => {
    x.value = withTiming(width + 40, { duration: 4200, easing: Easing.linear });
    hop.value = withRepeat(withSequence(withTiming(-18, { duration: 160 }), withTiming(0, { duration: 160 })), -1);
    const done = setTimeout(onDone, 4300);
    return () => clearTimeout(done);
  }, [hop, onDone, width, x]);

  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const hopStyle = useAnimatedStyle(() => ({ transform: [{ translateY: hop.value }] }));

  return (
    <Animated.View style={[styles.parade, rowStyle]}>
      {animals.map((animal, index) => (
        <Animated.Image key={animal.id} source={animal.image} style={[styles.paradeAnimal, index % 2 === 0 && hopStyle]} resizeMode="contain" />
      ))}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    top: 16,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#FFD34D',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 12,
  },
  cardEmoji: { fontSize: 64 },
  cardImage: { width: 92, height: 92 },
  cardTitle: { fontSize: 22, fontWeight: '900', color: '#59417C' },
  cardSubtitle: { fontSize: 14, fontWeight: '600', color: '#7F8C8D' },
  parade: { position: 'absolute', bottom: 12, left: 0, flexDirection: 'row', gap: 8 },
  paradeAnimal: { width: 64, height: 64 },
});
