import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ImageBackground,
  TouchableOpacity,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { playBackgroundMusic } from '../audio/audio';
import { loadSettings } from '../storage/settings';
import { loadAccessSettings } from '../storage/accessState';
import { ActivityId, AccessState, isActivityLocked } from '../config/access';
import { LockBadge, TryBadge } from '../components/LockBadge';
import { LinearGradient } from 'expo-linear-gradient';
import { loadProgress, spendActivityTry } from '../storage/progress';
import { canTryActivity, EMPTY_PROGRESS, nextAdventure, petStageFor, Progress } from '../data/rewards';
import { STICKER_IMAGES } from '../data/stickerImages';

type JourneyMark = { done: boolean; next: boolean; pet: string };

// Finished games get a check; the pet waits on the next adventure.
const JourneyBadges: React.FC<{ mark: JourneyMark; size: number }> = ({ mark, size }) => {
  const hop = useSharedValue(0);
  useEffect(() => {
    if (mark.next) hop.value = withRepeat(withSequence(withTiming(-6, { duration: 450 }), withTiming(0, { duration: 450 })), -1);
  }, [hop, mark.next]);
  const hopStyle = useAnimatedStyle(() => ({ transform: [{ translateY: hop.value }] }));
  return (
    <>
      {mark.done && (
        <View pointerEvents="none" style={[styles.doneBadge, { width: size * 0.28, height: size * 0.28, borderRadius: size * 0.14 }]}>
          <Ionicons name="checkmark" size={size * 0.2} color="#FFFFFF" />
        </View>
      )}
      {mark.next && (
        <Animated.View pointerEvents="none" style={[styles.nextBadge, hopStyle]}>
          <Text style={{ fontSize: Math.max(18, size * 0.22) }}>{mark.pet}</Text>
          <Text style={styles.nextText}>Next!</Text>
        </Animated.View>
      )}
    </>
  );
};
import { PrimaryButton } from '../components/PrimaryButton';
import { useParentalGate } from '../components/ParentalGate';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import { getWorldMapGridLayout } from '../utils/worldMapLayout';
import { BaseScreenProps } from '../navigation/types';

const BACKGROUND = require('../../assets/images/world_map.png');
const TOUCH_MODE_IMAGE = require('../../assets/images/ui/mode_1.png');
const IMAGE_MODE_IMAGE = require('../../assets/images/ui/mode_2.png');
const BUBBLE_POP_IMAGE = require('../../assets/images/ui/mode_3.png');
const LETTER_TRACING_IMAGE = require('../../assets/images/ui/mode_4.png');
const PEEKABOO_IMAGE = require('../../assets/images/ui/mode_7.png');
const LETTER_IMAGE_LANES_IMAGE = require('../../assets/images/ui/mode_8.png');
const COLOR_CLOSET_IMAGE = require('../../assets/images/ui/mode_9.png');
const ALPHABET_BINGO_IMAGE = require('../../assets/images/ui/mode_10.png');
const HUNGRY_MONSTER_IMAGE = require('../../assets/images/ui/mode_11.png');
const ALPHABET_TRAIN_IMAGE = require('../../assets/images/ui/mode_12.png');
const MEMORY_CARDS_IMAGE = require('../../assets/images/ui/mode_13.png');
const STAR_CATCHER_IMAGE = require('../../assets/images/ui/mode_14.png');
const ECHO_DRUMS_IMAGE = require('../../assets/images/ui/mode_15.png');
const LETTER_GARDEN_IMAGE = require('../../assets/images/ui/mode_16.png');

type BubbleConfig = {
  id: ActivityId;
  label: string;
  target: 'Play' | 'ImageMode' | 'BubblePop' | 'LetterTracing' | 'LetterPeekaboo' | 'LetterImageLanes' | 'ColorDressUp' | 'AlphabetBingo'
    | 'HungryMonster' | 'MemoryCards' | 'AlphabetTrain' | 'StarCatcher' | 'EchoDrums' | 'LetterGarden';
  /** Map artwork; when absent, `emoji` is drawn on a coloured bubble until the art arrives. */
  image?: any;
  emoji?: string;
  tint?: [string, string];
  description: string;
  top: number;
  left?: number;
  right?: number;
  size: number;
  drift: number;
  duration: number;
};

const BUBBLES: BubbleConfig[] = [
  {
    id: 'touch',
    label: 'Touch & Move',
    target: 'Play',
    image: TOUCH_MODE_IMAGE,
    description: 'Drag letters onto their matching slots',
    top: 40,
    left: 80,
    size: 150,
    drift: 10,
    duration: 1900,
  },
  {
    id: 'image',
    label: 'Picture Match',
    target: 'ImageMode',
    image: IMAGE_MODE_IMAGE,
    description: 'Match the picture to the right letter',
    top: 60,
    left: 400,
    size: 150,
    drift: 14,
    duration: 2200,
  },
  {
    id: 'bubble',
    label: 'Bubble Pop',
    target: 'BubblePop',
    image: BUBBLE_POP_IMAGE,
    description: 'Listen carefully and pop the right letters!',
    top: 60,
    left: 680,
    size: 150,
    drift: 12,
    duration: 2500,
  },
  {
    id: 'tracing',
    label: 'Letter Tracing',
    target: 'LetterTracing',
    image: LETTER_TRACING_IMAGE,
    description: 'Trace each letter with your finger',
    top: 290,
    left: 80,
    size: 150,
    drift: 11,
    duration: 2100,
  },
  {
    id: 'peekaboo',
    label: 'Peekaboo',
    target: 'LetterPeekaboo',
    image: PEEKABOO_IMAGE,
    description: 'Find the hidden letter behind doors',
    top: 290,
    left: 400,
    size: 150,
    drift: 10,
    duration: 2000,
  },
  {
    id: 'lanes',
    label: 'Image Lanes',
    target: 'LetterImageLanes',
    image: LETTER_IMAGE_LANES_IMAGE,
    description: 'Pick the letter lane for the picture',
    top: 290,
    left: 680,
    size: 150,
    drift: 11,
    duration: 2050,
  },
  {
    id: 'dressUp',
    label: 'Color Closet',
    target: 'ColorDressUp',
    image: COLOR_CLOSET_IMAGE,
    description: 'Listen to the color and dress your friend',
    top: 60,
    left: 960,
    size: 150,
    drift: 12,
    duration: 2150,
  },
  {
    id: 'bingo',
    label: 'Alphabet Bingo',
    target: 'AlphabetBingo',
    image: ALPHABET_BINGO_IMAGE,
    description: 'Listen, mark your letters, and make a line!',
    top: 290,
    left: 960,
    size: 150,
    drift: 10,
    duration: 2250,
  },
  {
    id: 'monster',
    label: 'Hungry Monster',
    target: 'HungryMonster',
    image: HUNGRY_MONSTER_IMAGE,
    description: 'Feed the monster the letter it wants',
    top: 60,
    left: 1240,
    size: 150,
    drift: 12,
    duration: 2300,
  },
  {
    id: 'memory',
    label: 'Memory Cards',
    target: 'MemoryCards',
    image: MEMORY_CARDS_IMAGE,
    description: 'Flip cards to find letter and picture pairs',
    top: 290,
    left: 1240,
    size: 150,
    drift: 11,
    duration: 2150,
  },
  {
    id: 'train',
    label: 'Alphabet Train',
    target: 'AlphabetTrain',
    image: ALPHABET_TRAIN_IMAGE,
    description: 'Fill the missing letters and drive the train',
    top: 175,
    left: 1520,
    size: 150,
    drift: 10,
    duration: 2400,
  },
  {
    id: 'catcher',
    label: 'Star Catcher',
    target: 'StarCatcher',
    image: STAR_CATCHER_IMAGE,
    description: 'Slide the basket to catch the right letter stars',
    top: 60,
    left: 1800,
    size: 150,
    drift: 12,
    duration: 2200,
  },
  {
    id: 'drums',
    label: 'Echo Drums',
    target: 'EchoDrums',
    image: ECHO_DRUMS_IMAGE,
    description: 'Listen to the drums and tap them back',
    top: 290,
    left: 1800,
    size: 150,
    drift: 11,
    duration: 2350,
  },
  {
    id: 'garden',
    label: 'Letter Garden',
    target: 'LetterGarden',
    image: LETTER_GARDEN_IMAGE,
    description: 'Water the right pot and watch it bloom',
    top: 175,
    left: 2080,
    size: 150,
    drift: 10,
    duration: 2250,
  },
];

// Mode artwork, or a coloured bubble with an emoji for modes whose art isn't drawn yet.
const BubbleArt: React.FC<{ bubble: BubbleConfig; size: number; style: any }> = ({ bubble, size, style }) =>
  bubble.image ? (
    <ImageBackground source={bubble.image} style={style} imageStyle={{ borderRadius: size / 2 }} resizeMode="cover">
      <View style={styles.bubbleGlow} />
    </ImageBackground>
  ) : (
    <LinearGradient colors={bubble.tint ?? ['#FFF3C4', '#FFC94D']} style={[style, { borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }]}>
      <Text style={{ fontSize: size * 0.5, lineHeight: size * 0.62 }}>{bubble.emoji}</Text>
      <View style={styles.bubbleGlow} />
    </LinearGradient>
  );

const FloatingBubble: React.FC<{
  bubble: BubbleConfig;
  locked: boolean;
  canTry: boolean;
  mark: JourneyMark;
  onPress: () => void;
}> = ({ bubble, locked, canTry, mark, onPress }) => {
  const floatY = useSharedValue(0);

  useEffect(() => {
    floatY.value = withRepeat(
      withSequence(
        withTiming(-bubble.drift, { duration: bubble.duration }),
        withTiming(bubble.drift, { duration: bubble.duration })
      ),
      -1,
      true
    );
  }, [bubble.drift, bubble.duration, floatY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.bubbleGroup,
        animatedStyle,
        {
          width: bubble.size + 28,
          top: bubble.top,
          left: bubble.left,
          right: bubble.right,
        },
      ]}
    >
      <TouchableOpacity
        style={[styles.bubble, { width: bubble.size, height: bubble.size, borderRadius: bubble.size / 2 }]}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={locked ? (canTry ? `${bubble.label}, try it once` : `${bubble.label}, locked`) : bubble.label}
        activeOpacity={0.85}
      >
        <BubbleArt bubble={bubble} size={bubble.size} style={styles.bubbleImageBackground} />
      </TouchableOpacity>
      {locked && (
        <View pointerEvents="none" style={[styles.lockAnchor, { left: 14, width: bubble.size, height: bubble.size }]}>
          {canTry ? <TryBadge size={Math.round(bubble.size * 0.3)} /> : <LockBadge size={Math.round(bubble.size * 0.3)} />}
        </View>
      )}
      <View pointerEvents="none" style={[styles.lockAnchor, { left: 14, width: bubble.size, height: bubble.size }]}>
        <JourneyBadges mark={mark} size={bubble.size} />
      </View>
      <View style={styles.bubbleLabel}>
        <Text style={styles.bubbleText}>{bubble.label}</Text>
        <Text style={styles.bubbleHint}>{bubble.description}</Text>
      </View>
    </Animated.View>
  );
};

const CompactBubbleCard: React.FC<{
  bubble: BubbleConfig;
  locked: boolean;
  canTry: boolean;
  mark: JourneyMark;
  onPress: () => void;
  bubbleSize: number;
  cardWidth: number;
  cardHeight: number;
}> = ({ bubble, locked, canTry, mark, onPress, bubbleSize, cardWidth, cardHeight }) => (
  <TouchableOpacity
    style={[styles.compactCard, { width: cardWidth, height: cardHeight }]}
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={locked ? (canTry ? `${bubble.label}, try it once` : `${bubble.label}, locked`) : bubble.label}
    testID={`world-map-mode-${bubble.id}`}
    activeOpacity={0.88}
  >
    <View style={{ width: bubbleSize, height: bubbleSize }}>
      <View
        style={[
          styles.compactBubble,
          {
            width: bubbleSize,
            height: bubbleSize,
            borderRadius: bubbleSize / 2,
          },
        ]}
      >
        <BubbleArt bubble={bubble} size={bubbleSize} style={styles.compactBubbleImageBackground} />
      </View>
      {locked && (canTry
        ? <TryBadge size={Math.max(22, Math.round(bubbleSize * 0.36))} />
        : <LockBadge size={Math.max(22, Math.round(bubbleSize * 0.36))} />)}
      <JourneyBadges mark={mark} size={bubbleSize} />
    </View>
    <View style={styles.compactLabel}>
      <Text style={styles.compactBubbleTitle} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.85}>
        {bubble.label}
      </Text>
    </View>
  </TouchableOpacity>
);

export const WorldMapScreen: React.FC<BaseScreenProps<'WorldMap'>> = ({ navigation }) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const parentGate = useParentalGate();
  const useCompactLayout = Math.min(width, height) < 600;
  const [gridArea, setGridArea] = useState({ width: 0, height: 0 });
  // Until settings load, show no locks rather than flashing them for unlocked families.
  const [access, setAccess] = useState<AccessState>({ isPaid: true, legacyFreeAccess: true });
  const [progress, setProgress] = useState<Progress>(EMPTY_PROGRESS);
  const nextId = nextAdventure(progress, id => isActivityLocked(id, access));
  const pet = petStageFor(progress).emoji;
  const markFor = (id: ActivityId): JourneyMark => ({ done: (progress.wins[id] ?? 0) > 0, next: id === nextId, pet });
  const grid = getWorldMapGridLayout(
    gridArea.width || width - insets.left - insets.right - 24,
    gridArea.height || height - insets.top - insets.bottom - 72,
    BUBBLES.length, width > height,
  );
  // Large-screen map: bubbles are spread over a grid that fits the visible area, so every
  // activity is on screen without scrolling however many there are.
  const [floatArea, setFloatArea] = useState({ width: 0, height: 0 });
  const floating = useMemo(() => {
    const cols = Math.ceil(BUBBLES.length / 3);
    const rows = Math.ceil(BUBBLES.length / cols);
    const cellW = floatArea.width / cols;
    const cellH = floatArea.height / rows;
    const size = Math.max(90, Math.min(150, cellH - 84, cellW - 48));
    return BUBBLES.map((bubble, i) => {
      const row = Math.floor(i / cols);
      const inRow = Math.min(cols, BUBBLES.length - row * cols);
      const col = i % cols;
      const offset = ((cols - inRow) * cellW) / 2;
      return { ...bubble, size, top: row * cellH + 6, left: offset + col * cellW + (cellW - size - 28) / 2, right: undefined };
    });
  }, [floatArea.height, floatArea.width]);

  useEffect(() => {
    if (!isFocused) return;

    loadSettings().then(settings => {
      playBackgroundMusic(settings.bgMusicEnabled, 'home');
    });
    loadAccessSettings().then(settings => {
      setAccess({ isPaid: settings.isPaid, legacyFreeAccess: settings.legacyFreeAccess });
    });
    loadProgress().then(setProgress);
  }, [isFocused]);

  const handleBubblePress = async (bubble: BubbleConfig) => {
    // Re-check at tap time so a purchase or restore made elsewhere is respected.
    const latest = await loadAccessSettings();
    if (isActivityLocked(bubble.id, latest)) {
      setAccess({ isPaid: latest.isPaid, legacyFreeAccess: latest.legacyFreeAccess });
      // One free try of each locked game, so the child can see what it is before a
      // grown-up is asked. The purchase itself stays behind the parental gate.
      if (!canTryActivity(await loadProgress(), bubble.id)) {
        // Unlock options are for grown-ups (App Store Kids category, guideline 1.3).
        parentGate.ask(`${bubble.label} is locked. Grown-ups, please solve to see the unlock options:`, () => {
          navigation.navigate('Paywall', { lockedActivity: bubble.label });
        });
        return;
      }
      setProgress(await spendActivityTry(bubble.id));
    }

    if (bubble.target === 'BubblePop' || bubble.target === 'ColorDressUp' || bubble.target === 'AlphabetBingo'
      || bubble.target === 'HungryMonster' || bubble.target === 'MemoryCards' || bubble.target === 'AlphabetTrain'
      || bubble.target === 'StarCatcher' || bubble.target === 'EchoDrums' || bubble.target === 'LetterGarden') {
      navigation.navigate(bubble.target);
      return;
    }

    navigation.navigate(bubble.target, {});
  };

  return (
    <ImageBackground source={BACKGROUND} style={styles.background} resizeMode="cover" imageStyle={{ width: '100%', height: '100%' }}>
      <View style={styles.overlay} />
      <SafeAreaView style={styles.safeArea}>
        <View style={[styles.container, useCompactLayout && styles.containerCompact]}>
          {useCompactLayout ? (
            <>
              <View style={styles.phoneHeader} testID="world-map-header">
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Back to Lobby" testID="world-map-back"
                  onPress={() => navigation.popTo('Home')} style={styles.phoneBackButton}>
                  <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
                </TouchableOpacity>
                <View style={styles.phoneHeading}>
                  <Text style={styles.titleCompact}>World Map</Text>
                  <Text style={styles.subtitleCompact} numberOfLines={1} adjustsFontSizeToFit>Touch a bubble to play</Text>
                </View>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Sticker book" testID="world-map-stickers"
                  onPress={() => navigation.navigate('StickerBook')} style={styles.phoneBackButton}>
                  <Image source={STICKER_IMAGES.star} style={{ width: 32, height: 32 }} resizeMode="contain" accessible={false} />
                  <Text style={styles.petBadge} accessible={false}>{pet}</Text>
                </TouchableOpacity>
              </View>
              <View style={[styles.compactGrid, { gap: grid.gap }]} testID="world-map-grid"
                onLayout={({ nativeEvent: { layout } }) => setGridArea(previous =>
                  previous.width === layout.width && previous.height === layout.height ? previous : { width: layout.width, height: layout.height })}>
                {BUBBLES.map(bubble => (
                  <CompactBubbleCard key={bubble.id} bubble={bubble} locked={isActivityLocked(bubble.id, access)} canTry={canTryActivity(progress, bubble.id)} mark={markFor(bubble.id)} bubbleSize={grid.bubbleSize}
                    cardWidth={grid.cardWidth} cardHeight={grid.cardHeight} onPress={() => handleBubblePress(bubble)} />
                ))}
              </View>
            </>
          ) : (
            <>
              <Text style={styles.title}>World Map</Text>
              <Text style={styles.subtitle}>Touch any bubble to pick a lesson</Text>
              <View style={styles.tabletButtons}>
                <PrimaryButton label="Back to Lobby" onPress={() => navigation.popTo('Home')} size="small" variant="secondary" style={styles.backButton} />
                <PrimaryButton label={`Sticker Book ${pet}`} onPress={() => navigation.navigate('StickerBook')} size="small" variant="accent" style={styles.backButton} />
              </View>
              <ScrollView
                style={styles.mapContainer}
                contentContainerStyle={styles.mapScroll}
                horizontal
                showsHorizontalScrollIndicator={false}
                onLayout={e => setFloatArea({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height - spacing.sm })}
              >
                <View style={[styles.mapCanvas, { width: floatArea.width || width }]}>
                  {floatArea.width > 0 && floating.map(bubble => (
                    <FloatingBubble
                      key={bubble.id}
                      bubble={bubble}
                      locked={isActivityLocked(bubble.id, access)}
                      canTry={canTryActivity(progress, bubble.id)}
                      mark={markFor(bubble.id)}
                      onPress={() => handleBubblePress(bubble)}
                    />
                  ))}
                </View>
              </ScrollView>
            </>
          )}
        </View>
      </SafeAreaView>
      {parentGate.element}
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.32)',
  },
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  containerCompact: {
    paddingHorizontal: spacing.md,
    paddingTop: 4,
    paddingBottom: 8,
  },
  phoneHeader: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 8, height: 52, marginBottom: 8 },
  phoneHeading: { flex: 1, minWidth: 0, alignItems: 'center' },
  phoneBackButton: { width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(12, 35, 64, 0.5)' },
  phoneHeaderSpacer: { width: 44 },
  title: {
    ...typography.h2,
    color: '#FFF',
    fontWeight: '900',
    letterSpacing: 1,
    marginTop: spacing.xl,
    marginBottom: spacing.xs,
  },
  titleCompact: {
    fontSize: 24,
    lineHeight: 28,
    color: '#FFFFFF',
    fontWeight: '900',
  },
  subtitle: {
    ...typography.bodyLarge,
    color: 'rgba(255, 255, 255, 0.95)',
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  subtitleCompact: {
    fontSize: 12,
    lineHeight: 16,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  backButton: {
    marginBottom: spacing.lg,
  },
  backButtonCompact: {
    marginBottom: spacing.md,
  },
  mapContainer: {
    flex: 1,
    width: '100%',
  },
  mapScroll: {
    minWidth: '100%',
  },
  mapScrollCompact: {
    width: '100%',
    paddingBottom: spacing.xl,
  },
  mapCanvas: {
    width: 1240,
    height: '100%',
    marginTop: spacing.sm,
  },
  bubbleGroup: {
    position: 'absolute',
    alignItems: 'center',
  },
  bubble: {
    overflow: 'hidden',
    borderWidth: 5,
    borderColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 14,
    backgroundColor: 'transparent',
  },
  bubbleImageBackground: {
    width: '100%',
    height: '100%',
    justifyContent: 'flex-end',
    backgroundColor: 'transparent',
  },
  bubbleGlow: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'transparent',
  },
  petBadge: { position: 'absolute', right: -6, bottom: -6, fontSize: 16 },
  tabletButtons: { flexDirection: 'row', gap: 12 },
  doneBadge: {
    position: 'absolute', left: 0, top: 0, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#2ECC71', borderWidth: 2, borderColor: '#FFFFFF',
  },
  nextBadge: {
    position: 'absolute', right: -6, top: -10, alignItems: 'center',
    backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 6, paddingVertical: 2,
    borderWidth: 2, borderColor: '#FFD34D',
  },
  nextText: { fontSize: 10, fontWeight: '900', color: '#59417C' },
  lockAnchor: {
    position: 'absolute',
    top: 0,
  },
  bubbleLabel: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
  },
  bubbleText: {
    ...typography.label,
    color: '#FFFFFF',
    fontWeight: '900',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  bubbleHint: {
    ...typography.caption,
    color: 'rgba(255, 255, 255, 0.96)',
    textAlign: 'center',
    marginTop: 4,
    textShadowColor: 'rgba(0, 0, 0, 0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  compactGrid: {
    flex: 1,
    minHeight: 0,
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignContent: 'center',
  },
  compactCard: {
    paddingVertical: 6,
    paddingHorizontal: spacing.xs,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: 'rgba(12, 35, 64, 0.42)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  compactBubble: {
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  compactBubbleImageBackground: {
    width: '100%',
    height: '100%',
  },
  compactBubbleTitle: {
    ...typography.label,
    color: '#FFFFFF',
    fontWeight: '900',
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 16,
  },
  compactLabel: { height: 32, width: '100%', alignItems: 'center', justifyContent: 'center' },
  compactBubbleDescription: {
    ...typography.caption,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    marginTop: 4,
  },
});
