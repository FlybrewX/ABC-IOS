import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useReducedMotion } from 'react-native-reanimated';
import {
  playBackgroundMusic,
  playLetterSound,
  playScreenIntro,
  playSparkleSound,
  playWordSound,
  stopSound,
} from '../audio/audio';
import { cheerOnCorrect, playCheer } from '../audio/praise';
import { TodayLetterBadge, todaysLetter } from '../components/TodayLetterBadge';
import { PeekabooDoor } from '../components/PeekabooDoor';
import { GuideHand, HelpButton, useGuide } from '../components/GameGuide';
import { ALPHABET, ALPHABET_DATA } from '../data/letters';
import { LETTER_IMAGES } from '../data/letterImages';
import { BaseScreenProps } from '../navigation/types';
import { celebrateWin, recordLetter } from '../storage/progress';
import { loadSettings } from '../storage/settings';

const DOOR_STICKER = require('../../assets/images/stickers/sticker-door.png');
const DOOR_COUNT = 3;
const WIN_TARGET = 10;

type Phase = 'intro' | 'preview' | 'closing' | 'shuffle' | 'play' | 'found' | 'complete';
type Door = { letter: string; finish: number };
type Round = { id: number; letter: string; doors: Door[]; firstSwap: number };

const shuffle = <T,>(items: T[]): T[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const makeRound = (id: number, used: Set<string>, preferredLetter?: string): Round => {
  const fresh = ALPHABET.filter(letter => !used.has(letter));
  const pool = fresh.length ? fresh : ALPHABET;
  const preferred = preferredLetter?.toUpperCase();
  const letter = preferred && ALPHABET.includes(preferred)
    ? preferred
    : pool[Math.floor(Math.random() * pool.length)];
  const decoys = shuffle(ALPHABET.filter(item => item !== letter)).slice(0, DOOR_COUNT - 1);
  const doors = shuffle([letter, ...decoys]).map((value, finish) => ({ letter: value, finish }));
  const target = doors.findIndex(door => door.letter === letter);
  const firstSwap = target === 1 ? Math.floor(Math.random() * 2) : target === 0 ? 0 : 1;
  return { id, letter, doors, firstSwap };
};

const swapAdjacent = (round: Round, left: number): Round => {
  const doors = [...round.doors];
  [doors[left], doors[left + 1]] = [doors[left + 1], doors[left]];
  return { ...round, doors };
};

export const LetterPeekabooScreen: React.FC<BaseScreenProps<'LetterPeekaboo'>> = ({ navigation, route }) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const reducedMotion = useReducedMotion();
  const preferredLetter = route.params?.letter ?? todaysLetter();
  const [screenReader, setScreenReader] = useState(false);
  const [phase, setPhase] = useState<Phase>('intro');
  const [introDone, setIntroDone] = useState(0);
  const [round, setRound] = useState(() => makeRound(0, new Set(), preferredLetter));
  const [score, setScore] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [opened, setOpened] = useState<string[]>([]);
  const guide = useGuide(`${score}-${opened.length}`);
  const [focusedControl, setFocusedControl] = useState<'back' | 'hear' | 'map' | 'replay' | null>(null);
  const usedLetters = useRef(new Set<string>());
  const openedLetters = useRef(new Set<string>());
  const solved = useRef(false);
  const roundId = useRef(0);
  const introPlaying = useRef(false);
  const wordTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const clearPromptTimers = useCallback(() => {
    clearTimeout(wordTimer.current);
    clearTimeout(retryTimer.current);
  }, []);

  const playPrompt = useCallback((letter: string) => {
    if (!soundEnabled) return;
    clearPromptTimers();
    introPlaying.current = false;
    playLetterSound(letter, true);
    wordTimer.current = setTimeout(() => playWordSound(letter, true), 850);
  }, [clearPromptTimers, soundEnabled]);

  const startRound = useCallback((firstLetter?: string) => {
    clearPromptTimers();
    solved.current = false;
    openedLetters.current.clear();
    setOpened([]);
    roundId.current += 1;
    setRound(makeRound(roundId.current, usedLetters.current, firstLetter));
    setPhase('preview');
  }, [clearPromptTimers]);

  const resetGame = useCallback(() => {
    setScore(0);
    usedLetters.current.clear();
    startRound(preferredLetter);
  }, [preferredLetter, startRound]);

  useEffect(() => {
    // React Native Web always resolves the screen-reader query to true.
    if (Platform.OS === 'web') return;
    let active = true;
    AccessibilityInfo.isScreenReaderEnabled().then(value => {
      if (active) setScreenReader(value);
    });
    const subscription = AccessibilityInfo.addEventListener('screenReaderChanged', setScreenReader);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!isFocused) return;
    let active = true;
    setPhase('intro');

    loadSettings().then(settings => {
      if (!active) return;
      setSoundEnabled(settings.soundEnabled);
      playBackgroundMusic(settings.bgMusicEnabled, 'play');
      introPlaying.current = settings.soundEnabled;
      playScreenIntro('peekaboo', settings.soundEnabled, () => {
        if (!active) return;
        introPlaying.current = false;
        // If the intro ran past the shuffle, the first letter was never said: say it now.
        setIntroDone(n => n + 1);
      });
      resetGame();
    });

    return () => {
      active = false;
      introPlaying.current = false;
      clearPromptTimers();
      playBackgroundMusic(false, 'play');
      stopSound();
    };
  }, [clearPromptTimers, isFocused, resetGame]);

  const still = reducedMotion || screenReader;
  const { id: currentRound, firstSwap, letter: targetLetter } = round;
  useEffect(() => {
    if (!isFocused) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const later = (ms: number, work: () => void) => timers.push(setTimeout(work, ms));
    if (phase === 'preview') {
      later(1850, () => setPhase('closing'));
    } else if (phase === 'closing') {
      later(still ? 120 : 320, () => setPhase(still ? 'play' : 'shuffle'));
    } else if (phase === 'shuffle') {
      later(100, () => setRound(previous => swapAdjacent(previous, firstSwap)));
      later(660, () => setRound(previous => swapAdjacent(previous, 1 - firstSwap)));
      // After a few wins the doors mix one more time.
      if (score >= 4) {
        later(1220, () => setRound(previous => swapAdjacent(previous, firstSwap)));
        later(1780, () => setPhase('play'));
      } else {
        later(1220, () => setPhase('play'));
      }
    } else if (phase === 'found') {
      later(1900, () => {
        if (score === WIN_TARGET) {
          setPhase('complete');
          celebrateWin('peekaboo');
          playSparkleSound(soundEnabled);
          playCheer(soundEnabled, 300);
        } else {
          startRound();
        }
      });
    }
    return () => timers.forEach(timer => clearTimeout(timer));
  }, [currentRound, firstSwap, isFocused, phase, score, soundEnabled, startRound, still]);

  useEffect(() => {
    if (!isFocused || (phase !== 'preview' && phase !== 'play')) return;
    const timer = setTimeout(() => {
      if (!introPlaying.current) playPrompt(targetLetter);
    }, phase === 'preview' ? 160 : 300);
    return () => clearTimeout(timer);
  }, [currentRound, introDone, isFocused, phase, playPrompt, targetLetter]);

  const choose = (letter: string) => {
    if (phase !== 'play' || solved.current || openedLetters.current.has(letter)) return;
    clearPromptTimers();
    introPlaying.current = false;
    openedLetters.current.add(letter);
    setOpened([...openedLetters.current]);

    if (letter !== targetLetter) {
      playLetterSound('wrong', soundEnabled);
      retryTimer.current = setTimeout(() => playPrompt(targetLetter), 320);
      return;
    }

    solved.current = true;
    recordLetter(targetLetter);
    usedLetters.current.add(targetLetter);
    setScore(value => value + 1);
    setPhase('found');
    playLetterSound('correct', soundEnabled);
    playSparkleSound(soundEnabled);
    // "Peekaboo! ... Apple!"
    retryTimer.current = setTimeout(() => playWordSound(targetLetter, soundEnabled), 500);
    cheerOnCorrect(soundEnabled, 1450);
  };

  const lastOpened = opened[opened.length - 1];
  const instruction = phase === 'intro' || phase === 'preview' ? 'Watch the doors'
    : phase === 'closing' || phase === 'shuffle' ? (still ? 'Remember the door' : 'Follow the doors')
      : phase === 'found' ? 'You found ' + targetLetter + '!'
        : lastOpened ? 'Try another door' : 'Find ' + targetLetter;
  const clue = ALPHABET_DATA.find(item => item.char === targetLetter);
  const revealedTargetSlot = round.doors.findIndex(door => door.letter === targetLetter);
  const spokenInstruction = phase === 'preview' && screenReader
    ? targetLetter + ' is behind door ' + (revealedTargetSlot + 1)
    : phase === 'play' && lastOpened
      ? 'That was ' + lastOpened + '. Try another door for ' + targetLetter + '.'
      : instruction;

  useEffect(() => {
    if (isFocused && screenReader && Platform.OS === 'ios' && phase !== 'complete') {
      AccessibilityInfo.announceForAccessibility(spokenInstruction);
    }
  }, [isFocused, phase, screenReader, spokenInstruction]);

  const safeWidth = width - insets.left - insets.right;
  const safeHeight = height - insets.top - insets.bottom;
  const compact = safeHeight < 480 || safeWidth < 500;
  const sidePadding = safeWidth >= 850 ? 28 : 16;
  const contentWidth = Math.max(0, Math.min(safeWidth - sidePadding * 2, 1160));
  const sideBySide = width >= height && contentWidth >= 460;
  const mainGap = compact ? 18 : 36;
  const clueWidth = sideBySide
    ? Math.min(296, Math.max(150, Math.round(contentWidth * 0.29)))
    : Math.min(350, contentWidth);
  const stageWidth = sideBySide ? contentWidth - clueWidth - mainGap : contentWidth;
  const doorGap = compact ? 12 : 21;
  const heightLimit = sideBySide ? Math.round(Math.max(80, safeHeight - (compact ? 110 : 168)) / 1.43) : 162;
  const doorWidth = Math.max(36, Math.min(
    Math.floor((stageWidth - doorGap * (DOOR_COUNT - 1) - 8) / DOOR_COUNT),
    heightLimit,
    compact ? 156 : safeHeight >= 700 ? 260 : 192
  ));
  const doorHeight = Math.round(doorWidth * 1.43);
  const rowWidth = doorWidth * DOOR_COUNT + doorGap * (DOOR_COUNT - 1);
  const cluePictureSize = Math.min(compact ? 66 : safeHeight >= 700 ? 140 : 105, clueWidth - (compact ? 100 : 155));
  const cluePicture = LETTER_IMAGES[targetLetter];
  const complete = phase === 'complete';

  const body = (
    <View style={[
      styles.game, sideBySide && styles.gameSideBySide,
      { width: contentWidth, gap: sideBySide ? mainGap : 16 },
    ]}>
      <LinearGradient
        colors={['#FFFEF5', '#F9ECD2']}
        style={[styles.clue, compact && styles.clueCompact, { width: clueWidth }]}
        testID="peekaboo-clue"
      >
        <Text style={styles.clueLabel}>Letter clue</Text>
        <View style={styles.cluePair}>
          <Text style={[styles.clueLetter, compact && styles.clueLetterCompact]} testID="peekaboo-target-letter">{targetLetter}</Text>
          {cluePicture && (
            <View style={[styles.cluePicture, { width: cluePictureSize + 8, height: cluePictureSize + 8 }]}>
              <Image source={cluePicture} style={{ width: cluePictureSize, height: cluePictureSize }} resizeMode="contain" />
            </View>
          )}
        </View>
        <Text style={[styles.word, compact && styles.wordCompact]}>{clue?.word ?? targetLetter}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={soundEnabled ? 'Hear It' : 'Sound off'}
          accessibilityState={{ disabled: !soundEnabled }}
          disabled={!soundEnabled || complete}
          onFocus={() => setFocusedControl('hear')}
          onBlur={() => setFocusedControl(null)}
          onPress={() => playPrompt(targetLetter)}
          style={({ pressed }) => [
            styles.hear, pressed && styles.controlPressed, !soundEnabled && styles.hearMuted,
            focusedControl === 'hear' && styles.hearFocused,
          ]}
          testID="peekaboo-repeat"
        >
          <Ionicons name={soundEnabled ? 'volume-high' : 'volume-mute'} size={19} color="#FFFFFF" />
          <Text style={styles.hearText}>{soundEnabled ? 'Hear It' : 'Sound off'}</Text>
        </Pressable>
      </LinearGradient>

      <View style={[styles.stage, { width: stageWidth }]} testID="peekaboo-stage">
        <View style={[styles.instruction, compact && styles.instructionCompact]}>
          {phase === 'found' && <Ionicons name="star" size={compact ? 23 : 30} color="#B57629" />}
          <Text
            accessibilityLiveRegion="polite"
            accessibilityLabel={spokenInstruction}
            style={[styles.instructionText, compact && styles.instructionTextCompact]}
            testID="peekaboo-instruction"
          >
            {instruction}
          </Text>
        </View>
        <View style={[styles.stageFloor, { width: Math.min(stageWidth, rowWidth + 20) }]} pointerEvents="none">
          <LinearGradient colors={['#D0E9BC', '#E4EBBA']} style={StyleSheet.absoluteFill} />
        </View>
        <View style={{ width: rowWidth, height: doorHeight }} testID="peekaboo-doors">
          {round.doors.map((door, position) => {
            const picked = opened.includes(door.letter);
            const correct = picked && door.letter === targetLetter;
            return (
              <PeekabooDoor
                key={round.id + '-' + door.finish}
                letter={door.letter}
                picture={LETTER_IMAGES[door.letter]}
                finish={door.finish}
                position={position}
                revealed={phase === 'preview' || picked}
                previewTarget={phase === 'preview' && door.letter === targetLetter}
                feedback={correct ? 'correct' : picked ? 'retry' : null}
                disabled={phase !== 'play' || picked}
                still={still}
                width={doorWidth}
                height={doorHeight}
                gap={doorGap}
                onPress={() => choose(door.letter)}
              />
            );
          })}
          {(() => {
            const at = round.doors.findIndex(d => d.letter === targetLetter);
            return (
              <GuideHand
                from={at >= 0 ? { x: at * (doorWidth + doorGap) + doorWidth / 2, y: doorHeight * 0.62 } : null}
                visible={guide.show && phase === 'play' && !opened.includes(targetLetter)}
              />
            );
          })()}
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.screen} testID="peekaboo-screen">
      <LinearGradient colors={['#CDEFE3', '#EDF5DC', '#FFF4DA']} locations={[0, 0.65, 1]} style={StyleSheet.absoluteFill} />
      <View style={styles.sunlight} pointerEvents="none" />
      <View style={styles.leftHill} pointerEvents="none" />
      <View style={styles.rightHill} pointerEvents="none" />
      <SafeAreaView style={styles.safeArea}>
        <View
          style={[styles.playSurface, complete && styles.pausedSurface]}
          accessibilityElementsHidden={complete}
          importantForAccessibility={complete ? 'no-hide-descendants' : 'auto'}
          aria-hidden={complete || undefined}
          pointerEvents={complete ? 'none' : 'auto'}
        >
          <View style={[styles.header, compact && styles.headerCompact, { width: contentWidth }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back to Map"
              disabled={complete}
              onFocus={() => setFocusedControl('back')}
              onBlur={() => setFocusedControl(null)}
              onPress={() => navigation.goBack()}
              style={({ pressed }) => [styles.back, pressed && styles.controlPressed, focusedControl === 'back' && styles.backFocused]}
              testID="peekaboo-back"
            >
              <Ionicons name="arrow-back" size={20} color="#254841" />
              {!compact && <Text style={styles.backText}>Back</Text>}
            </Pressable>
            <HelpButton compact onPress={() => { playScreenIntro('peekaboo', soundEnabled); guide.replay(); }} />
            <Text
              accessibilityRole="header"
              numberOfLines={1}
              style={[styles.title, compact && styles.titleCompact]}
            >
              Letter Peekaboo
            </Text>
            <View
              style={styles.progress}
              accessibilityRole="progressbar"
              accessibilityLabel="Rounds won"
              accessibilityValue={{ min: 0, max: WIN_TARGET, now: score }}
              testID="peekaboo-progress"
            >
              {safeWidth >= 440 && (
                <View pointerEvents="none" style={styles.progressTrack} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
                  {Array.from({ length: WIN_TARGET }, (_, index) => (
                    <View key={index} style={[
                      styles.dot, compact && styles.dotCompact,
                      index < score && styles.dotFilled,
                    ]} />
                  ))}
                </View>
              )}
              <Text style={styles.progressCount}>{score}/{WIN_TARGET}</Text>
            </View>
          </View>

          {sideBySide ? (
            <View style={styles.body}>{body}</View>
          ) : (
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollBody}
              showsVerticalScrollIndicator={false}
            >
              {body}
            </ScrollView>
          )}
        </View>

        {complete && (
          <View style={[styles.winOverlay, compact && styles.winOverlayCompact]} accessibilityViewIsModal testID="peekaboo-win">
            <LinearGradient colors={['#FFFDF2', '#FFEBC7']} style={[styles.winCard, compact && styles.winCardCompact]}>
              <View style={styles.winIllustration} accessible={false} importantForAccessibility="no-hide-descendants">
                <Ionicons name="star" size={22} color="#D18C36" />
                <Image source={DOOR_STICKER} style={compact ? styles.winImageCompact : styles.winImage} resizeMode="contain" />
                <Ionicons name="star" size={22} color="#D18C36" />
              </View>
              <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[styles.winTitle, compact && styles.winTitleCompact]}>Peekaboo Complete!</Text>
              <Text style={[styles.winSubtitle, compact && styles.winSubtitleCompact]}>
                You found all {WIN_TARGET} hidden letters.
              </Text>
              <View style={styles.winActions}>
                <Pressable
                  accessibilityRole="button"
                  onFocus={() => setFocusedControl('map')}
                  onBlur={() => setFocusedControl(null)}
                  onPress={() => navigation.goBack()}
                  style={({ pressed }) => [
                    styles.winButton, styles.winBack,
                    focusedControl === 'map' && styles.winBackFocused,
                    pressed && styles.controlPressed,
                  ]}
                >
                  <Text style={[styles.winButtonText, styles.winBackText]}>Back to Map</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onFocus={() => setFocusedControl('replay')}
                  onBlur={() => setFocusedControl(null)}
                  onPress={resetGame}
                  style={({ pressed }) => [
                    styles.winButton, styles.replay,
                    focusedControl === 'replay' && styles.replayFocused,
                    pressed && styles.controlPressed,
                  ]}
                >
                  <Text style={styles.winButtonText}>Play Again</Text>
                </Pressable>
              </View>
            </LinearGradient>
          </View>
        )}
      </SafeAreaView>
      <TodayLetterBadge letter={phase === 'complete' ? null : targetLetter} />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, overflow: 'hidden', backgroundColor: '#EEF4DC' },
  safeArea: { flex: 1 },
  playSurface: { flex: 1, alignItems: 'center' },
  pausedSurface: { opacity: 0.36 },
  sunlight: { position: 'absolute', top: -148, right: -52, width: 339, height: 339, borderRadius: 170, backgroundColor: '#FFF7CE', opacity: 0.55 },
  leftHill: { position: 'absolute', bottom: -235, left: '-12%', width: '75%', height: 315, borderTopLeftRadius: 350, borderTopRightRadius: 510, backgroundColor: '#C8E4B9', opacity: 0.48 },
  rightHill: { position: 'absolute', bottom: -227, right: '-12%', width: '72%', height: 315, borderTopLeftRadius: 420, borderTopRightRadius: 480, backgroundColor: '#AED8B1', opacity: 0.36 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 74, paddingTop: 5 },
  headerCompact: { minHeight: 55, gap: 10, paddingTop: 2 },
  back: {
    minWidth: 44, minHeight: 44, paddingHorizontal: 10, borderRadius: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: '#FFFCED', borderWidth: 1, borderColor: '#C9DCC5',
  },
  backText: { color: '#254841', fontWeight: '800', fontSize: 16 },
  backFocused: { borderColor: '#245859' },
  controlPressed: { opacity: 0.8 },
  title: { flex: 1, color: '#254841', fontSize: 34, fontWeight: '900', letterSpacing: -1.2 },
  titleCompact: { fontSize: 23, letterSpacing: -0.7 },
  progress: {
    flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 9, paddingVertical: 8,
    borderRadius: 18, borderWidth: 1, borderColor: '#CEDDC4', backgroundColor: '#FCFCED',
  },
  progressTrack: { flexDirection: 'row', gap: 3 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#DDE8CE', borderWidth: 1, borderColor: '#C9DABB' },
  dotCompact: { width: 6, height: 6 },
  dotFilled: { backgroundColor: '#EAA643', borderColor: '#B77E2C' },
  progressCount: { color: '#345148', fontSize: 14, fontWeight: '900', fontVariant: ['tabular-nums'] },
  body: { flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center', paddingBottom: 10 },
  scroll: { flex: 1, width: '100%' },
  scrollBody: { alignItems: 'center', justifyContent: 'center', paddingTop: 12, paddingBottom: 22, flexGrow: 1 },
  game: { alignItems: 'center' },
  gameSideBySide: { flexDirection: 'row' },
  clue: {
    borderRadius: 24, borderWidth: 2, borderColor: '#EAD6AF', padding: 22, gap: 10,
    alignItems: 'center', backgroundColor: '#FFFCEF', shadowColor: '#6D7852',
    shadowRadius: 11, shadowOpacity: 0.14, shadowOffset: { width: 0, height: 6 }, elevation: 2,
  },
  clueCompact: { padding: 12, borderRadius: 19, gap: 4 },
  clueLabel: { color: '#63513D', fontSize: 15, fontWeight: '800' },
  cluePair: { width: '100%', alignItems: 'center', justifyContent: 'space-evenly', flexDirection: 'row' },
  clueLetter: {
    color: '#254841', fontSize: 96, lineHeight: 106, fontWeight: '900', includeFontPadding: false,
  },
  clueLetterCompact: { fontSize: 64, lineHeight: 70 },
  cluePicture: {
    alignItems: 'center', justifyContent: 'center', borderRadius: 60,
    backgroundColor: '#F7EAC6', borderWidth: 1, borderColor: '#F2E0B0',
  },
  word: { color: '#38483C', fontSize: 23, lineHeight: 28, fontWeight: '800', textAlign: 'center' },
  wordCompact: { fontSize: 18, lineHeight: 22 },
  hear: {
    alignSelf: 'stretch', minHeight: 44, borderRadius: 13, gap: 7,
    paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#2D6960', borderBottomWidth: 2, borderBottomColor: '#225048',
  },
  hearMuted: { backgroundColor: '#526B61', borderBottomColor: '#42574E' },
  hearFocused: { backgroundColor: '#194F47' },
  hearText: { color: '#FFFFFF', fontWeight: '900', fontSize: 16 },
  stage: { position: 'relative', alignItems: 'center', paddingBottom: 11, gap: 14 },
  instruction: {
    alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8,
    minHeight: 46, paddingHorizontal: 4, alignSelf: 'stretch',
  },
  instructionCompact: { minHeight: 35 },
  instructionText: {
    color: '#254841', fontSize: 34, lineHeight: 40, fontWeight: '900',
    letterSpacing: -0.85, textAlign: 'center',
  },
  instructionTextCompact: { fontSize: 25, lineHeight: 30, letterSpacing: -0.55 },
  stageFloor: {
    position: 'absolute', bottom: 1, height: 26, borderRadius: 44, overflow: 'hidden',
    borderWidth: 1, borderColor: '#C8D7A8',
  },
  winOverlay: {
    ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center',
    padding: 24, backgroundColor: '#26463D47',
  },
  winOverlayCompact: { padding: 12 },
  winCard: {
    alignItems: 'center', justifyContent: 'center', width: '100%', maxWidth: 460,
    padding: 23, gap: 8, borderRadius: 27, borderWidth: 2, borderColor: '#F0C477',
    shadowColor: '#244139', shadowRadius: 14, shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 6 }, elevation: 6,
  },
  winCardCompact: { maxWidth: 385, padding: 12, gap: 5 },
  winIllustration: { flexDirection: 'row', gap: 9, alignItems: 'center' },
  winImage: { width: 113, height: 113 },
  winImageCompact: { width: 69, height: 69 },
  winTitle: { color: '#254841', fontSize: 30, fontWeight: '900', textAlign: 'center' },
  winTitleCompact: { fontSize: 24 },
  winSubtitle: { color: '#514A38', fontSize: 17, fontWeight: '700', textAlign: 'center' },
  winSubtitleCompact: { fontSize: 15 },
  winActions: { flexDirection: 'row', alignSelf: 'stretch', gap: 9, marginTop: 7 },
  winButton: {
    flex: 1, minHeight: 44, paddingHorizontal: 8, paddingVertical: 6,
    alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderRadius: 13,
  },
  winButtonText: { color: '#FFFFFF', fontSize: 16, lineHeight: 22, fontWeight: '900', textAlign: 'center' },
  winBack: { backgroundColor: '#FFF9E9', borderColor: '#C6D4AF' },
  winBackText: { color: '#254841' },
  winBackFocused: { borderColor: '#245859' },
  replay: { backgroundColor: '#28594F', borderColor: '#28594F' },
  replayFocused: { borderColor: '#F2C667' },
});
