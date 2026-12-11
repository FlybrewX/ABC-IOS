import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ImageBackground,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { ICONS } from '../data/iconImages';
import Svg, { Line, Circle } from 'react-native-svg';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  playAlphabetSong,
  playBackgroundMusic,
  playLetterSound,
  playScreenIntro,
  playWordSound,
  stopAlphabetSong,
  stopSound,
  getAlphabetSongPlayer,
} from '../audio/audio';
import { DraggableLetter } from '../components/DraggableLetter';
import { PrimaryButton } from '../components/PrimaryButton';
import { ALPHABET, ALPHABET_DATA } from '../data/letters';
import { LETTER_IMAGES, LETTER_IMAGE_KEYS } from '../data/letterImages';
import { loadSettings, AppSettings } from '../storage/settings';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { getIsCompactLandscape, isPad } from '../utils/device';
import { BaseScreenProps } from '../navigation/types';
import { celebrateWin, recordLetter } from '../storage/progress';
import { cheerOnCorrect } from '../audio/praise';
import { TodayLetterBadge, todaysLetter } from '../components/TodayLetterBadge';
import { GameBackButton, ScoreBadge } from '../components/GameChrome';
import { HelpButton, useGuide } from '../components/GameGuide';
import { Confetti } from '../components/WinCelebration';

const IMAGE_LETTERS = LETTER_IMAGE_KEYS;
const TOTAL_IMAGE_LETTERS = IMAGE_LETTERS.length;

const WIN_LETTER_TIMINGS: Record<string, number> = {
  A: 500, B: 1200, C: 1900, D: 2600, E: 3300, F: 4000, G: 4700,
  H: 5200, I: 5700, J: 6200, K: 6700, L: 7200, M: 7600, N: 8000, O: 8400, P: 8800,
  Q: 9400, R: 10200, S: 11000, T: 11800, U: 12600, V: 13400,
  W: 14400, X: 15400, Y: 16400, Z: 17400,
};

interface LetterChoice {
  id: string;
  letter: string;
}

type Rect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

const shuffle = <T,>(items: T[]): T[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const isInsideRect = (rect: Rect | null, x: number, y: number) => {
  if (!rect) return false;
  return x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;
};

const AnimatedLine = Animated.createAnimatedComponent(Line);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export const ImageModeScreen: React.FC<BaseScreenProps<'ImageMode'>> = ({ navigation, route }) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const fallbackLetter = IMAGE_LETTERS[0] ?? 'A';
  const isFocused = useIsFocused();
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const soundEnabled = settings?.soundEnabled ?? true;
  const [currentLetter, setCurrentLetter] = useState(fallbackLetter);
  const [lettersPool, setLettersPool] = useState<LetterChoice[]>([]);
  const [dropLayout, setDropLayout] = useState<Rect | null>(null);
  const [isRoundLocked, setIsRoundLocked] = useState(false);
  const [lastInteraction, setLastInteraction] = useState(Date.now());
  const [usedLetters, setUsedLetters] = useState<string[]>([]);
  const [matches, setMatches] = useState(0);
  const [isWinning, setIsWinning] = useState(false);
  const [introReady, setIntroReady] = useState(false);
  const [highlightedLetter, setHighlightedLetter] = useState<string | null>(null);
  const [showPlayAgainButton, setShowPlayAgainButton] = useState(false);
  const [activeChoiceCount, setActiveChoiceCount] = useState(2);
  const [isDraggingLetter, setIsDraggingLetter] = useState(false);
  const [isDropTargetActive, setIsDropTargetActive] = useState(false);
  const [activeLetterId, setActiveLetterId] = useState<string | null>(null);
  const [lettersRowLayout, setLettersRowLayout] = useState<Rect | null>(null);

  const lineStartX = useSharedValue(0);
  const lineStartY = useSharedValue(0);
  const lineEndX = useSharedValue(0);
  const lineEndY = useSharedValue(0);
  const lineVisible = useSharedValue(0);

  const dropZoneRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const lettersRowRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const choiceIdRef = useRef(0);
  const successTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const promptTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const winScale = useSharedValue(0);
  const winJump = useSharedValue(0);
  const wordPulse = useSharedValue(1);
  const imageFloatY = useSharedValue(0);
  const imageScale = useSharedValue(1);
  const dropZoneProgress = useSharedValue(0);
  const fingerProgress = useSharedValue(0);
  const fingerOpacity = useSharedValue(0);
  const lettersToWin = Math.max(TOTAL_IMAGE_LETTERS - matches, 0);
  const guide = useGuide(`${matches}-${isDraggingLetter}`);
  const showFingerGuide = (matches === 0 || guide.show) && !isRoundLocked && !isDraggingLetter && !isWinning && lettersPool.length > 0;
  const isCompactLandscape = getIsCompactLandscape(width, height);

  const availableHeight = height - insets.top - insets.bottom;
  const letterSize = useMemo(
    () => (
      isCompactLandscape
        ? Math.min(66, Math.max(44, Math.floor(width * 0.11)), Math.floor(availableHeight * 0.16))
        : Math.min(isPad ? 96 : 70, Math.max(52, Math.floor(width * 0.14)))
    ),
    [availableHeight, isCompactLandscape, width]
  );
  const imageSize = useMemo(
    () => (
      isCompactLandscape
        ? Math.max(64, Math.min(availableHeight * 0.24, width * 0.22, 132))
        : Math.min(availableHeight * 0.24, width * 0.38, isPad ? 300 : 160)
    ),
    [availableHeight, isCompactLandscape, width]
  );
  const dropZoneHeight = isCompactLandscape
    ? Math.round(Math.max(56, Math.min(100, availableHeight * 0.17)))
    : isPad ? 160 : 96;
  const dropZoneWidth = isCompactLandscape
    ? Math.min(width * 0.65, 380)
    : Math.min(width * 0.85, isPad ? 600 : 500);
  const sectionGap = isCompactLandscape ? spacing.sm : isPad ? 36 : spacing.sm;
  const currentWord = useMemo(
    () => ALPHABET_DATA.find(entry => entry.char === currentLetter)?.word ?? '',
    [currentLetter]
  );
  const wordHint = currentWord.length > 1 ? currentWord.slice(1) : currentWord;
  const currentImage = useMemo(() => LETTER_IMAGES[currentLetter], [currentLetter]);

  const animatedHintStyle = useAnimatedStyle(() => ({
    transform: [{ scale: wordPulse.value }],
  }));

  const animatedImageStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: imageFloatY.value }, { scale: imageScale.value }],
  }));

  const fingerTravelDistance = useMemo(() => {
    if (!dropLayout || !lettersRowLayout) return 120;
    const startY = lettersRowLayout.y;
    const endY = dropLayout.y + dropLayout.height / 2;
    return Math.max(60, startY - endY);
  }, [dropLayout, lettersRowLayout]);

  const animatedFingerStyle = useAnimatedStyle(() => ({
    opacity: fingerOpacity.value,
    transform: [
      { translateY: -fingerProgress.value * fingerTravelDistance },
      { scale: 1 - fingerProgress.value * 0.15 },
    ],
  }));

  const animatedDropZoneStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(dropZoneProgress.value, [0, 0.6, 1], ['#F3B7C4', '#FFB04D', colors.success]),
    backgroundColor: interpolateColor(
      dropZoneProgress.value,
      [0, 0.6, 1],
      ['rgba(255,255,255,0.94)', 'rgba(255,247,214,0.98)', 'rgba(224,255,236,0.98)']
    ),
    transform: [{ scale: 1 + dropZoneProgress.value * 0.02 }],
  }));

  const updateDropZoneState = useCallback((state: 'idle' | 'active' | 'success') => {
    const nextValue = state === 'success' ? 1 : state === 'active' ? 0.6 : 0;
    dropZoneProgress.value = withTiming(nextValue, { duration: 180 });
  }, [dropZoneProgress]);

  const clearPromptTimeout = useCallback(() => {
    if (promptTimeout.current) {
      clearTimeout(promptTimeout.current);
      promptTimeout.current = null;
    }
  }, []);

  // Read shared values in animated styles, not in render, or the win screen never moves.
  const winOverlayStyle = useAnimatedStyle(() => ({ opacity: winScale.value }));
  const winJumpStyle = useAnimatedStyle(() => ({ transform: [{ translateY: winJump.value }] }));

  const playRoundPrompt = useCallback((letter: string) => {
    clearPromptTimeout();
    playLetterSound(letter, soundEnabled);
    promptTimeout.current = setTimeout(() => {
      playWordSound(letter, soundEnabled);
    }, 1000);
  }, [clearPromptTimeout, soundEnabled]);

  const getChoiceCount = useCallback((completedMatches: number) => {
    if (completedMatches < 6) return 2;
    if (completedMatches < 16) return 3;
    return 4;
  }, []);

  const getRandomLetter = useCallback((excludeList: string[]) => {
    const pool = IMAGE_LETTERS.filter(letter => !excludeList.includes(letter));
    if (!pool.length) return null;
    return pool[Math.floor(Math.random() * pool.length)];
  }, []);

  const buildChoices = useCallback((letter: string, completedMatches: number) => {
    const optionCount = getChoiceCount(completedMatches);
    const extras = shuffle(ALPHABET.filter(item => item !== letter)).slice(0, optionCount - 1);
    const choices = shuffle([letter, ...extras]);
    setActiveChoiceCount(optionCount);
    return choices.map((choice, index) => ({
      id: `image-choice-${choice}-${choiceIdRef.current++}-${index}`,
      letter: choice,
    }));
  }, [getChoiceCount]);

  const showWinEffect = useCallback(() => {
    setIsWinning(true);
    celebrateWin('image');
    setShowPlayAgainButton(false);
    setIsDraggingLetter(false);
    setIsDropTargetActive(false);
    updateDropZoneState('idle');
    clearPromptTimeout();
    stopSound();
    playBackgroundMusic(false, 'play');

    winScale.value = withSpring(1, { damping: 10, stiffness: 100 });
    winJump.value = withRepeat(
      withSequence(
        withTiming(-20, { duration: 300 }),
        withTiming(0, { duration: 300 })
      ),
      -1,
      true
    );

    let songSubscription: { remove: () => void } | null = null;

    const startWinSong = async () => {
      await playAlphabetSong(soundEnabled, () => {
        setHighlightedLetter(null);
        setShowPlayAgainButton(true);
        songSubscription?.remove();
      });

      const player = getAlphabetSongPlayer();
      if (player) {
        songSubscription = player.addListener('playbackStatusUpdate', (status) => {
          if (!status.isLoaded) return;
          
          const currentTime =
            'positionMillis' in status && typeof status.positionMillis === 'number'
              ? status.positionMillis
              : 0;
          let currentL: string | null = null;
          
          // Find current letter based on timings
          for (let i = IMAGE_LETTERS.length - 1; i >= 0; i--) {
            const letter = IMAGE_LETTERS[i];
            if (currentTime >= WIN_LETTER_TIMINGS[letter]) {
              currentL = letter;
              break;
            }
          }
          setHighlightedLetter(currentL);
          
          if (status.didJustFinish) {
            setShowPlayAgainButton(true);
          }
        });
      } else {
        // Fallback if player failed
        setShowPlayAgainButton(true);
      }
    };

    startWinSong();

    return () => {
      songSubscription?.remove();
    };
  }, [clearPromptTimeout, soundEnabled, updateDropZoneState, winJump, winScale]);

  const startRound = useCallback((currentUsed: string[], completedMatches: number) => {
    if (successTimeout.current) {
      clearTimeout(successTimeout.current);
      successTimeout.current = null;
    }

    const today = todaysLetter();
    const nextLetter = currentUsed.length === 0 && IMAGE_LETTERS.includes(today) ? today : getRandomLetter(currentUsed);
    if (!nextLetter) {
      showWinEffect();
      return;
    }

    setCurrentLetter(nextLetter);
    setLettersPool(buildChoices(nextLetter, completedMatches));
    setIsRoundLocked(false);
    setIsDraggingLetter(false);
    setIsDropTargetActive(false);
    setActiveLetterId(null);
    lineVisible.value = 0;
    updateDropZoneState('idle');
    setLastInteraction(Date.now());
  }, [buildChoices, getRandomLetter, lineVisible, showWinEffect, updateDropZoneState]);

  const measureDropZone = useCallback(() => {
    if (!dropZoneRef.current) return;
    setTimeout(() => {
      dropZoneRef.current?.measureInWindow((x, y, widthValue, heightValue) => {
        if (widthValue > 0) {
          setDropLayout({ x, y, width: widthValue, height: heightValue });
        }
      });
    }, 100);
  }, []);

  const measureLettersRow = useCallback(() => {
    if (!lettersRowRef.current) return;
    setTimeout(() => {
      lettersRowRef.current?.measureInWindow((x, y, widthValue, heightValue) => {
        if (widthValue > 0) {
          setLettersRowLayout({ x, y, width: widthValue, height: heightValue });
        }
      });
    }, 100);
  }, []);

  const handleDragStart = useCallback((letter: string, id: string) => {
    setIsDraggingLetter(true);
    setActiveLetterId(id);
    setLastInteraction(Date.now());

    lineVisible.value = 0;

    if (!isRoundLocked) {
      updateDropZoneState('active');
    }
    playLetterSound(letter, soundEnabled);
  }, [isRoundLocked, lineVisible, soundEnabled, updateDropZoneState]);

  const handleDragUpdate = useCallback((absX: number, absY: number) => {
    if (isRoundLocked) return;

    if (lineVisible.value === 0) {
      lineStartX.value = absX;
      lineStartY.value = absY;
      lineVisible.value = 1;
    }
    lineEndX.value = absX;
    lineEndY.value = absY;

    if (!dropLayout) return;
    const inside = isInsideRect(dropLayout, absX, absY);
    setIsDropTargetActive(inside);
    updateDropZoneState(inside ? 'active' : 'idle');
  }, [dropLayout, isRoundLocked, lineEndX, lineEndY, lineStartX, lineStartY, lineVisible, updateDropZoneState]);

  const handleDrop = useCallback((item: LetterChoice, absX: number, absY: number) => {
    setLastInteraction(Date.now());
    setIsDraggingLetter(false);
    setActiveLetterId(null);
    lineVisible.value = 0;

    if (!dropLayout) {
      updateDropZoneState('idle');
      return;
    }

    const inside = isInsideRect(dropLayout, absX, absY);
    setIsDropTargetActive(false);

    if (!inside) {
      updateDropZoneState('idle');
      return;
    }

    if (item.letter === currentLetter) {
      recordLetter(currentLetter);
      const nextMatches = Math.min(matches + 1, TOTAL_IMAGE_LETTERS);
      const newUsed = [...usedLetters, currentLetter];

      playLetterSound('correct', soundEnabled);
      // Reward with the word itself ("Umbrella!").
      clearPromptTimeout();
      promptTimeout.current = setTimeout(() => playWordSound(currentLetter, soundEnabled), 400);
      const cheer = cheerOnCorrect(soundEnabled, 1450);
      setMatches(nextMatches);
      setUsedLetters(newUsed);
      setIsRoundLocked(true);
      setLettersPool([]);
      updateDropZoneState('success');

      wordPulse.value = withSequence(
        withTiming(1.35, { duration: 180 }),
        withTiming(1, { duration: 220 })
      );
      imageScale.value = withSequence(
        withTiming(1.1, { duration: 160 }),
        withTiming(1, { duration: 220 })
      );

      successTimeout.current = setTimeout(() => {
        startRound(newUsed, nextMatches);
      }, 1800 + cheer);
      return;
    }

    updateDropZoneState('active');
    playLetterSound('wrong', soundEnabled);
    // Say the letter we're looking for again.
    clearPromptTimeout();
    promptTimeout.current = setTimeout(() => playLetterSound(currentLetter, soundEnabled), 650);
  }, [
    currentLetter,
    dropLayout,
    imageScale,
    matches,
    soundEnabled,
    startRound,
    updateDropZoneState,
    usedLetters,
    wordPulse,
  ]);

  const handleLetterSound = useCallback((letter: string) => {
    setLastInteraction(Date.now());
    playLetterSound(letter, soundEnabled);
  }, [soundEnabled]);

  const handleRestart = useCallback(() => {
    stopAlphabetSong();
    clearPromptTimeout();
    setIsWinning(false);
    setShowPlayAgainButton(false);
    setHighlightedLetter(null);
    setMatches(0);
    setUsedLetters([]);
    startRound([], 0);
  }, [clearPromptTimeout, startRound]);

  useEffect(() => {
    if (!isFocused) {
      setIntroReady(false);
      playBackgroundMusic(false, 'play');
      clearPromptTimeout();
      stopAlphabetSong();
      stopSound();
      return;
    }

    loadSettings().then(loaded => {
      setSettings(loaded);
      playBackgroundMusic(loaded.bgMusicEnabled, 'play');
      setIntroReady(false);
      playScreenIntro('imageMode', loaded.soundEnabled, () => setIntroReady(true));
    });
  }, [clearPromptTimeout, isFocused]);

  useEffect(() => {
    if (!isFocused || isWinning) return;
    if (!lettersPool.length && !isRoundLocked) {
      startRound(usedLetters, matches);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFocused, isWinning, lettersPool.length, isRoundLocked]);

  useEffect(() => {
    if (!isFocused || !introReady || !soundEnabled || !lettersPool.length || isRoundLocked || isWinning) return;
    const timer = setTimeout(() => {
      playRoundPrompt(currentLetter);
    }, 300);
    return () => clearTimeout(timer);
  }, [currentLetter, introReady, isFocused, isRoundLocked, isWinning, lettersPool.length, playRoundPrompt, soundEnabled]);

  useEffect(() => () => {
    if (successTimeout.current) clearTimeout(successTimeout.current);
    clearPromptTimeout();
    stopAlphabetSong();
    stopSound();
  }, [clearPromptTimeout]);

  useEffect(() => {
    if (showFingerGuide) {
      fingerOpacity.value = withTiming(1, { duration: 300 });
      fingerProgress.value = withRepeat(
        withSequence(
          withTiming(0, { duration: 0 }),
          withTiming(1, { duration: 1100 }),
          withTiming(1, { duration: 250 }),
          withTiming(0, { duration: 0 }),
          withTiming(0, { duration: 400 })
        ),
        -1,
        false
      );
    } else {
      fingerOpacity.value = withTiming(0, { duration: 200 });
      fingerProgress.value = withTiming(0, { duration: 200 });
    }
  }, [showFingerGuide, fingerOpacity, fingerProgress]);

  return (
    <View style={styles.container}>
      <ImageBackground source={require('../../assets/images/background.png')} style={styles.backgroundImage} resizeMode="cover" imageStyle={{ width: '100%', height: '100%' }}>
        <View style={styles.overlay} />

        <SafeAreaView style={styles.safeArea}>
          <View style={[styles.topBar, isCompactLandscape && styles.topBarCompact]}>
            <View style={styles.headerSide}>
              <GameBackButton onPress={() => navigation.goBack()} compact={isCompactLandscape} />
              <HelpButton onPress={() => { playScreenIntro('imageMode', settings?.soundEnabled ?? true); guide.replay(); }} compact={isCompactLandscape} />
            </View>
            <View style={[styles.topBadges, isCompactLandscape && styles.topBadgesCompact]}>
              <View style={styles.modeBadge}>
                <Text style={[styles.modeBadgeLabel, isCompactLandscape && styles.modeBadgeLabelCompact]}>
                  {activeChoiceCount} choices
                </Text>
              </View>
              <ScoreBadge value={matches} total={TOTAL_IMAGE_LETTERS} compact={isCompactLandscape} label="letters matched" />
            </View>
          </View>

          <View
            style={[
              styles.content,
              isCompactLandscape && styles.contentCompact,
              { paddingBottom: insets.bottom + (isCompactLandscape ? 4 : 20) },
            ]}
          >
            <Animated.View
              style={[
                styles.imageWrapper,
                animatedImageStyle,
                { marginBottom: sectionGap },
              ]}
            >
              <Image
                source={currentImage}
                style={[
                  styles.mainImage,
                  { width: imageSize, height: imageSize },
                ]}
                resizeMode="contain"
              />
            </Animated.View>

            <View style={{ marginBottom: sectionGap, alignItems: 'center' }}>
              <Text
                style={[
                  styles.dropZoneLabel,
                  isCompactLandscape && styles.dropZoneLabelCompact,
                ]}
              >
                {isRoundLocked ? 'Great Job!' : 'Match the Letter'}
              </Text>
              <Animated.View
                ref={dropZoneRef}
                onLayout={measureDropZone}
                style={[
                  styles.dropZone,
                  isCompactLandscape && styles.dropZoneCompact,
                  { width: dropZoneWidth, height: dropZoneHeight },
                  animatedDropZoneStyle,
                  isDropTargetActive && styles.dropZoneActive,
                ]}
              >
                <View style={[styles.wordRow, isCompactLandscape && styles.wordRowCompact]}>
                  {isRoundLocked ? (
                    <Text style={styles.fullWordValue}>{currentWord}</Text>
                  ) : (
                    <>
                      {/* Dashed blank where the missing first letter goes: "_ mbrella" */}
                      <View
                        style={[styles.blankLetter, isCompactLandscape && styles.blankLetterCompact]}
                        accessibilityLabel="missing letter"
                      />
                      <Text style={[styles.hintValue, isCompactLandscape && styles.hintValueCompact]}>{wordHint}</Text>
                    </>
                  )}
                </View>
              </Animated.View>
            </View>

            <View
              ref={lettersRowRef}
              onLayout={measureLettersRow}
              style={[styles.lettersRow, isCompactLandscape && styles.lettersRowCompact]}
            >
              {showFingerGuide && lettersRowLayout && (() => {
                const targetIndex = lettersPool.findIndex(c => c.letter === currentLetter);
                if (targetIndex < 0) return null;
                const centerX = (lettersRowLayout.width * (targetIndex + 1)) / (lettersPool.length + 1);
                const emojiSize = isPad ? 64 : 48;
                return (
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.fingerGuide,
                      {
                        top: letterSize * 0.5,
                        left: centerX - emojiSize / 2,
                      },
                      animatedFingerStyle,
                    ]}
                  >
                    <Image source={ICONS.guideHand} style={styles.fingerEmoji} resizeMode="contain" accessible={false} />
                  </Animated.View>
                );
              })()}
              {lettersPool.map((item) => {
                const letterData = ALPHABET_DATA.find(d => d.char === item.letter);
                return (
                  <DraggableLetter
                    key={item.id}
                    letter={item.letter}
                    isVowel={letterData?.isVowel ?? false}
                    isUppercase={true}
                    size={letterSize}
                    onTap={() => playLetterSound(item.letter, soundEnabled)}
                    onDoubleTap={() => {}}
                    onDragStart={(letter) => handleDragStart(letter, item.id)}
                    onDragEnd={() => {
                      setIsDraggingLetter(false);
                      setActiveLetterId(null);
                      lineVisible.value = 0;
                    }}
                    onDragUpdate={handleDragUpdate}
                    onDrop={(absX, absY) => handleDrop(item, absX, absY)}
                  />
                );
              })}
            </View>
          </View>
        </SafeAreaView>
        <TodayLetterBadge letter={isWinning ? null : currentLetter} />

        {isWinning && (
          <Animated.View style={[styles.winOverlay, winOverlayStyle]}>
            <Confetti />
            <PrimaryButton
              label="Lobby"
              onPress={() => navigation.popTo('WorldMap')}
              variant="secondary"
              size="small"
              style={styles.lobbyButton}
            />
            <ScrollView 
              style={{ width: '100%' }} 
              contentContainerStyle={styles.winScrollContent}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.winContent}>
                <Text style={styles.winTitle}>Amazing Job!</Text>
                <View style={styles.winGrid}>
                  {ALPHABET_DATA.filter(d => IMAGE_LETTERS.includes(d.char)).map(data => (
                    <Animated.View
                      key={data.char}
                      style={[
                        styles.winItem,
                        highlightedLetter === data.char && styles.highlightedWinItem,
                        winJumpStyle,
                      ]}
                    >
                      <Text style={styles.winLetter}>{data.char}</Text>
                      <Image source={LETTER_IMAGES[data.char]} style={styles.winImage} resizeMode="contain" />
                    </Animated.View>
                  ))}
                </View>
                {showPlayAgainButton && (
                  <PrimaryButton
                    label="Play Again"
                    onPress={handleRestart}
                    style={styles.restartButton}
                    glow
                  />
                )}
              </View>
            </ScrollView>
          </Animated.View>
        )}
      </ImageBackground>
    </View>
  );
};

const styles = StyleSheet.create({
  headerSide: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  container: {
    flex: 1,
    backgroundColor: '#FFEFF2',
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 255, 255, 0.32)',
  },
  safeArea: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: isPad ? spacing.sm : 0,
    paddingBottom: isPad ? spacing.xs : 0,
  },
  topBarCompact: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
  topBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  topBadgesCompact: {
    gap: spacing.xs,
  },
  backButton: {
    minWidth: 72,
  },
  modeBadge: {
    borderRadius: 14,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 107, 0.25)',
  },
  modeBadgeLabel: {
    fontSize: isPad ? 16 : 13,
    fontWeight: '800',
    color: colors.primary,
  },
  modeBadgeLabelCompact: {
    fontSize: 12,
  },
  progressBadge: {
    alignItems: 'center',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.7)',
    backgroundColor: 'rgba(0, 0, 0, 0.18)',
  },
  progressLabel: {
    fontSize: isPad ? 14 : 12,
    color: '#FFF',
    letterSpacing: 1,
  },
  progressLabelCompact: {
    fontSize: 11,
  },
  progressValue: {
    fontSize: isPad ? 26 : 18,
    fontWeight: '900',
    color: colors.accent,
    marginTop: spacing.xs,
  },
  progressValueCompact: {
    fontSize: 16,
    marginTop: 2,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 0,
    paddingHorizontal: spacing.lg,
  },
  contentCompact: {
    paddingTop: 0,
    paddingHorizontal: spacing.md,
  },
  imageWrapper: {
    minHeight: isPad ? 250 : 130,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 0,
  },
  imageWrapperCompact: {
    minHeight: 120,
  },
  mainImage: {
    borderRadius: 28,
  },
  promptText: {
    marginTop: spacing.xs,
    fontSize: isPad ? 20 : 16,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  promptTextCompact: {
    marginTop: 0,
    fontSize: 14,
    lineHeight: 18,
    paddingHorizontal: spacing.md,
  },
  dropZone: {
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderWidth: 3,
    zIndex: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 8,
  },
  dropZoneCompact: {
    borderRadius: 22,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  dropZoneActive: {
    shadowOpacity: 0.22,
    elevation: 12,
  },
  dropZoneLabel: {
    fontSize: isPad ? 22 : 18,
    fontWeight: '900',
    color: colors.primary,
    marginBottom: spacing.sm,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  dropZoneLabelCompact: {
    fontSize: 14,
    marginBottom: spacing.xs,
  },
  wordRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    minHeight: isPad ? 46 : 36,
  },
  wordRowCompact: {
    minHeight: 28,
  },
  blankLetter: {
    width: isPad ? 34 : 26,
    height: isPad ? 40 : 30,
    marginRight: 4,
    marginBottom: 2,
    borderRadius: 8,
    borderWidth: 2.5,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: colors.primary + '12',
  },
  blankLetterCompact: { width: 20, height: 24 },
  hintValue: {
    fontSize: isPad ? 36 : 26,
    fontWeight: '900',
    color: colors.primary,
  },
  hintValueCompact: {
    fontSize: 20,
  },
  fullWordValue: {
    fontSize: isPad ? 36 : 26,
    fontWeight: '900',
    color: colors.success,
  },
  lettersRow: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: spacing.lg,
  },
  fingerGuide: {
    position: 'absolute',
    zIndex: 50,
  },
  fingerEmoji: { width: isPad ? 80 : 60, height: isPad ? 80 : 60 },
  lettersRowCompact: {
    paddingHorizontal: spacing.md,
  },
  winOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    alignItems: 'center',
    zIndex: 1000,
  },
  winScrollContent: {
    paddingVertical: spacing.xxl,
    alignItems: 'center',
  },
  winContent: {
    width: '100%',
    alignItems: 'center',
  },
  winTitle: {
    fontSize: isPad ? 52 : 36,
    fontWeight: '900',
    color: '#FFF',
    marginBottom: spacing.xl,
    textAlign: 'center',
  },
  winGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  winItem: {
    width: isPad ? 100 : 70,
    height: isPad ? 130 : 100,
    margin: spacing.xs,
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 12,
    padding: spacing.xs,
  },
  winLetter: {
    fontSize: isPad ? 28 : 20,
    fontWeight: '900',
    color: '#FFF',
  },
  winImage: {
    width: isPad ? 60 : 40,
    height: isPad ? 60 : 40,
    marginTop: 4,
  },
  highlightedWinItem: {
    backgroundColor: colors.accent,
    transform: [{ scale: 1.15 }],
  },
  restartButton: {
    marginTop: spacing.xxl,
    minWidth: 200,
  },
  lobbyButton: {
    position: 'absolute',
    top: spacing.xl,
    left: spacing.lg,
    zIndex: 10,
  },
});
