import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ImageBackground,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  LinearTransition,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  playBackgroundMusic,
  playLetterSound,
  playScreenIntro,
  playSparkleSound,
  playFeedbackSound,
  playWordSound,
  stopSound,
} from '../audio/audio';
import { loadSettings, AppSettings } from '../storage/settings';
import { ALPHABET, ALPHABET_DATA } from '../data/letters';
import { LETTER_IMAGES } from '../data/letterImages';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import { getIsCompactLandscape, isPad } from '../utils/device';
import { PrimaryButton } from '../components/PrimaryButton';

const BACKGROUND = require('../../assets/images/background.png');
const DOOR_COUNT = 3;
const WIN_TARGET = 10;

type PeekChoice = {
  id: string;
  letter: string;
};

type DoorCardProps = {
  choice: PeekChoice;
  isOpen: boolean;
  isCorrect: boolean;
  isWrong: boolean;
  revealImage: any;
  doorWidth: number;
  doorHeight: number;
  onPress: () => void;
};

const shuffle = <T,>(items: T[]): T[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const DoorCard: React.FC<DoorCardProps> = ({
  choice,
  isOpen,
  isCorrect,
  isWrong,
  revealImage,
  doorWidth,
  doorHeight,
  onPress,
}) => {
  const doorSwing = useSharedValue(0);
  const wrongFlash = useSharedValue(0);
  const shakeX = useSharedValue(0);
  const [showDoorPanel, setShowDoorPanel] = useState(true);
  const hideDoorTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isCompactDoor = doorWidth <= 118 || doorHeight <= 160;

  useEffect(() => () => {
    if (hideDoorTimeout.current) {
      clearTimeout(hideDoorTimeout.current);
      hideDoorTimeout.current = null;
    }
  }, []);

  useEffect(() => {
    if (hideDoorTimeout.current) {
      clearTimeout(hideDoorTimeout.current);
      hideDoorTimeout.current = null;
    }

    if (isOpen) {
      setShowDoorPanel(true);
      hideDoorTimeout.current = setTimeout(() => {
        setShowDoorPanel(false);
        hideDoorTimeout.current = null;
      }, 360);
    } else {
      setShowDoorPanel(true);
    }

    doorSwing.value = withTiming(isOpen ? 1 : 0, {
      duration: isOpen ? 360 : 220,
    });
  }, [doorSwing, isOpen]);

  useEffect(() => {
    if (!isWrong) {
      wrongFlash.value = withTiming(0, { duration: 120 });
      shakeX.value = withTiming(0, { duration: 120 });
      return;
    }

    wrongFlash.value = withSequence(
      withTiming(1, { duration: 120 }),
      withTiming(0, { duration: 220 })
    );
    shakeX.value = withSequence(
      withTiming(-10, { duration: 45 }),
      withTiming(10, { duration: 45 }),
      withTiming(-8, { duration: 40 }),
      withTiming(8, { duration: 40 }),
      withTiming(0, { duration: 40 })
    );
  }, [isWrong, shakeX, wrongFlash]);

  const doorAnimatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(doorSwing.value, [0, 0.55, 1], [1, 0.5, 0]),
    transform: [
      { translateX: shakeX.value },
      { perspective: 1000 },
      { translateX: interpolate(doorSwing.value, [0, 1], [0, -doorWidth * 0.18]) },
      { rotateY: `${interpolate(doorSwing.value, [0, 1], [0, -72])}deg` },
    ],
  }));

  const wrongFlashStyle = useAnimatedStyle(() => ({
    opacity: wrongFlash.value,
  }));

  return (
    <TouchableOpacity
      style={[styles.doorFrame, { width: doorWidth, height: doorHeight }]}
      activeOpacity={0.88}
      onPress={onPress}
    >
      <View style={[styles.doorReveal, !isOpen && styles.hiddenDoorReveal]}>
        <View style={styles.revealLetterWrap}>
          <Text
            style={[
              styles.revealLetter,
              isCompactDoor && styles.revealLetterCompact,
              isCorrect && styles.correctRevealLetter,
              isOpen && revealImage && styles.correctRevealLetterCompact,
            ]}
          >
            {choice.letter}
          </Text>
        </View>
        {isOpen && revealImage ? (
          <View style={styles.revealImageWrap}>
            <Image
              source={revealImage}
              style={[styles.revealImage, isCompactDoor && styles.revealImageCompactDoor]}
              resizeMode="contain"
            />
          </View>
        ) : null}
      </View>

      {showDoorPanel ? (
        <Animated.View style={[styles.doorPanel, doorAnimatedStyle]} pointerEvents="none">
          <Text style={[styles.doorKnob, isCompactDoor && styles.doorKnobCompact]}>O</Text>
          <Text style={[styles.doorHint, isCompactDoor && styles.doorHintCompact]}>Tap</Text>
        </Animated.View>
      ) : null}

      <Animated.View
        pointerEvents="none"
        style={[styles.wrongFlashOverlay, wrongFlashStyle]}
      />
    </TouchableOpacity>
  );
};

import { BaseScreenProps } from '../navigation/types';
import { celebrateWin } from '../storage/progress';

export const LetterPeekabooScreen: React.FC<BaseScreenProps<'LetterPeekaboo'>> = ({ navigation, route }) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const isCompactLandscape = getIsCompactLandscape(width, height);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const soundEnabled = settings?.soundEnabled ?? true;
  const [targetLetter, setTargetLetter] = useState(ALPHABET[0]);
  const [choices, setChoices] = useState<PeekChoice[]>([]);
  const [openedLetters, setOpenedLetters] = useState<string[]>([]);
  const [wrongDoorLetter, setWrongDoorLetter] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [gameComplete, setGameComplete] = useState(false);
  const [introReady, setIntroReady] = useState(false);
  const [usedLetters, setUsedLetters] = useState<string[]>([]);
  const [roundLocked, setRoundLocked] = useState(false);
  const [introPhase, setIntroPhase] = useState<'preview' | 'shuffle' | 'play'>('preview');
  const nextRoundTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const promptWordTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const introPreviewTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shuffleInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const shuffleFinishTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tutorialTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tutorialIndexRef = useRef(0);
  const choiceIdRef = useRef(0);
  const heroFloat = useSharedValue(0);
  const handX = useSharedValue(0);
  const handY = useSharedValue(0);
  const handScale = useSharedValue(1);
  const handOpacity = useSharedValue(0);

  const targetWord = useMemo(
    () => ALPHABET_DATA.find(item => item.char === targetLetter)?.word ?? targetLetter,
    [targetLetter]
  );
  const targetImage = LETTER_IMAGES[targetLetter];
  const availableHeight = height - insets.top - insets.bottom;
  const doorWidth = isCompactLandscape
    ? Math.min(width * 0.16, 112)
    : Math.min(width * 0.19, isPad ? 180 : 140);
  const doorHeight = isCompactLandscape
    ? Math.min(availableHeight * 0.4, 152)
    : Math.min(availableHeight * 0.46, isPad ? 240 : 188);
  const roundsWon = score;

  const heroFloatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: heroFloat.value }],
  }));

  const handStyle = useAnimatedStyle(() => ({
    opacity: handOpacity.value,
    transform: [
      { translateX: handX.value },
      { translateY: handY.value },
      { scale: handScale.value }
    ],
  }));

  const clearNextRoundTimeout = useCallback(() => {
    if (nextRoundTimeout.current) {
      clearTimeout(nextRoundTimeout.current);
      nextRoundTimeout.current = null;
    }
  }, []);

  const clearPromptWordTimeout = useCallback(() => {
    if (promptWordTimeout.current) {
      clearTimeout(promptWordTimeout.current);
      promptWordTimeout.current = null;
    }
  }, []);

  const clearIntroTimers = useCallback(() => {
    if (introPreviewTimeout.current) {
      clearTimeout(introPreviewTimeout.current);
      introPreviewTimeout.current = null;
    }
    if (shuffleInterval.current) {
      clearInterval(shuffleInterval.current);
      shuffleInterval.current = null;
    }
    if (shuffleFinishTimeout.current) {
      clearTimeout(shuffleFinishTimeout.current);
      shuffleFinishTimeout.current = null;
    }
    if (tutorialTimeout.current) {
      clearTimeout(tutorialTimeout.current);
      tutorialTimeout.current = null;
    }
  }, []);

  const playPromptAudio = useCallback((letter: string, enabled: boolean) => {
    if (!enabled) return;

    clearPromptWordTimeout();
    playLetterSound(letter, enabled);
    promptWordTimeout.current = setTimeout(() => {
      playWordSound(letter, enabled);
    }, 850);
  }, [clearPromptWordTimeout]);

  const buildChoices = useCallback((letter: string) => {
    const extras = shuffle(ALPHABET.filter(item => item !== letter)).slice(0, DOOR_COUNT - 1);
    return shuffle([letter, ...extras]).map((value, index) => ({
      id: `peekaboo-choice-${value}-${choiceIdRef.current++}-${index}`,
      letter: value,
    }));
  }, []);

  const getNextLetter = useCallback((excludeLetter?: string, usedPool: string[] = usedLetters) => {
    const freshPool = ALPHABET.filter(letter => !usedPool.includes(letter) && letter !== excludeLetter);
    if (freshPool.length > 0) {
      return {
        nextLetter: freshPool[Math.floor(Math.random() * freshPool.length)] ?? ALPHABET[0],
        resetUsed: false,
      };
    }

    const fallbackPool = ALPHABET.filter(letter => letter !== excludeLetter);
    return {
      nextLetter: fallbackPool[Math.floor(Math.random() * fallbackPool.length)] ?? ALPHABET[0],
      resetUsed: true,
    };
  }, [usedLetters]);

  const startRound = useCallback((excludeLetter?: string, usedPool: string[] = usedLetters) => {
    clearNextRoundTimeout();
    clearPromptWordTimeout();
    clearIntroTimers();
    setGameComplete(false);
    setRoundLocked(true);

    const { nextLetter, resetUsed } = getNextLetter(excludeLetter, usedPool);
    const nextChoices = buildChoices(nextLetter);

    if (resetUsed) {
      setUsedLetters([]);
    }

    setTargetLetter(nextLetter);
    setChoices(nextChoices);
    setOpenedLetters(nextChoices.map(choice => choice.letter));
    setIntroPhase('preview');

    introPreviewTimeout.current = setTimeout(() => {
      setOpenedLetters([]);
      setIntroPhase('shuffle');

      shuffleInterval.current = setInterval(() => {
        setChoices(prev => shuffle(prev));
      }, 420);

      shuffleFinishTimeout.current = setTimeout(() => {
        if (shuffleInterval.current) {
          clearInterval(shuffleInterval.current);
          shuffleInterval.current = null;
        }
        setIntroPhase('play');
        setRoundLocked(false);
      }, 2100);
    }, 2000);
  }, [buildChoices, clearIntroTimers, clearNextRoundTimeout, clearPromptWordTimeout, getNextLetter, usedLetters]);

  const resetGame = useCallback(() => {
    setScore(0);
    setUsedLetters([]);
    setGameComplete(false);
    startRound();
  }, [startRound]);

  useEffect(() => {
    heroFloat.value = withRepeat(
      withSequence(
        withTiming(-9, { duration: 1800 }),
        withTiming(9, { duration: 1800 })
      ),
      -1,
      true
    );

    return () => {
      clearNextRoundTimeout();
      clearPromptWordTimeout();
      clearIntroTimers();
      heroFloat.value = 0;
      stopSound();
    };
  }, [clearIntroTimers, clearNextRoundTimeout, clearPromptWordTimeout, heroFloat]);

  useEffect(() => {
    if (!isFocused) {
      setIntroReady(false);
      playBackgroundMusic(false, 'play');
      clearNextRoundTimeout();
      clearPromptWordTimeout();
      clearIntroTimers();
      stopSound();
      return;
    }

    loadSettings().then(loaded => {
      setSettings(loaded);
      setIntroReady(false);
      playBackgroundMusic(loaded.bgMusicEnabled, 'play');
      playScreenIntro('peekaboo', loaded.soundEnabled, () => {
        setIntroReady(true);
        setScore(0);
      });
    });
  }, [clearIntroTimers, clearNextRoundTimeout, clearPromptWordTimeout, isFocused]);

  useEffect(() => {
    if (!choices.length && isFocused) {
      startRound();
    }
  }, [choices.length, isFocused, startRound]);

  useEffect(() => {
    if (isFocused && !introReady && choices.length > 0) {
      handOpacity.value = withTiming(1, { duration: 500 });
      handScale.value = 1;

      const animateHand = () => {
        if (introReady) return;

        // Position hand below the doors first
        handX.value = 0;
        handY.value = 250;

        // Cycle through doors
        const targetIndex = tutorialIndexRef.current % DOOR_COUNT;
        tutorialIndexRef.current += 1;

        // Estimate position based on doorWidth and spacing
        const totalWidth = (doorWidth * DOOR_COUNT) + (spacing.lg * (DOOR_COUNT - 1));
        const startX = -totalWidth / 2 + doorWidth / 2;
        const targetX = startX + targetIndex * (doorWidth + spacing.lg);
        const targetY = doorHeight / 2;

        // Move hand to the door
        handX.value = withTiming(targetX, { duration: 900 });
        handY.value = withTiming(targetY, { duration: 900 });

        tutorialTimeout.current = setTimeout(() => {
          if (introReady) return;

          // Touch/Tap animation
          handScale.value = withSequence(
            withTiming(0.8, { duration: 150 }),
            withTiming(1.2, { duration: 150 }),
            withTiming(1, { duration: 150 })
          );

          // Open the door briefly
          const choice = choices[targetIndex];
          if (choice) {
            setOpenedLetters(prev => [...prev, choice.letter]);
            playFeedbackSound(choice.letter, soundEnabled);
            
            tutorialTimeout.current = setTimeout(() => {
              setOpenedLetters(prev => prev.filter(l => l !== choice.letter));
              
              if (!introReady) {
                tutorialTimeout.current = setTimeout(animateHand, 1000);
              }
            }, 900);
          }
        }, 1100);
      };

      animateHand();
      return () => {
        if (tutorialTimeout.current) clearTimeout(tutorialTimeout.current);
      };
    } else {
      handOpacity.value = withTiming(0, { duration: 300 });
      if (tutorialTimeout.current) clearTimeout(tutorialTimeout.current);
      tutorialIndexRef.current = 0;
    }
  }, [choices, doorHeight, doorWidth, introReady, isFocused, soundEnabled]);

  useEffect(() => {
    if (!isFocused || !introReady || !soundEnabled || !choices.length || gameComplete) return;
    const timer = setTimeout(() => {
      if (introPhase === 'preview') {
        playPromptAudio(targetLetter, soundEnabled);
        return;
      }

      if (!roundLocked && introPhase === 'play') {
        playPromptAudio(targetLetter, soundEnabled);
      }
    }, introPhase === 'preview' ? 200 : 300);
    return () => clearTimeout(timer);
  }, [choices.length, gameComplete, introPhase, introReady, isFocused, playPromptAudio, roundLocked, soundEnabled, targetLetter]);

  const handleDoorPress = useCallback((letter: string) => {
    if (roundLocked || introPhase !== 'play' || openedLetters.includes(letter) || gameComplete) return;

    setOpenedLetters(prev => [...prev, letter]);

    if (letter !== targetLetter) {
      playLetterSound('wrong', soundEnabled);
      setWrongDoorLetter(letter);
      setTimeout(() => {
        setWrongDoorLetter(current => (current === letter ? null : current));
      }, 420);
      setTimeout(() => {
        playPromptAudio(targetLetter, soundEnabled);
      }, 300);
      return;
    }

    playLetterSound('correct', soundEnabled);

    const nextUsedLetters = usedLetters.includes(targetLetter)
      ? usedLetters
      : [...usedLetters, targetLetter];

    setWrongDoorLetter(null);
    setRoundLocked(true);
    const nextScore = score + 1;
    setScore(nextScore);
    setUsedLetters(nextUsedLetters);
    if (nextScore >= WIN_TARGET) {
      setGameComplete(true);
      celebrateWin('peekaboo');
      playSparkleSound(soundEnabled);
      return;
    }
    nextRoundTimeout.current = setTimeout(() => {
      startRound(targetLetter, nextUsedLetters);
    }, 1500);
  }, [gameComplete, introPhase, openedLetters, playPromptAudio, roundLocked, score, soundEnabled, startRound, targetLetter, usedLetters]);

  const handleRepeat = useCallback(() => {
    playPromptAudio(targetLetter, soundEnabled);
  }, [playPromptAudio, soundEnabled, targetLetter]);
  const contentBody = (
    <View style={[styles.content, isCompactLandscape && styles.contentCompact]}>
      <Animated.View style={[styles.heroCard, isCompactLandscape && styles.heroCardCompact, heroFloatStyle]}>
        <Text style={[styles.focusLabel, isCompactLandscape && styles.focusLabelCompact]}>Find This Letter</Text>
        <Text style={[styles.heroLetter, isCompactLandscape && styles.heroLetterCompact]}>{targetLetter}</Text>
        {targetImage ? (
          <Image
            source={targetImage}
            style={[styles.heroImage, isCompactLandscape && styles.heroImageCompact]}
            resizeMode="contain"
          />
        ) : null}
        <Text style={[styles.heroWord, isCompactLandscape && styles.heroWordCompact]}>{targetWord}</Text>
        <PrimaryButton
          label="Hear It"
          onPress={handleRepeat}
          variant="accent"
          size="small"
          style={styles.hearButton}
        />
      </Animated.View>

      <View style={[styles.doorsArea, isCompactLandscape && styles.doorsAreaCompact]}>
        <View style={[styles.promptRow, isCompactLandscape && styles.promptRowCompact]}>
          <Text style={[styles.promptText, isCompactLandscape && styles.promptTextCompact]}>
            {introPhase === 'preview' ? 'Watch' : introPhase === 'shuffle' ? 'Follow' : 'Where is'}
          </Text>
          <View style={[styles.promptBadge, isCompactLandscape && styles.promptBadgeCompact]}>
            <Text style={[styles.promptLetter, isCompactLandscape && styles.promptLetterCompact]}>{targetLetter}</Text>
          </View>
        </View>

        <View style={[styles.doorsRow, isCompactLandscape && styles.doorsRowCompact]}>
          {choices.map(choice => {
            const isOpen = openedLetters.includes(choice.letter);
            const isCorrect = choice.letter === targetLetter;
            const choiceImage = LETTER_IMAGES[choice.letter];

            return (
              <Animated.View
                key={choice.id}
                layout={LinearTransition.springify().damping(18).stiffness(180)}
              >
                <DoorCard
                  choice={choice}
                  isOpen={isOpen}
                  isCorrect={isCorrect}
                  isWrong={wrongDoorLetter === choice.letter}
                  revealImage={choiceImage}
                  doorWidth={doorWidth}
                  doorHeight={doorHeight}
                  onPress={() => handleDoorPress(choice.letter)}
                />
              </Animated.View>
            );
          })}
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <ImageBackground source={BACKGROUND} style={styles.backgroundImage} resizeMode="cover">
        <View style={styles.overlay} />
        <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
          <View style={[styles.header, isCompactLandscape && styles.headerCompact]}>
            <PrimaryButton
              label="Back"
              onPress={() => navigation.goBack()}
              variant="secondary"
              size="small"
              style={styles.headerButton}
            />
            <View style={styles.headerTextWrap}>
              <Text style={[styles.title, isCompactLandscape && styles.titleCompact]}>Letter Peekaboo</Text>
              <Text style={[styles.subtitle, isCompactLandscape && styles.subtitleCompact]}>
                {gameComplete
                  ? 'You finished 10/10 rounds!'
                  : introPhase === 'preview'
                    ? `Look closely for ${targetLetter}`
                    : introPhase === 'shuffle'
                      ? 'Doors are swapping...'
                      : `Where is ${targetLetter}?`}
              </Text>
              <Text style={[styles.progressText, isCompactLandscape && styles.progressTextCompact]}>
                {roundsWon}/{WIN_TARGET} rounds won
              </Text>
            </View>
            <View style={[styles.scoreBadge, isCompactLandscape && styles.scoreBadgeCompact]}>
              <Text style={[styles.scoreText, isCompactLandscape && styles.scoreTextCompact]}>
                {score}/{WIN_TARGET}
              </Text>
            </View>
          </View>

          {isCompactLandscape ? (
            <ScrollView
              style={styles.contentScroll}
              contentContainerStyle={styles.contentScrollInner}
              showsVerticalScrollIndicator={false}
            >
              {contentBody}
            </ScrollView>
          ) : (
            <View style={styles.content}>
            <Animated.View style={[styles.heroCard, heroFloatStyle]}>
              <Text style={styles.focusLabel}>Find This Letter</Text>
              <Text style={styles.heroLetter}>{targetLetter}</Text>
              {targetImage ? <Image source={targetImage} style={styles.heroImage} resizeMode="contain" /> : null}
              <Text style={styles.heroWord}>{targetWord}</Text>
              <PrimaryButton
                label="Hear It"
                onPress={handleRepeat}
                variant="accent"
                size="small"
                style={styles.hearButton}
              />
            </Animated.View>

            <View style={styles.doorsArea}>
              <View style={styles.promptRow}>
                <Text style={styles.promptText}>
                  {introPhase === 'preview' ? 'Watch' : introPhase === 'shuffle' ? 'Follow' : 'Where is'}
                </Text>
                <View style={styles.promptBadge}>
                  <Text style={styles.promptLetter}>{targetLetter}</Text>
                </View>
              </View>

              <View style={styles.doorsRow}>
                {choices.map(choice => {
                  const isOpen = openedLetters.includes(choice.letter);
                  const isCorrect = choice.letter === targetLetter;
                  const choiceImage = LETTER_IMAGES[choice.letter];

                  return (
                    <Animated.View
                      key={choice.id}
                      layout={LinearTransition.springify().damping(18).stiffness(180)}
                    >
                      <DoorCard
                        choice={choice}
                        isOpen={isOpen}
                        isCorrect={isCorrect}
                        isWrong={wrongDoorLetter === choice.letter}
                        revealImage={choiceImage}
                        doorWidth={doorWidth}
                        doorHeight={doorHeight}
                        onPress={() => handleDoorPress(choice.letter)}
                      />
                    </Animated.View>
                  );
                })}

                {!introReady && (
                  <Animated.View style={[styles.tutorialHand, handStyle]} pointerEvents="none">
                    <Text style={styles.handEmoji}>👆</Text>
                  </Animated.View>
                )}
              </View>
            </View>
            </View>
          )}

          {gameComplete ? (
            <View style={styles.winOverlay}>
              <View style={styles.winCard}>
                <Text style={styles.winTitle}>Peekaboo Complete!</Text>
                <Text style={styles.winSubtitle}>You found all the hidden letters.</Text>
                <View style={styles.winStats}>
                  <Text style={styles.winStatText}>10/10 Rounds</Text>
                </View>
                <View style={styles.winButtonRow}>
                  <PrimaryButton
                    label="Back to Map"
                    onPress={() => navigation.goBack()}
                    variant="secondary"
                    size="medium"
                    style={styles.winButton}
                  />
                  <PrimaryButton
                    label="Play Again"
                    onPress={resetGame}
                    variant="accent"
                    size="medium"
                    style={styles.winButton}
                  />
                </View>
              </View>
            </View>
          ) : null}
        </SafeAreaView>
      </ImageBackground>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  headerCompact: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    gap: spacing.sm,
  },
  headerButton: {
    minWidth: 80,
  },
  headerTextWrap: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    ...typography.h3,
    color: colors.text,
    fontWeight: '800',
  },
  titleCompact: {
    fontSize: 22,
    lineHeight: 26,
  },
  subtitle: {
    ...typography.body,
    color: colors.textLight,
    textAlign: 'center',
  },
  subtitleCompact: {
    fontSize: 13,
    lineHeight: 17,
  },
  progressText: {
    ...typography.caption,
    color: colors.secondary,
    marginTop: 4,
    fontWeight: '700',
    textAlign: 'center',
  },
  progressTextCompact: {
    fontSize: 11,
  },
  scoreBadge: {
    minWidth: 68,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  scoreBadgeCompact: {
    minWidth: 58,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  scoreText: {
    color: '#FFF',
    fontSize: isPad ? 24 : 18,
    fontWeight: '800',
  },
  scoreTextCompact: {
    fontSize: 14,
  },
  contentScroll: {
    flex: 1,
    width: '100%',
  },
  contentScrollInner: {
    paddingBottom: spacing.lg,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  contentCompact: {
    alignItems: 'flex-start',
    gap: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.lg,
    minHeight: 0,
  },
  heroCard: {
    width: isPad ? 320 : 258,
    borderRadius: 28,
    backgroundColor: '#F8F1FF',
    borderWidth: 4,
    borderColor: '#DDA0FF',
    padding: spacing.xl,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 8,
  },
  heroCardCompact: {
    width: 194,
    borderRadius: 22,
    padding: spacing.lg,
  },
  focusLabel: {
    ...typography.bodyLarge,
    color: colors.secondary,
    fontWeight: '800',
    marginBottom: spacing.xs,
  },
  focusLabelCompact: {
    fontSize: 15,
  },
  heroLetter: {
    fontSize: isPad ? 120 : 94,
    lineHeight: isPad ? 128 : 100,
    fontWeight: '900',
    color: colors.primary,
  },
  heroLetterCompact: {
    fontSize: 72,
    lineHeight: 78,
  },
  heroImage: {
    width: isPad ? 160 : 120,
    height: isPad ? 160 : 120,
    marginVertical: spacing.sm,
  },
  heroImageCompact: {
    width: 80,
    height: 80,
    marginVertical: spacing.xs,
  },
  heroWord: {
    ...typography.h3,
    color: colors.text,
    fontWeight: '800',
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  heroWordCompact: {
    fontSize: 22,
    lineHeight: 26,
    marginBottom: spacing.sm,
  },
  hearButton: {
    alignSelf: 'stretch',
  },
  doorsArea: {
    alignItems: 'center',
    gap: spacing.lg,
  },
  doorsAreaCompact: {
    gap: spacing.md,
  },
  promptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  promptRowCompact: {
    gap: spacing.sm,
  },
  promptText: {
    ...typography.h3,
    color: colors.text,
    fontWeight: '800',
  },
  promptTextCompact: {
    fontSize: 22,
    lineHeight: 26,
  },
  promptBadge: {
    minWidth: isPad ? 84 : 70,
    minHeight: isPad ? 84 : 70,
    paddingHorizontal: spacing.lg,
    borderRadius: 24,
    backgroundColor: '#FFE38A',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#FFD54A',
  },
  promptBadgeCompact: {
    minWidth: 56,
    minHeight: 56,
    borderRadius: 18,
    borderWidth: 3,
  },
  promptLetter: {
    fontSize: isPad ? 44 : 36,
    lineHeight: isPad ? 48 : 40,
    fontWeight: '900',
    color: colors.text,
  },
  promptLetterCompact: {
    fontSize: 28,
    lineHeight: 32,
  },
  doorsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  doorsRowCompact: {
    gap: spacing.md,
  },
  doorFrame: {
    borderRadius: 26,
    backgroundColor: '#FFF8E8',
    borderWidth: 4,
    borderColor: '#E2C48A',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 5,
  },
  doorReveal: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFDF7',
  },
  hiddenDoorReveal: {
    opacity: 0,
  },
  revealLetterWrap: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: isPad ? 92 : 76,
    paddingHorizontal: spacing.sm,
    zIndex: 1,
  },
  revealImageWrap: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  revealLetter: {
    fontSize: isPad ? 86 : 66,
    lineHeight: isPad ? 92 : 72,
    fontWeight: '900',
    color: colors.text,
    textAlign: 'center',
    textShadowColor: 'rgba(255, 255, 255, 0.95)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  revealLetterCompact: {
    fontSize: 54,
    lineHeight: 58,
  },
  correctRevealLetter: {
    color: colors.success,
  },
  correctRevealLetterCompact: {
    fontSize: isPad ? 64 : 52,
    lineHeight: isPad ? 70 : 58,
  },
  revealImage: {
    width: isPad ? 104 : 80,
    height: isPad ? 104 : 80,
    marginTop: spacing.xs,
  },
  revealImageCompactDoor: {
    width: 58,
    height: 58,
  },
  doorPanel: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#D88F3D',
    justifyContent: 'center',
    alignItems: 'center',
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: '#B86D1E',
  },
  doorKnob: {
    position: 'absolute',
    right: spacing.md,
    top: '48%',
    color: '#FFF5C4',
    fontSize: isPad ? 18 : 14,
    fontWeight: '900',
  },
  doorKnobCompact: {
    right: spacing.sm,
    fontSize: 12,
  },
  doorHint: {
    ...typography.bodyLarge,
    color: '#FFF8E8',
    fontWeight: '800',
  },
  doorHintCompact: {
    fontSize: 15,
  },
  wrongFlashOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 99, 99, 0.22)',
    borderRadius: 22,
  },
  winOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
    zIndex: 100,
  },
  winCard: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#FFF',
    borderRadius: 32,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 6,
    borderColor: '#FFE38A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 12,
  },
  winTitle: {
    ...typography.h2,
    color: colors.primary,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  winSubtitle: {
    ...typography.bodyLarge,
    color: colors.textLight,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  winStats: {
    backgroundColor: '#F8F1FF',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: 20,
    marginBottom: spacing.xl,
    borderWidth: 2,
    borderColor: '#DDA0FF',
  },
  winStatText: {
    ...typography.h3,
    color: colors.secondary,
    fontWeight: '800',
  },
  winButtonRow: {
    flexDirection: 'row',
    gap: spacing.md,
    alignSelf: 'stretch',
  },
  winButton: {
    flex: 1,
  },
  tutorialHand: {
    position: 'absolute',
    left: '50%',
    width: 60,
    height: 60,
    marginLeft: -30,
    marginTop: -30,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  handEmoji: {
    fontSize: isPad ? 80 : 60,
  },
});
