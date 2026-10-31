import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ImageBackground,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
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
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import { isPad } from '../utils/device';
import { PrimaryButton } from '../components/PrimaryButton';

const BACKGROUND = require('../../assets/images/background.png');
const WIN_TARGET = 5;
const LANE_COUNT = 2;
const TICK_MS = 16;
const TARGET_REPLAY_MS = 1500;

const STAGE_THEMES = [
  {
    background: '#FFFFFF',
    stage: '#F5F5F5',
    lane: '#FFFFFF',
    accent: '#000000',
    accentSoft: 'rgba(0, 0, 0, 0.08)',
    hitLine: '#000000',
    noteText: '#000000',
    noteBg: '#FFFFFF',
  },
];

const STAGE_MESSAGES = [
  'Tap the letter!',
  'Catch the letter!',
  'Tap when it falls!',
  'You can do it!',
];

const SUCCESS_MESSAGES = [
  'Yay!',
  'Great job!',
  'Wow!',
  'Awesome!',
  'Super!',
];

const MISS_MESSAGES = [
  'Try again!',
  'Almost!',
  'Tap the letter!',
];

type FallingNote = {
  id: string;
  lane: number;
  letter: string;
  y: number;
  isTarget: boolean;
};

const randomFrom = <T,>(items: T[]): T => {
  const index = Math.floor(Math.random() * items.length);
  return items[index];
};

const getRandomLetter = (exclude?: string): string => {
  const pool = ALPHABET.filter(letter => letter !== exclude);
  return pool[Math.floor(Math.random() * pool.length)] ?? ALPHABET[0];
};

import { NavigationProp, BaseScreenProps } from '../navigation/types';

export const MusicTilesScreen: React.FC<BaseScreenProps<'MusicTiles'>> = ({ navigation, route }) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();

  const [settings, setSettings] = useState<AppSettings | null>(null);
  const soundEnabled = settings?.soundEnabled ?? true;

  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [targetLetter, setTargetLetter] = useState(ALPHABET[0]);
  const [notes, setNotes] = useState<FallingNote[]>([]);
  const [themeIndex, setThemeIndex] = useState(0);
  const [statusMessage, setStatusMessage] = useState(STAGE_MESSAGES[0]);
  const [gameComplete, setGameComplete] = useState(false);
  const [introReady, setIntroReady] = useState(false);
  const [activeLane, setActiveLane] = useState<number | null>(null);
  const [showBurst, setShowBurst] = useState(false);
  const [tutorialNote, setTutorialNote] = useState<FallingNote | null>(null);

  const nextRoundTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const promptWordTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const statusTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const targetReplayTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tutorialTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tutorialInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const noteIdRef = useRef(0);
  const lastSpawnTimeRef = useRef(Date.now());
  const currentTargetRef = useRef(targetLetter);

  const safeHeight = height - insets.top - insets.bottom;
  const compactLayout = safeHeight < 760;
  const stageTheme = STAGE_THEMES[themeIndex];
  useMemo(
    () => ALPHABET_DATA.find(item => item.char === targetLetter)?.word ?? targetLetter,
    [targetLetter]
  );
  const boardHeight = Math.min(safeHeight * (compactLayout ? 0.66 : 0.68), isPad ? 640 : compactLayout ? 470 : 540);
  const tileSize = Math.min(width * (compactLayout ? 0.28 : 0.30), isPad ? 160 : compactLayout ? 120 : 140);
  const laneGap = isPad ? 18 : compactLayout ? 12 : 14;
  const boardPadding = isPad ? 20 : compactLayout ? 12 : 16;
  const laneWidth = Math.min(
    (width - spacing.xl * 2 - boardPadding * 2 - laneGap * (LANE_COUNT - 1)) / LANE_COUNT,
    isPad ? 200 : compactLayout ? 140 : 160
  );
  const hitZoneHeight = isPad ? 140 : compactLayout ? 112 : 120;
  const hitLineY = boardHeight - hitZoneHeight;
  const hitWindow = boardHeight;
  const baseSpeed = safeHeight * 0.045;
  const spawnInterval = 3200;

  const boardShake = useSharedValue(0);
  const handX = useSharedValue(0);
  const handY = useSharedValue(0);
  const handScale = useSharedValue(1);
  const handOpacity = useSharedValue(0);

  const boardShakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: boardShake.value }],
  }));

  const handStyle = useAnimatedStyle(() => ({
    opacity: handOpacity.value,
    transform: [
      { translateX: handX.value },
      { translateY: handY.value },
      { scale: handScale.value }
    ],
  }));

  const clearTimeoutRef = useCallback((ref: React.MutableRefObject<ReturnType<typeof setTimeout> | null>) => {
    if (ref.current) {
      clearTimeout(ref.current);
      ref.current = null;
    }
  }, []);

  const clearIntervalRef = useCallback((ref: React.MutableRefObject<ReturnType<typeof setInterval> | null>) => {
    if (ref.current) {
      clearInterval(ref.current);
      ref.current = null;
    }
  }, []);

  const setTemporaryMessage = useCallback((message: string) => {
    clearTimeoutRef(statusTimeout);
    setStatusMessage(message);
    statusTimeout.current = setTimeout(() => {
      setStatusMessage(randomFrom(STAGE_MESSAGES));
    }, 1200);
  }, [clearTimeoutRef]);

  const playPromptAudio = useCallback((letter: string, enabled: boolean) => {
    if (!enabled) return;
    clearTimeoutRef(promptWordTimeout);
    playLetterSound(letter, enabled);
  }, [clearTimeoutRef]);

  const scheduleReplayPrompt = useCallback(() => {
    clearTimeoutRef(targetReplayTimeout);
    if (gameComplete) return;
    targetReplayTimeout.current = setTimeout(() => {
      playPromptAudio(currentTargetRef.current, soundEnabled);
      scheduleReplayPrompt();
    }, TARGET_REPLAY_MS);
  }, [clearTimeoutRef, gameComplete, playPromptAudio, soundEnabled]);

  const startRound = useCallback((excludeLetter?: string) => {
    clearTimeoutRef(nextRoundTimeout);
    clearTimeoutRef(targetReplayTimeout);

    const nextTarget = getRandomLetter(excludeLetter);
    currentTargetRef.current = nextTarget;
    setTargetLetter(nextTarget);
    setThemeIndex(0);
    setStatusMessage(randomFrom(STAGE_MESSAGES));
    setNotes([]);
    setActiveLane(null);
    setShowBurst(false);
    lastSpawnTimeRef.current = Date.now() - spawnInterval;

    playPromptAudio(nextTarget, soundEnabled);
    scheduleReplayPrompt();
  }, [
    clearTimeoutRef,
    playPromptAudio,
    scheduleReplayPrompt,
    soundEnabled,
    spawnInterval,
    targetReplayTimeout,
  ]);

  const resetGame = useCallback(() => {
    setScore(0);
    setStreak(0);
    setGameComplete(false);
    startRound();
  }, [startRound]);

  useEffect(() => {
    currentTargetRef.current = targetLetter;
  }, [targetLetter]);

  useEffect(() => {
    return () => {
      clearTimeoutRef(nextRoundTimeout);
      clearTimeoutRef(promptWordTimeout);
      clearTimeoutRef(statusTimeout);
      clearTimeoutRef(targetReplayTimeout);
      clearTimeoutRef(tutorialTimeout);
      clearIntervalRef(tutorialInterval);
      boardShake.value = 0;
      stopSound();
    };
  }, [boardShake, clearIntervalRef, clearTimeoutRef]);

  useEffect(() => {
    if (!isFocused) {
      setIntroReady(false);
      playBackgroundMusic(false, 'play');
      clearTimeoutRef(nextRoundTimeout);
      clearTimeoutRef(promptWordTimeout);
      clearTimeoutRef(statusTimeout);
      clearTimeoutRef(targetReplayTimeout);
      stopSound();
      return;
    }

    loadSettings().then(loaded => {
      setSettings(loaded);
      setIntroReady(false);
      playBackgroundMusic(loaded.bgMusicEnabled, 'play');
      playScreenIntro('musicTiles', loaded.soundEnabled, () => {
        setIntroReady(true);
        setScore(0);
      });
    });
  }, [clearTimeoutRef, isFocused]);

  useEffect(() => {
    if (isFocused && !introReady && !gameComplete) {
      handOpacity.value = withTiming(1, { duration: 500 });
      handScale.value = 1;
      
      const animateHand = () => {
        if (introReady) return;

        // Position hand at bottom center first
        handX.value = 0;
        handY.value = boardHeight + 50;
        
        // Move hand to hit line in lane 0
        const lane = 0;
        const xPos = -laneWidth/2 - laneGap/2;
        handX.value = withTiming(xPos, { duration: 1000 });
        handY.value = withTiming(hitLineY + hitZoneHeight/2, { duration: 1000 });

        // Wait for movement to finish, then start note
        tutorialTimeout.current = setTimeout(() => {
          if (introReady) return;

          // Spawn tutorial note
          setTutorialNote({
            id: 'tutorial',
            lane,
            letter: targetLetter,
            y: -tileSize,
            isTarget: true,
          });

          // Duration for note to reach hit line (match game speed)
          const fallDuration = ((hitLineY + tileSize) / baseSpeed) * 1000;
          const fallInterval = 16;
          let elapsed = 0;
          
          tutorialInterval.current = setInterval(() => {
            elapsed += fallInterval;
            const progress = Math.min(elapsed / fallDuration, 1);
            const currentY = -tileSize + (hitLineY + tileSize) * progress;
            
            setTutorialNote(prev => prev ? { ...prev, y: currentY } : null);

            if (elapsed >= fallDuration) {
              clearIntervalRef(tutorialInterval);
              
              // Touch/Tap animation!
              handScale.value = withSequence(
                withTiming(0.8, { duration: 150 }), // Press down
                withTiming(1.2, { duration: 150 }), // Bounce up
                withTiming(1, { duration: 150 })    // Back to normal
              );
              
              setActiveLane(lane);
              setShowBurst(true);
              playSparkleSound(soundEnabled);
              playFeedbackSound(targetLetter, soundEnabled);
              playFeedbackSound('correct', soundEnabled);
              
              tutorialTimeout.current = setTimeout(() => {
                setActiveLane(null);
                setShowBurst(false);
                setTutorialNote(null);
                if (!introReady) {
                  tutorialTimeout.current = setTimeout(animateHand, 1000);
                }
              }, 800);
            }
          }, fallInterval);
        }, 1200);
      };
      
      animateHand();
      return () => {
        clearTimeoutRef(tutorialTimeout);
        clearIntervalRef(tutorialInterval);
        setTutorialNote(null);
      };
    } else {
      handOpacity.value = withTiming(0, { duration: 300 });
      clearTimeoutRef(tutorialTimeout);
      clearIntervalRef(tutorialInterval);
      setTutorialNote(null);
    }
  }, [baseSpeed, boardHeight, clearIntervalRef, clearTimeoutRef, gameComplete, hitLineY, hitZoneHeight, introReady, isFocused, laneGap, laneWidth, soundEnabled, targetLetter, tileSize]);

  useEffect(() => {
    if (!settings || !introReady || gameComplete || notes.length) return;
    startRound();
  }, [gameComplete, introReady, notes.length, settings, startRound]);

  useEffect(() => {
    if (!isFocused || gameComplete || !introReady) return;

    const interval = setInterval(() => {
      const now = Date.now();

      setNotes(prev => {
        let next = prev.map(note => ({ ...note, y: note.y + baseSpeed * (TICK_MS / 1000) }));
        next = next.filter(note => note.y <= boardHeight + tileSize);

        const hasTargetOnBoard = next.some(note => note.isTarget);
        if (!hasTargetOnBoard && now - lastSpawnTimeRef.current >= spawnInterval) {
          const lane = Math.floor(Math.random() * LANE_COUNT);
          next = [
            ...next,
            {
              id: `note-${noteIdRef.current++}`,
              lane,
              letter: currentTargetRef.current,
              y: -tileSize,
              isTarget: true,
            },
          ];
          lastSpawnTimeRef.current = now;
          playPromptAudio(currentTargetRef.current, soundEnabled);
        }

        return next;
      });
    }, TICK_MS);

    return () => clearInterval(interval);
  }, [
    baseSpeed,
    boardHeight,
    boardShake,
    gameComplete,
    introReady,
    isFocused,
    playPromptAudio,
    setTemporaryMessage,
    soundEnabled,
    spawnInterval,
    tileSize,
  ]);

  const finishWithSuccess = useCallback((excludeLetter: string) => {
    const nextScore = score + 1;
    setScore(nextScore);
    setStreak(prev => prev + 1);
    setShowBurst(true);
    setTemporaryMessage(randomFrom(SUCCESS_MESSAGES));
    playSparkleSound(soundEnabled);
    playLetterSound(targetLetter, soundEnabled);
    playLetterSound('correct', soundEnabled);

    if (nextScore >= WIN_TARGET) {
      setGameComplete(true);
      clearTimeoutRef(targetReplayTimeout);
      setNotes([]);
      return;
    }

    clearTimeoutRef(nextRoundTimeout);
    nextRoundTimeout.current = setTimeout(() => {
      startRound(excludeLetter);
    }, 850);
  }, [
    clearTimeoutRef,
    score,
    setTemporaryMessage,
    soundEnabled,
    startRound,
    targetReplayTimeout,
  ]);

  const handleLanePress = useCallback((lane: number) => {
    if (gameComplete) return;

    setActiveLane(lane);
    setTimeout(() => {
      setActiveLane(current => (current === lane ? null : current));
    }, 120);

    const laneNotes = notes
      .filter(note => note.lane === lane)
      .sort((a, b) => Math.abs(a.y - hitLineY) - Math.abs(b.y - hitLineY));
    const candidate = laneNotes[0];

    if (!candidate) {
      return;
    }

    setNotes(prev => prev.filter(note => note.id !== candidate.id));

    if (candidate.isTarget) {
      finishWithSuccess(targetLetter);
    }
  }, [
    finishWithSuccess,
    gameComplete,
    hitLineY,
    notes,
    targetLetter,
  ]);

  const handleRepeat = useCallback(() => {
    playPromptAudio(targetLetter, soundEnabled);
  }, [playPromptAudio, soundEnabled, targetLetter]);

  const laneNotes = Array.from({ length: LANE_COUNT }, (_, lane) =>
    notes.filter(note => note.lane === lane)
  );

  return (
    <View style={styles.container}>
      <ImageBackground source={BACKGROUND} style={styles.backgroundImage} resizeMode="cover">
        <View style={styles.overlay} />
        <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
          <View style={styles.header}>
            <PrimaryButton
              label="Back"
              onPress={() => navigation.goBack()}
              variant="secondary"
              size="small"
              style={styles.headerButton}
            />
            <View style={styles.headerTextWrap}>
              <Text style={styles.title}>ABC Music Tiles</Text>
              <Text style={styles.subtitle}>
                {gameComplete ? 'You did it!' : statusMessage}
              </Text>
            </View>
            <View style={[styles.scoreBadge, { backgroundColor: stageTheme.accent }]}>
              <Text style={styles.scoreText}>{score}/{WIN_TARGET}</Text>
              <Text style={styles.scoreLabel}>Hits</Text>
            </View>
          </View>

          <View style={[styles.content, compactLayout && styles.contentCompact]}>
            <View style={[styles.controlRow, { backgroundColor: stageTheme.background }]}>
              <View style={styles.controlTextWrap}>
                <Text style={styles.controlLabel}>Target</Text>
                <Text style={[styles.controlLetter, { color: stageTheme.accent }]}>{targetLetter}</Text>
                <Text style={styles.controlMeta}>Tap when it falls!</Text>
              </View>
              <PrimaryButton
                label="Hear It"
                onPress={handleRepeat}
                variant="accent"
                size="small"
                style={compactLayout ? styles.hearButtonCompact : styles.hearButton}
              />
            </View>

            <Animated.View style={[styles.boardShell, compactLayout && styles.boardShellCompact, boardShakeStyle, { backgroundColor: stageTheme.stage }]}>
              <View style={styles.boardHeader}>
                <Text style={[styles.boardTitle, compactLayout && styles.boardTitleCompact]}>Tap the falling letter!</Text>
              </View>

              <View style={[styles.board, { height: boardHeight }]}>
                <View style={[styles.hitLine, { top: hitLineY, backgroundColor: stageTheme.hitLine }]} />
                {showBurst ? (
                  <View style={styles.burstBadge} pointerEvents="none">
                    <Text style={styles.burstText}>Great!</Text>
                  </View>
                ) : null}

                <Animated.View style={[styles.tutorialHand, handStyle]} pointerEvents="none">
                  <Text style={styles.handEmoji}>👆</Text>
                </Animated.View>

                <View style={[styles.lanesRow, { paddingHorizontal: boardPadding, columnGap: laneGap }]}>
                  {laneNotes.map((laneItems, lane) => (
                    <TouchableOpacity
                      key={`lane-${lane}`}
                      style={[
                        styles.lane,
                        {
                          width: laneWidth,
                          backgroundColor: stageTheme.lane,
                          borderColor: activeLane === lane ? stageTheme.accent : 'rgba(44, 62, 80, 0.12)',
                        },
                        activeLane === lane && styles.activeLane,
                      ]}
                      activeOpacity={0.92}
                      onPress={() => handleLanePress(lane)}
                    >
                      <Text style={[styles.laneLabel, compactLayout && styles.laneLabelCompact]}>TAP!</Text>
                      {/* Render Tutorial Note */}
                      {tutorialNote && tutorialNote.lane === lane && (
                        <View
                          style={[
                            styles.noteTile,
                            {
                              width: tileSize,
                              height: tileSize,
                              top: tutorialNote.y,
                              backgroundColor: stageTheme.noteBg,
                              borderColor: stageTheme.accent,
                            },
                          ]}
                          pointerEvents="none"
                        >
                          <Text
                            style={[
                              styles.noteLetter,
                              compactLayout && styles.noteLetterCompact,
                              { color: stageTheme.noteText },
                              tutorialNote.y + tileSize >= hitLineY && tutorialNote.y <= hitLineY && { color: '#FFE66D' },
                            ]}
                          >
                            {tutorialNote.letter}
                          </Text>
                        </View>
                      )}
                      {laneItems.map(note => (
                        <View
                          key={note.id}
                          style={[
                            styles.noteTile,
                            {
                              width: tileSize,
                              height: tileSize,
                              top: note.y,
                              backgroundColor: stageTheme.noteBg,
                              borderColor: stageTheme.accent,
                            },
                          ]}
                          pointerEvents="none"
                        >
                          <Text
                            style={[
                              styles.noteLetter,
                              compactLayout && styles.noteLetterCompact,
                              { color: stageTheme.noteText },
                              note.y + tileSize >= hitLineY && note.y <= hitLineY && { color: '#FFE66D' },
                            ]}
                          >
                            {note.letter}
                          </Text>
                        </View>
                      ))}
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </Animated.View>
          </View>

          {gameComplete ? (
            <View style={styles.winOverlay}>
              <View style={styles.winCard}>
                <Text style={styles.winTitle}>You Did It!</Text>
                <Text style={styles.winSubtitle}>Wow! Great job!</Text>
                <Text style={styles.winScore}>{score}/{WIN_TARGET}</Text>
                <PrimaryButton
                  label="Play Again"
                  onPress={resetGame}
                  variant="accent"
                  size="large"
                  style={styles.winButton}
                />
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
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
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
    fontWeight: '900',
  },
  subtitle: {
    ...typography.body,
    color: colors.textLight,
    textAlign: 'center',
  },
  scoreBadge: {
    minWidth: 78,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 20,
    alignItems: 'center',
  },
  scoreText: {
    color: '#FFF',
    fontSize: isPad ? 24 : 18,
    fontWeight: '800',
  },
  scoreLabel: {
    color: '#FFF',
    fontSize: isPad ? 14 : 12,
    marginTop: 2,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  contentCompact: {
    gap: spacing.md,
    paddingBottom: spacing.lg,
  },
  controlRow: {
    borderRadius: 24,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  controlTextWrap: {
    flex: 1,
  },
  controlLabel: {
    ...typography.caption,
    color: colors.textLight,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  controlLetter: {
    fontSize: isPad ? 42 : 30,
    lineHeight: isPad ? 46 : 34,
    fontWeight: '900',
  },
  controlMeta: {
    ...typography.caption,
    color: colors.textLight,
    fontWeight: '700',
  },
  hearButton: {
    minHeight: 34,
  },
  hearButtonCompact: {
    minHeight: 28,
  },
  boardShell: {
    flex: 1,
    borderRadius: 30,
    padding: spacing.lg,
  },
  boardShellCompact: {
    padding: spacing.md,
  },
  boardHeader: {
    marginBottom: spacing.md,
  },
  boardTitle: {
    ...typography.bodyLarge,
    color: colors.text,
    fontWeight: '800',
    textAlign: 'center',
    fontSize: isPad ? 28 : 22,
    lineHeight: isPad ? 34 : 28,
  },
  boardTitleCompact: {
    fontSize: isPad ? 24 : 19,
    lineHeight: isPad ? 30 : 24,
  },
  board: {
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    overflow: 'hidden',
    position: 'relative',
  },
  hitLine: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    height: 6,
    borderRadius: 999,
    zIndex: 3,
  },
  burstBadge: {
    position: 'absolute',
    top: spacing.md,
    alignSelf: 'center',
    zIndex: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 999,
    backgroundColor: '#FFFFFFDD',
  },
  burstText: {
    ...typography.bodyLarge,
    color: colors.success,
    fontWeight: '900',
  },
  lanesRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  lane: {
    flex: 1,
    borderRadius: 24,
    borderWidth: 3,
    position: 'relative',
    overflow: 'hidden',
  },
  activeLane: {
    transform: [{ scale: 0.98 }],
  },
  laneLabel: {
    ...typography.caption,
    color: colors.textLight,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  laneLabelCompact: {
    marginTop: spacing.xs,
    fontSize: isPad ? 13 : 10,
  },
  noteTile: {
    position: 'absolute',
    alignSelf: 'center',
    borderRadius: 24,
    borderWidth: 4,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  noteLetter: {
    fontSize: isPad ? 58 : 44,
    fontWeight: '900',
    color: colors.text,
  },
  noteLetterCompact: {
    fontSize: isPad ? 52 : 36,
  },
  targetNoteLetter: {
    color: '#FFFFFF',
  },
  winOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  winCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    padding: spacing.xl,
    alignItems: 'center',
  },
  winTitle: {
    ...typography.h2,
    color: colors.text,
    fontWeight: '900',
    textAlign: 'center',
  },
  winSubtitle: {
    ...typography.bodyLarge,
    color: colors.textLight,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  winScore: {
    ...typography.h3,
    color: colors.primary,
    fontWeight: '900',
    marginTop: spacing.lg,
  },
  winButton: {
    alignSelf: 'stretch',
    marginTop: spacing.lg,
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
    zIndex: 10,
  },
  handEmoji: {
    fontSize: isPad ? 80 : 60,
  },
});
