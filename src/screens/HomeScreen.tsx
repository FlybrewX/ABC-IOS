import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
  Image,
  ImageBackground,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  withSpring,
  cancelAnimation,
} from 'react-native-reanimated';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import { isPad } from '../utils/device';
import { PrimaryButton } from '../components/PrimaryButton';
import { playBackgroundMusic, getHomeBgPlayer, playLetterSound } from '../audio/audio';
import { loadSettings, saveSettings, AppSettings } from '../storage/settings';
import { loadAccessSettings } from '../storage/accessState';
import { useParentalGate } from '../components/ParentalGate';
import { loadProgress } from '../storage/progress';
import { DAILY_GOAL, EMPTY_PROGRESS, letterOfTheDay, petStageFor, playStreak, Progress, todayWinCount } from '../data/rewards';
import { STICKER_IMAGES } from '../data/stickerImages';
import { ICONS, PET_IMAGES } from '../data/iconImages';
import { LETTER_IMAGES } from '../data/letterImages';
import { hasFullAccess, PAID_UNLOCK_ENABLED, TOTAL_ACTIVITIES } from '../config/access';
import { NavigationProp } from '../navigation/types';

const DECO_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'];

interface HomeScreenProps {
  navigation: NavigationProp;
}

interface FloatingDecorationProps {
  text: string;
  delay?: number;
  initialX?: number;
  initialY?: number;
}

const FloatingDecoration = ({ text, delay = 0, initialX = 0, initialY = 0 }: FloatingDecorationProps) => {
  const translateY = useSharedValue(initialY);
  const rotate = useSharedValue(0);

  useEffect(() => {
    translateY.value = withRepeat(
      withSequence(
        withTiming(initialY - 40, { duration: 2500 + delay }),
        withTiming(initialY + 40, { duration: 2500 + delay })
      ),
      -1,
      true
    );
    rotate.value = withRepeat(
      withSequence(
        withTiming(-15, { duration: 1800 + delay }),
        withTiming(15, { duration: 1800 + delay })
      ),
      -1,
      true
    );
    return () => { cancelAnimation(translateY); cancelAnimation(rotate); };
  }, [delay, initialY, rotate, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { rotate: `${rotate.value}deg` }
    ],
    position: 'absolute',
    left: initialX,
    top: 0,
    opacity: 0.2,
  }));

  return (
    <Animated.Text style={[styles.decoText, animatedStyle]}>
      {text}
    </Animated.Text>
  );
};

export const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
  const parentGate = useParentalGate();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const safeHeight = height - insets.top - insets.bottom;
  const compactLandscape = width > height && safeHeight < 520;
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [bgMusicEnabled, setBgMusicEnabled] = useState(true);
  const [highlightedLetter, setHighlightedLetter] = useState<string | null>(null);
  const [currentPhrase, setCurrentPhrase] = useState<string>("Tap the island map to explore!");
  const isFocused = useIsFocused();
  const titleScale = useSharedValue(0.95);
  const beatScale = useSharedValue(1);
  const cardRotate = useSharedValue(0);
  const showTrial = PAID_UNLOCK_ENABLED && settings !== null && !hasFullAccess(settings);
  const bodyHeight = safeHeight - 68;
  const heroSize = Math.max(80, Math.min(180, bodyHeight - 110));
  const songSize = Math.max(44, Math.min(80, bodyHeight - (showTrial ? 180 : 150)));
  const decorationPositions = useMemo(() => DECO_LETTERS.slice(0, 8).map(text => ({
    text, x: Math.random(), y: Math.random(), delay: Math.random() * 2000,
  })), []);

  const [progress, setProgress] = useState<Progress>(EMPTY_PROGRESS);
  const todayLetter = letterOfTheDay(new Date());
  const childName = progress.childName
    ? progress.childName.charAt(0) + progress.childName.slice(1).toLowerCase()
    : '';

  useEffect(() => {
    if (isFocused) loadProgress().then(setProgress);
  }, [isFocused]);

  useEffect(() => {
    if (isFocused) {
      loadAccessSettings().then(s => {
        setSettings(s);
        setBgMusicEnabled(s.bgMusicEnabled);
      });
    }
  }, [isFocused]);

  // Precise rhythmic timings based on (0:09, 0:18, 0:27, 0:37, 0:46, 0:54, 1:03)
  const letterTimings = useMemo(() => ({
    'A': 9000, 'B': 11250, 'C': 13500, 'D': 15750,
    'E': 18000, 'F': 20250, 'G': 22500, 'H': 24750,
    'I': 27000, 'J': 29500, 'K': 32000, 'L': 34500,
    'M': 37000, 'N': 39250, 'O': 41500, 'P': 43750,
    'Q': 46000, 'R': 48000, 'S': 50000, 'T': 52000,
    'U': 54000, 'V': 56250, 'W': 58500, 'X': 60750,
    'Y': 63000, 'Z': 65500
  } as { [key: string]: number }), []);

  const phrases = useMemo(() => [
    { time: 0, text: "Ready to sing?" },
    { time: 9000, text: "A is for Apple" },
    { time: 11250, text: "B is for Ball" },
    { time: 13500, text: "C is for Cat" },
    { time: 15750, text: "D is for Doll" },
    { time: 18000, text: "E is for Egg" },
    { time: 20250, text: "F is for Fish" },
    { time: 22500, text: "G is for Goat" },
    { time: 24750, text: "H is for Hat" },
    { time: 27000, text: "I is for Ice Cream" },
    { time: 29500, text: "J is for Jump" },
    { time: 32000, text: "K is for Kite" },
    { time: 34500, text: "L is for Lamp" },
    { time: 37000, text: "M is for Moon" },
    { time: 39250, text: "N is for Net" },
    { time: 41500, text: "O is for Owl" },
    { time: 43750, text: "P is for Pet" },
    { time: 46000, text: "Q is for Queen" },
    { time: 48000, text: "R is for Rain" },
    { time: 50000, text: "S is for Sun" },
    { time: 52000, text: "T is for Train" },
    { time: 54000, text: "U is for Umbrella" },
    { time: 56250, text: "V is for Van" },
    { time: 58500, text: "W is for Whale" },
    { time: 60750, text: "X is for Xylophone" },
    { time: 63000, text: "Y is for Yo-Yo" },
    { time: 65500, text: "Z is for Zebra" },
    { time: 70000, text: "Now you know your ABC" },
    { time: 75000, text: "Sing again with me!" }
  ], []);

  useEffect(() => {
    titleScale.value = withRepeat(
      withSpring(1.05, { damping: 2, stiffness: 80 }),
      -1,
      true
    );

    // Heartbeat pulse synchronized with estimated tempo (~100 BPM)
    beatScale.value = withRepeat(
      withSequence(
        withTiming(1.1, { duration: 150 }),
        withTiming(1, { duration: 450 })
      ),
      -1,
      true
    );

    cardRotate.value = withRepeat(
      withSequence(
        withTiming(-5, { duration: 2000 }),
        withTiming(5, { duration: 2000 })
      ),
      -1,
      true
    );

    let subscription: { remove: () => void } | null = null;

    const startSingAlong = async () => {
      if (!isFocused || !bgMusicEnabled) return;

      await playBackgroundMusic(true, 'home', true);
      const player = getHomeBgPlayer();

      if (player) {
        subscription = player.addListener('playbackStatusUpdate', (status) => {
          if (!status.isLoaded) return;

          const currentTime = status.currentTime * 1000;

          // Find current phrase
          let currentP = phrases[0].text;
          for (let i = phrases.length - 1; i >= 0; i--) {
            if (currentTime >= phrases[i].time) {
              currentP = phrases[i].text;
              break;
            }
          }
          setCurrentPhrase(currentP);

          // Find current letter
          let currentL: string | null = null;
          const alphabetArr = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
          for (let i = alphabetArr.length - 1; i >= 0; i--) {
            const letter = alphabetArr[i];
            if (currentTime >= letterTimings[letter]) {
              currentL = letter;
              break;
            }
          }
          setHighlightedLetter(currentL);
        });
      }
    };

    if (bgMusicEnabled && isFocused && settings !== null) {
      startSingAlong();
    } else {
      setHighlightedLetter(null);
      setCurrentPhrase("Tap the island map to explore!");
      if (!bgMusicEnabled) playBackgroundMusic(false, 'home');
    }

    return () => {
      subscription?.remove();
      cancelAnimation(titleScale);
      cancelAnimation(beatScale);
      cancelAnimation(cardRotate);
    };
  }, [bgMusicEnabled, isFocused, settings, phrases, letterTimings]);

  const toggleMusic = async () => {
    const settings = await loadSettings();
    const newValue = !settings.bgMusicEnabled;
    const updatedSettings = { ...settings, bgMusicEnabled: newValue };
    await saveSettings(updatedSettings);
    setBgMusicEnabled(newValue);
    playBackgroundMusic(newValue, 'home');
  };

  const handleSettingsPress = () => {
    parentGate.ask('Please solve to open settings:', () => {
      navigation.navigate('Settings', { initialTab: 'game' });
    });
  };

  const handleProgressPress = () => {
    parentGate.ask("Please solve to see your child's progress:", () => {
      navigation.navigate('Settings', { initialTab: 'progress' });
    });
  };

  const handleUpgradePress = () => {
    if (!PAID_UNLOCK_ENABLED) return;
    parentGate.ask('Please solve to see the unlock options:', () => {
      navigation.navigate('Paywall');
    });
  };

  const animatedTitleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: titleScale.value * beatScale.value }],
  }));

  const animatedCardStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${cardRotate.value}deg` },
      { scale: beatScale.value }
    ],
  }));

  // Generate fewer random decorations to reduce startup load
  const decorations = decorationPositions.map(({ text, x, y, delay }, i) => (
    <FloatingDecoration
      key={i}
      text={text}
      initialX={x * (width - 40)}
      initialY={y * (height - 40)}
      delay={delay}
    />
  ));

  const homeContent = (
    <>
      <View style={[styles.hero, compactLandscape && styles.heroLandscape]} testID="home-hero">
        <Animated.View style={[styles.header, compactLandscape && styles.headerLandscape, animatedTitleStyle]}>
          <Text style={[styles.title, compactLandscape && styles.titleLandscape]}>ABC</Text>
          <Text style={[styles.titleSmall, compactLandscape && styles.titleSmallLandscape]}>TOUCH & MOVE</Text>
          <View style={styles.titleUnderline} />
        </Animated.View>
        <Animated.View style={[styles.characterCard, compactLandscape && { width: heroSize, height: heroSize, marginVertical: 8 }, animatedCardStyle]}>
          <Image source={require('../../assets/icon.png')}
            style={[styles.appIcon, compactLandscape && { width: heroSize, height: heroSize }]} resizeMode="contain" accessible={false} />
        </Animated.View>
      </View>
      <View style={[styles.homeActions, compactLandscape && styles.homeActionsLandscape]}>
        <View style={[styles.mapEntryContainer, compactLandscape && styles.mapEntryLandscape]} testID="home-map-entry">
          <PrimaryButton label="World Map" onPress={() => navigation.navigate('WorldMap')}
            size={isPad ? 'large' : 'small'} variant="primary"
            style={[styles.mainButton, compactLandscape && styles.mainButtonLandscape]} glow />
          <Text style={[styles.mapHint, compactLandscape && styles.mapHintLandscape]} numberOfLines={2}>
            {childName ? `Hi, ${childName}! Tap the map for an adventure.` : 'Tap the island map to explore every learning adventure.'}
          </Text>
          {showTrial && settings && (
            <TouchableOpacity style={[styles.trialBadge, compactLandscape && styles.trialBadgeLandscape]}
              onPress={handleUpgradePress} activeOpacity={0.7} accessibilityRole="button">
              <View style={styles.trialRow}>
                <Text style={styles.trialInfo} numberOfLines={1} adjustsFontSizeToFit>
                  Grown-ups: unlock all {TOTAL_ACTIVITIES} games
                </Text>
                <Image source={ICONS.unlock} style={styles.trialIcon} resizeMode="contain" accessible={false} />
              </View>
            </TouchableOpacity>
          )}
        </View>
        {bgMusicEnabled && (
          <View style={[styles.singAlongWrapper, compactLandscape && styles.singAlongLandscape]} testID="home-sing-along">
            <View style={styles.transcriptRow}>
              <Image source={ICONS.note1} style={[styles.transcriptNote, compactLandscape && styles.transcriptNoteLandscape]} resizeMode="contain" accessible={false} />
              <Text style={[styles.transcriptText, styles.transcriptShrink, compactLandscape && styles.transcriptLandscape]}
                numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.85}>{currentPhrase}</Text>
              <Image source={ICONS.note2} style={[styles.transcriptNote, compactLandscape && styles.transcriptNoteLandscape]} resizeMode="contain" accessible={false} />
            </View>
            <View style={[styles.singAlongContainer, compactLandscape && { width: songSize, height: songSize, borderRadius: songSize / 2 }]}>
              <Image
                source={(highlightedLetter && LETTER_IMAGES[highlightedLetter]) || ICONS.sing}
                style={[styles.singAlongImage, compactLandscape && styles.singAlongImageLandscape]}
                resizeMode="contain"
                accessible={false}
              />
              <Text style={[styles.singAlongText, compactLandscape && styles.singAlongTextLandscape]}>{highlightedLetter || ''}</Text>
            </View>
          </View>
        )}
      </View>
    </>
  );

  return (
    <ImageBackground
      source={require('../../assets/images/background.png')}
      style={styles.container}
      resizeMode="cover"
      imageStyle={{ width: '100%', height: '100%' }}
    >
      <View style={styles.overlay} />
      {decorations}

      <SafeAreaView style={styles.safeArea}>
        {compactLandscape ? (
          <View style={[styles.content, styles.contentLandscape]} testID="home-content">{homeContent}</View>
        ) : (
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} testID="home-scroll">{homeContent}</ScrollView>
        )}
        <View style={[styles.topLeftContainer, { top: insets.top + 8, left: insets.left + 16 }]}>
          <TouchableOpacity
            style={[styles.settingsIconBtn, compactLandscape && styles.settingsIconBtnLandscape]}
            onPress={() => navigation.navigate('StickerBook')}
            accessibilityRole="button" accessibilityLabel="Sticker book and pet" testID="home-stickers"
          >
            <Image source={STICKER_IMAGES.star} style={styles.stickerBookIcon} resizeMode="contain" accessible={false} />
            <Image source={PET_IMAGES[petStageFor(progress).level]} style={styles.petBadge} resizeMode="contain" accessible={false} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.letterOfDay, compactLandscape && styles.letterOfDayLandscape]}
            onPress={() => playLetterSound(todayLetter, settings?.soundEnabled ?? true)}
            accessibilityRole="button" accessibilityLabel={`Letter of the day, ${todayLetter}. Tap to hear it.`} testID="home-letter-of-day"
          >
            <Text style={styles.letterOfDayLabel}>TODAY</Text>
            <Text style={styles.letterOfDayLetter}>{todayLetter}{todayLetter.toLowerCase()}</Text>
          </TouchableOpacity>
          <DailyGoal progress={progress} compact={compactLandscape} onPress={() => navigation.navigate('WorldMap')} />
        </View>
        <View style={[styles.topButtonsContainer, { top: insets.top + 8, right: insets.right + 16 }]}>
          <TouchableOpacity
            style={[styles.settingsIconBtn, compactLandscape && styles.settingsIconBtnLandscape]}
            onPress={toggleMusic}
            accessibilityRole="button" accessibilityLabel={bgMusicEnabled ? 'Music On. Turn music off' : 'Music Off. Turn music on'} testID="home-music"
          >
            <Image source={bgMusicEnabled ? ICONS.musicOn : ICONS.musicOff} style={styles.settingsIcon} resizeMode="contain" accessible={false} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.settingsIconBtn, compactLandscape && styles.settingsIconBtnLandscape]}
            onPress={handleProgressPress}
            accessibilityRole="button" accessibilityLabel="Your child's progress, for grown-ups" testID="home-progress"
          >
            <Image source={ICONS.progress} style={styles.settingsIcon} resizeMode="contain" accessible={false} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.settingsIconBtn, compactLandscape && styles.settingsIconBtnLandscape]}
            onPress={handleSettingsPress}
            accessibilityRole="button" accessibilityLabel="Parent settings" testID="home-settings"
          >
            <Image source={ICONS.settings} style={styles.settingsIcon} resizeMode="contain" accessible={false} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
      {parentGate.element}
    </ImageBackground>
  );
};

// Three stars that fill with today's finished games, plus a days-in-a-row flame.
const DailyGoal: React.FC<{ progress: Progress; compact: boolean; onPress: () => void }> = ({ progress, compact, onPress }) => {
  const now = new Date();
  const done = Math.min(DAILY_GOAL, todayWinCount(progress, now));
  const streak = playStreak(progress, now);
  return (
    <TouchableOpacity
      style={[styles.dailyGoal, compact && styles.dailyGoalCompact]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Today's goal: ${done} of ${DAILY_GOAL} games. ${streak > 1 ? `${streak} days in a row.` : ''} Tap to play.`}
      testID="home-daily-goal"
    >
      <Text style={styles.letterOfDayLabel}>{done >= DAILY_GOAL ? 'DONE!' : 'GOAL'}</Text>
      <View style={styles.dailyStars}>
        {Array.from({ length: DAILY_GOAL }, (_, i) => (
          <Image key={i} source={i < done ? ICONS.goalStarOn : ICONS.goalStarOff} style={styles.dailyStar} resizeMode="contain" accessible={false} />
        ))}
      </View>
      {streak > 1 && (
        <View style={styles.dailyStreakRow}>
          <Image source={ICONS.streakFlame} style={styles.dailyFlame} resizeMode="contain" accessible={false} />
          <Text style={styles.dailyStreak}>{streak}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  dailyGoal: {
    alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 18, paddingHorizontal: 10, paddingVertical: 4,
    borderWidth: 2, borderColor: '#FFE08A', minHeight: 44, justifyContent: 'center',
  },
  dailyGoalCompact: { paddingHorizontal: 8, paddingVertical: 2 },
  dailyStars: { flexDirection: 'row', gap: 1 },
  dailyStar: { width: 18, height: 18 },
  dailyStreakRow: { flexDirection: 'row', alignItems: 'center' },
  dailyFlame: { width: 15, height: 15 },
  dailyStreak: { fontSize: 12, fontWeight: '900', color: '#E06A2B' },
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 182, 193, 0.4)', // Tint to match theme
  },
  safeArea: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: isPad ? spacing.xl : spacing.lg,
    paddingVertical: isPad ? spacing.xxl : 0, // Zero padding on phone
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentLandscape: { flex: 1, flexDirection: 'row', paddingTop: 52, paddingBottom: 16, paddingHorizontal: 24, gap: 20 },
  hero: { alignItems: 'center' },
  heroLandscape: { flex: 0.9, minWidth: 0, justifyContent: 'center' },
  homeActions: { width: '100%', alignItems: 'center' },
  homeActionsLandscape: { flex: 1.1, width: undefined, minWidth: 0, justifyContent: 'center', gap: 8 },
  headerLandscape: { marginTop: 0, marginBottom: 0 },
  titleLandscape: { fontSize: 44, lineHeight: 46 },
  titleSmallLandscape: { fontSize: 14, lineHeight: 20, marginTop: 0 },
  mapEntryLandscape: { width: '100%', marginVertical: 0, gap: 6 },
  mainButtonLandscape: { width: '100%', maxWidth: 270, height: 56, minHeight: 56, paddingHorizontal: 16 },
  mapHintLandscape: { fontSize: 12, lineHeight: 16, marginTop: 0, maxWidth: 270 },
  trialBadgeLandscape: { marginTop: 0, paddingVertical: 3 },
  singAlongLandscape: { marginTop: 0 },
  transcriptLandscape: { fontSize: 14, lineHeight: 18, marginBottom: 4 },
  singAlongImageLandscape: { width: 24, height: 24, marginBottom: 0 },
  transcriptNoteLandscape: { width: 16, height: 16 },
  singAlongTextLandscape: { fontSize: 24, lineHeight: 27 },
  settingsIconBtnLandscape: { width: 44, height: 44, marginLeft: 0 },
  letterOfDay: {
    marginLeft: 10, paddingHorizontal: 12, height: 56, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.92)', borderWidth: 2, borderColor: '#FFD34D',
  },
  letterOfDayLandscape: { height: 44, paddingHorizontal: 10 },
  letterOfDayLabel: { fontSize: 9, fontWeight: '900', color: '#B07A00', letterSpacing: 1 },
  letterOfDayLetter: { fontSize: 20, lineHeight: 24, fontWeight: '900', color: '#59417C' },
  decoText: {
    fontSize: isPad ? 32 : 24,
    fontWeight: '900',
    color: '#FFF',
  },
  header: {
    alignItems: 'center',
    marginTop: isPad ? spacing.xl : spacing.md,
    marginBottom: isPad ? spacing.lg : 2,
  },
  title: {
    ...typography.h1,
    fontSize: isPad ? 80 : 44,
    color: colors.surface,
    fontWeight: '900',
    lineHeight: isPad ? 80 : 44,
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 10,
    textAlign: 'center',
  },
  titleSmall: {
    ...typography.h2,
    color: colors.surface,
    fontWeight: '700',
    marginTop: isPad ? -10 : -2,
    letterSpacing: 2,
    fontSize: isPad ? 24 : 14,
    textAlign: 'center',
  },
  titleUnderline: {
    width: isPad ? 60 : 30,
    height: isPad ? 6 : 3,
    backgroundColor: colors.accent,
    borderRadius: 3,
    marginTop: isPad ? 10 : 4,
    marginBottom: isPad ? 10 : 4,
    alignSelf: 'center',
  },
  subtitle: {
    ...typography.bodyLarge,
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
    fontWeight: '600',
    fontSize: isPad ? 18 : 10, // Reduced from 12
  },
  characterCard: {
    width: isPad ? 160 : 80,
    height: isPad ? 160 : 80,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: isPad ? spacing.xl : spacing.md,
  },
  appIcon: {
    width: isPad ? 160 : 80,
    height: isPad ? 160 : 80,
  },
  mapEntryContainer: {
    width: isPad ? 320 : '100%',
    gap: spacing.sm,
    marginVertical: isPad ? spacing.xl : spacing.md, // Increased from 4
    alignItems: 'center',
  },
  trialBadge: {
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 15,
    marginTop: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  trialInfo: {
    ...typography.label,
    color: '#FFF',
    fontWeight: '800',
    fontSize: isPad ? 12 : 10,
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  mainButton: {
    width: isPad ? 300 : 140, // Fixed smaller width on phone
    height: isPad ? 70 : 40, // Minimum touch target size
    borderRadius: isPad ? 20 : 20,
    borderBottomWidth: isPad ? 6 : 4,
    borderBottomColor: 'rgba(0,0,0,0.2)',
    paddingVertical: 0,
  },
  mapHint: {
    ...typography.caption,
    textAlign: 'center',
    color: '#FFF',
    marginTop: spacing.xs,
    maxWidth: isPad ? 300 : 220,
  },
  stickerBookIcon: { width: '72%', height: '72%' },
  petBadge: { position: 'absolute', right: -8, bottom: -8, width: 26, height: 26 },
  topLeftContainer: { position: 'absolute', flexDirection: 'row', alignItems: 'center', zIndex: 100 },
  topButtonsContainer: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? (isPad ? 50 : 36) : 20,
    right: 20,
    flexDirection: 'row',
    zIndex: 100,
    gap: 8,
  },
  settingsIconBtn: {
    width: isPad ? 60 : 44,
    height: isPad ? 60 : 44,
    borderRadius: isPad ? 30 : 22,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.6)',
    marginLeft: 8,
  },
  settingsIcon: { width: isPad ? 38 : 28, height: isPad ? 38 : 28 },
  singAlongWrapper: {
    alignItems: 'center',
    width: '100%',
    marginTop: isPad ? spacing.md : 10,
  },
  transcriptText: {
    ...typography.h3,
    color: '#FFF',
    fontWeight: '800',
    marginBottom: isPad ? spacing.sm : 2,
    fontSize: isPad ? 22 : 12,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  singAlongContainer: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    width: isPad ? 120 : 60, // Reduced from 70
    height: isPad ? 120 : 60, // Reduced from 70
    borderRadius: isPad ? 60 : 30,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: isPad ? 4 : 2,
    borderColor: colors.accent,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },
  singAlongImage: {
    width: isPad ? 44 : 22,
    height: isPad ? 44 : 22,
    marginBottom: isPad ? 0 : -1,
  },
  transcriptRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, maxWidth: '100%' },
  transcriptShrink: { flexShrink: 1 },
  transcriptNote: { width: isPad ? 26 : 16, height: isPad ? 26 : 16, marginBottom: isPad ? spacing.sm : 2 },
  trialRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  trialIcon: { width: isPad ? 16 : 14, height: isPad ? 16 : 14 },
  singAlongText: {
    fontSize: isPad ? 45 : 24, // Reduced from 28
    fontWeight: '900',
    color: colors.primary,
  },
  infoBox: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20,
    paddingHorizontal: isPad ? spacing.xl : spacing.sm,
    paddingVertical: isPad ? spacing.lg : 4, // Tighter
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: isPad ? spacing.md : 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    marginTop: isPad ? spacing.xl : 8, // Tighter
    marginBottom: 20, // Keep away from screen bottom
  },
  infoDivider: {
    width: 2,
    height: 2,
    borderRadius: 1,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  infoText: {
    ...typography.label,
    color: '#FFF',
    fontWeight: '700',
    fontSize: isPad ? 12 : 8, // Reduced from 9
  },
});
