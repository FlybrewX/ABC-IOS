import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  ImageBackground,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Svg, { Circle, Defs, Mask, Rect } from 'react-native-svg';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { playBackgroundMusic, playLetterSound, playScreenIntro, playSparkleSound, playWordSound, stopSound } from '../audio/audio';
import { loadSettings, AppSettings } from '../storage/settings';
import { ALPHABET_DATA } from '../data/letters';
import { LETTER_IMAGES, LETTER_IMAGE_KEYS } from '../data/letterImages';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import { isPad } from '../utils/device';
import { PrimaryButton } from '../components/PrimaryButton';
import { BaseScreenProps } from '../navigation/types';

const BACKGROUND = require('../../assets/images/background.png');
const WIN_TARGET = 10;
const REVEAL_THRESHOLD = 0.5;
const GRID_COLS = 12;
const GRID_ROWS = 16;
const REGROW_IDLE_MS = 4000;
const REGROW_TICK_MS = 1200;
const REGROW_REMOVE_PER_TICK = 2;
const REGROW_FLOOR_RATIO = 0.5; // never erase below half of cleaned area
const SPARKLE_LIFETIME_MS = 700;
const SPARKLE_EMOJIS = ['✨', '⭐', '💫', '🌟'];

type ToolKind = 'finger' | 'sponge' | 'squeegee' | 'wand';
type ToolConfig = {
  kind: ToolKind;
  label: string;
  emoji: string;
  radius: number;
  sparkleColor: string;
};

const TOOLS: ToolConfig[] = [
  { kind: 'finger',  label: 'Finger',   emoji: '👆', radius: isPad ? 70 : 55, sparkleColor: '#FFD86B' },
  { kind: 'sponge',  label: 'Sponge',   emoji: '🧽', radius: isPad ? 95 : 75, sparkleColor: '#79D6F0' },
  { kind: 'squeegee',label: 'Squeegee', emoji: '🪣', radius: isPad ? 110 : 90, sparkleColor: '#9CE6A0' },
  { kind: 'wand',    label: 'Magic Wand', emoji: '🪄', radius: isPad ? 130 : 105, sparkleColor: '#F7A6E0' },
];

const getToolForRound = (roundIndex: number): ToolConfig => {
  if (roundIndex >= 9) return TOOLS[3];
  if (roundIndex >= 6) return TOOLS[2];
  if (roundIndex >= 3) return TOOLS[1];
  return TOOLS[0];
};

const shuffle = <T,>(items: T[]): T[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const getWordForLetter = (letter: string) =>
  ALPHABET_DATA.find(item => item.char === letter)?.word ?? letter;

type WipePoint = { x: number; y: number; r: number };

const CHEER_MESSAGES = ['Yay!', 'Good job!', 'Wow!', 'Amazing!', 'Super!', 'You did it!'];
const CONFETTI_EMOJIS = ['🎉', '🎊', '⭐', '✨', '🌈', '💖', '🎈', '🌟'];

const ConfettiPiece: React.FC<{ x: number; emoji: string; delay: number; fallHeight: number }> = ({ x, emoji, delay, fallHeight }) => {
  const translateY = useSharedValue(-40);
  const translateX = useSharedValue(0);
  const rotate = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 200 });
    translateY.value = withTiming(fallHeight, { duration: 2200 + Math.random() * 800, easing: Easing.in(Easing.quad) });
    translateX.value = withRepeat(
      withSequence(
        withTiming((Math.random() - 0.5) * 60, { duration: 600 + Math.random() * 400 }),
        withTiming((Math.random() - 0.5) * 60, { duration: 600 + Math.random() * 400 }),
      ),
      -1,
      true,
    );
    rotate.value = withRepeat(withTiming(360, { duration: 1200 + Math.random() * 800, easing: Easing.linear }), -1, false);
    setTimeout(() => {
      opacity.value = withTiming(0, { duration: 400 });
    }, 2400);
  }, [fallHeight, opacity, rotate, translateX, translateY]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateX: x + translateX.value },
      { translateY: translateY.value },
      { rotate: `${rotate.value}deg` },
    ],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.confetti, style]}>
      <Text style={styles.confettiText}>{emoji}</Text>
    </Animated.View>
  );
};

const CheerBubble: React.FC<{ message: string }> = ({ message }) => {
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    scale.value = withSequence(
      withSpring(1.2, { damping: 6, stiffness: 140 }),
      withTiming(1, { duration: 200 }),
      withTiming(1, { duration: 800 }),
      withTiming(0.5, { duration: 300 }),
    );
    opacity.value = withSequence(
      withTiming(1, { duration: 200 }),
      withTiming(1, { duration: 1000 }),
      withTiming(0, { duration: 300 }),
    );
  }, [opacity, scale]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.cheerBubble, style]}>
      <Text style={styles.cheerText}>{message}</Text>
    </Animated.View>
  );
};

const SparkleBurst: React.FC<{ x: number; y: number; emoji: string; color: string }> = ({ x, y, emoji, color }) => {
  const scale = useSharedValue(0);
  const opacity = useSharedValue(1);
  const translateY = useSharedValue(0);

  useEffect(() => {
    scale.value = withSequence(
      withTiming(1.2, { duration: 220 }),
      withTiming(0.6, { duration: 480 }),
    );
    translateY.value = withTiming(-30 - Math.random() * 20, { duration: 700 });
    opacity.value = withSequence(
      withTiming(1, { duration: 100 }),
      withTiming(0, { duration: 600 }),
    );
  }, [opacity, scale, translateY]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateX: x - 12 },
      { translateY: y - 12 + translateY.value },
      { scale: scale.value },
    ],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.sparkle, style]}>
      <Text style={[styles.sparkleText, { color }]}>{emoji}</Text>
    </Animated.View>
  );
};

export const CleanLetterScreen: React.FC<BaseScreenProps<'CleanLetter'>> = ({ navigation }) => {
  const isFocused = useIsFocused();
  const { width, height } = useWindowDimensions();

  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [queue, setQueue] = useState<string[]>([]);
  const [currentLetter, setCurrentLetter] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [gameComplete, setGameComplete] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [wipePoints, setWipePoints] = useState<WipePoint[]>([]);
  const [boardSize, setBoardSize] = useState({ w: 0, h: 0 });
  const [sparkles, setSparkles] = useState<{ id: number; x: number; y: number; emoji: string; color: string }[]>([]);
  const [confetti, setConfetti] = useState<{ id: number; x: number; emoji: string; delay: number }[]>([]);
  const [cheerMessage, setCheerMessage] = useState<string | null>(null);

  const visitedCells = useRef<Set<string>>(new Set());
  const letterAudioPlayed = useRef(false);
  const advanceTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const regrowInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastWipeTimestamp = useRef<number>(0);
  const sparkleIdRef = useRef(0);
  const confettiIdRef = useRef(0);
  const revealInFlightRef = useRef(false);

  const tool = useMemo(() => getToolForRound(score), [score]);

  // Tutorial hand
  const handX = useSharedValue(0);
  const handY = useSharedValue(0);
  const handOpacity = useSharedValue(0);

  // Picture pop animation
  const pictureScale = useSharedValue(0);
  const pictureOpacity = useSharedValue(0);

  // Letter pulse
  const letterScale = useSharedValue(1);

  const soundEnabled = settings?.soundEnabled ?? true;

  const boardWidth = Math.min(width * 0.92, isPad ? 720 : 520);
  const boardHeight = Math.min(height * 0.7, isPad ? 720 : 540);
  const visibleSparkles = useMemo(() => {
    const byId = new Map(sparkles.map(item => [item.id, item]));
    return Array.from(byId.values());
  }, [sparkles]);
  const visibleConfetti = useMemo(() => {
    const byId = new Map(confetti.map(item => [item.id, item]));
    return Array.from(byId.values());
  }, [confetti]);

  const buildQueue = useCallback(() => {
    return shuffle(LETTER_IMAGE_KEYS).slice(0, WIN_TARGET);
  }, []);

  const startNextLetter = useCallback((nextQueue: string[]) => {
    if (advanceTimeout.current) {
      clearTimeout(advanceTimeout.current);
      advanceTimeout.current = null;
    }
    const [next, ...rest] = nextQueue;
    if (!next) {
      setGameComplete(true);
      setCurrentLetter(null);
      return;
    }
    revealInFlightRef.current = false;
    visitedCells.current = new Set();
    letterAudioPlayed.current = false;
    setWipePoints([]);
    setSparkles([]);
    setConfetti([]);
    setCheerMessage(null);
    setRevealed(false);
    pictureScale.value = 0;
    pictureOpacity.value = 0;
    letterScale.value = 1;
    setQueue(rest);
    setCurrentLetter(next);
  }, [letterScale, pictureOpacity, pictureScale]);

  const resetGame = useCallback(() => {
    setScore(0);
    setGameComplete(false);
    const nq = buildQueue();
    startNextLetter(nq);
  }, [buildQueue, startNextLetter]);

  useEffect(() => {
    if (!isFocused) {
      playBackgroundMusic(false, 'play');
      stopSound();
      return;
    }
    loadSettings().then(loaded => {
      setSettings(loaded);
      playBackgroundMusic(loaded.bgMusicEnabled, 'play');
      playScreenIntro('cleanLetter', loaded.soundEnabled);
    });
  }, [isFocused]);

  useEffect(() => {
    if (isFocused && !currentLetter && !gameComplete && queue.length === 0) {
      const nq = buildQueue();
      startNextLetter(nq);
    }
  }, [buildQueue, currentLetter, gameComplete, isFocused, queue.length, startNextLetter]);

  useEffect(() => {
    return () => {
      if (advanceTimeout.current) clearTimeout(advanceTimeout.current);
      if (regrowInterval.current) clearInterval(regrowInterval.current);
      stopSound();
    };
  }, []);

  // Fog re-grow effect — only for sponge+ tools (rounds 4+)
  useEffect(() => {
    if (regrowInterval.current) {
      clearInterval(regrowInterval.current);
      regrowInterval.current = null;
    }
    // Only squeegee+ rounds get regrow. Finger & sponge are pressure-free.
    if (!currentLetter || revealed || tool.kind === 'finger' || tool.kind === 'sponge') return;

    const peakWipeCountRef = { count: 0 };

    regrowInterval.current = setInterval(() => {
      const idleFor = Date.now() - lastWipeTimestamp.current;
      if (idleFor < REGROW_IDLE_MS) return;
      setWipePoints(prev => {
        if (prev.length === 0) return prev;
        if (prev.length > peakWipeCountRef.count) peakWipeCountRef.count = prev.length;
        const floor = Math.ceil(peakWipeCountRef.count * REGROW_FLOOR_RATIO);
        if (prev.length <= floor) return prev;
        const removeCount = Math.min(REGROW_REMOVE_PER_TICK, prev.length - floor);
        const next = prev.slice(removeCount);
        // Rebuild visited cells from remaining points
        const cellW = boardSize.w / GRID_COLS;
        const cellH = boardSize.h / GRID_ROWS;
        if (cellW > 0 && cellH > 0) {
          const visited = new Set<string>();
          next.forEach(p => {
            const reach = Math.ceil(p.r / Math.min(cellW, cellH));
            const cx = Math.floor(p.x / cellW);
            const cy = Math.floor(p.y / cellH);
            for (let dy = -reach; dy <= reach; dy += 1) {
              for (let dx = -reach; dx <= reach; dx += 1) {
                const gx = cx + dx;
                const gy = cy + dy;
                if (gx < 0 || gy < 0 || gx >= GRID_COLS || gy >= GRID_ROWS) continue;
                const px = (gx + 0.5) * cellW;
                const py = (gy + 0.5) * cellH;
                if ((px - p.x) ** 2 + (py - p.y) ** 2 <= p.r * p.r) {
                  visited.add(`${gx},${gy}`);
                }
              }
            }
          });
          visitedCells.current = visited;
        }
        return next;
      });
    }, REGROW_TICK_MS);

    return () => {
      if (regrowInterval.current) {
        clearInterval(regrowInterval.current);
        regrowInterval.current = null;
      }
    };
  }, [boardSize.h, boardSize.w, currentLetter, revealed, tool.kind]);

  const handleReveal = useCallback(() => {
    if (revealInFlightRef.current || revealed || !currentLetter) return;
    revealInFlightRef.current = true;
    setRevealed(true);
    pictureScale.value = withSpring(1, { damping: 8, stiffness: 120 });
    pictureOpacity.value = withTiming(1, { duration: 300 });
    letterScale.value = withSequence(
      withTiming(1.15, { duration: 200 }),
      withSpring(1, { damping: 6 }),
    );
    playSparkleSound(soundEnabled);
    setTimeout(() => {
      playWordSound(currentLetter, soundEnabled);
    }, 200);
    setScore(prev => prev + 1);

    // Between-round celebration
    const isFinalRound = score + 1 >= WIN_TARGET;
    const isMagicWandRound = score >= 9; // round 10
    const cheer = CHEER_MESSAGES[Math.floor(Math.random() * CHEER_MESSAGES.length)];
    setCheerMessage(cheer);
    setTimeout(() => setCheerMessage(null), 1700);

    // Confetti — extra rich on Magic Wand (round 10) and final round
    const pieceCount = isMagicWandRound || isFinalRound ? 36 : 14;
    const newPieces = Array.from({ length: pieceCount }).map((_, i) => ({
      id: ++confettiIdRef.current,
      x: Math.random() * Math.max(boardSize.w, 1),
      emoji: CONFETTI_EMOJIS[Math.floor(Math.random() * CONFETTI_EMOJIS.length)],
      delay: Math.random() * 400,
    }));
    setConfetti(prev => {
      const byId = new Map(prev.map(item => [item.id, item]));
      newPieces.forEach(item => byId.set(item.id, item));
      return Array.from(byId.values());
    });
    setTimeout(() => {
      setConfetti(prev => prev.filter(p => !newPieces.find(np => np.id === p.id)));
    }, 3500);

    advanceTimeout.current = setTimeout(() => {
      startNextLetter(queue);
    }, 2200);
  }, [boardSize.w, currentLetter, letterScale, pictureOpacity, pictureScale, queue, revealed, score, soundEnabled, startNextLetter]);

  const spawnSparkle = useCallback((x: number, y: number) => {
    const id = ++sparkleIdRef.current;
    const emoji = SPARKLE_EMOJIS[Math.floor(Math.random() * SPARKLE_EMOJIS.length)];
    const jitterX = x + (Math.random() - 0.5) * tool.radius * 0.7;
    const jitterY = y + (Math.random() - 0.5) * tool.radius * 0.7;
    setSparkles(prev => {
      const next = [...prev.slice(-30), { id, x: jitterX, y: jitterY, emoji, color: tool.sparkleColor }];
      const byId = new Map(next.map(item => [item.id, item]));
      return Array.from(byId.values());
    });
    setTimeout(() => {
      setSparkles(prev => prev.filter(s => s.id !== id));
    }, SPARKLE_LIFETIME_MS);
  }, [tool.radius, tool.sparkleColor]);

  const addWipe = useCallback((x: number, y: number) => {
    if (revealed || !currentLetter) return;
    handOpacity.value = withTiming(0, { duration: 200 });
    lastWipeTimestamp.current = Date.now();

    const radius = tool.radius;
    setWipePoints(prev => [...prev, { x, y, r: radius }]);
    spawnSparkle(x, y);

    const cellW = boardSize.w / GRID_COLS;
    const cellH = boardSize.h / GRID_ROWS;
    if (cellW > 0 && cellH > 0) {
      const reach = Math.ceil(radius / Math.min(cellW, cellH));
      const cx = Math.floor(x / cellW);
      const cy = Math.floor(y / cellH);
      for (let dy = -reach; dy <= reach; dy += 1) {
        for (let dx = -reach; dx <= reach; dx += 1) {
          const gx = cx + dx;
          const gy = cy + dy;
          if (gx < 0 || gy < 0 || gx >= GRID_COLS || gy >= GRID_ROWS) continue;
          const px = (gx + 0.5) * cellW;
          const py = (gy + 0.5) * cellH;
          if ((px - x) ** 2 + (py - y) ** 2 <= radius * radius) {
            visitedCells.current.add(`${gx},${gy}`);
          }
        }
      }

      const total = GRID_COLS * GRID_ROWS;
      const ratio = visitedCells.current.size / total;

      if (!letterAudioPlayed.current && ratio > 0.2) {
        letterAudioPlayed.current = true;
        playLetterSound(currentLetter, soundEnabled);
      }

      if (ratio >= REVEAL_THRESHOLD) {
        handleReveal();
      }
    }
  }, [boardSize.h, boardSize.w, currentLetter, handOpacity, handleReveal, revealed, soundEnabled, spawnSparkle, tool.radius]);

  const panGesture = useMemo(() => Gesture.Pan()
    .minDistance(8)
    .onUpdate(e => {
      'worklet';
      runOnJS(addWipe)(e.x, e.y);
    }), [addWipe]);

  // Tutorial loop: animate hand wiping when no progress yet
  useEffect(() => {
    if (!currentLetter || revealed || wipePoints.length > 0 || boardSize.w === 0) {
      handOpacity.value = withTiming(0, { duration: 200 });
      return;
    }

    const startX = boardSize.w * 0.3;
    const endX = boardSize.w * 0.7;
    const midY = boardSize.h * 0.5;
    handX.value = startX;
    handY.value = midY;
    handOpacity.value = withTiming(1, { duration: 400 });
    handX.value = withRepeat(
      withSequence(
        withTiming(endX, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
        withTiming(startX, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );
    handY.value = withRepeat(
      withSequence(
        withTiming(midY - 30, { duration: 550, easing: Easing.inOut(Easing.ease) }),
        withTiming(midY + 30, { duration: 550, easing: Easing.inOut(Easing.ease) }),
        withTiming(midY, { duration: 550, easing: Easing.inOut(Easing.ease) }),
        withTiming(midY, { duration: 550 }),
      ),
      -1,
      false,
    );
  }, [boardSize.h, boardSize.w, currentLetter, handOpacity, handX, handY, revealed, wipePoints.length]);

  const handStyle = useAnimatedStyle(() => ({
    opacity: handOpacity.value,
    transform: [
      { translateX: handX.value - 24 },
      { translateY: handY.value - 18 },
    ],
  }));

  const pictureStyle = useAnimatedStyle(() => ({
    opacity: pictureOpacity.value,
    transform: [{ scale: pictureScale.value }],
  }));

  const letterStyle = useAnimatedStyle(() => ({
    transform: [{ scale: letterScale.value }],
  }));

  const word = currentLetter ? getWordForLetter(currentLetter) : '';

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
            <View style={styles.headerCopy}>
              <Text style={styles.title}>Swipe to Clean</Text>
              <Text style={styles.subtitle}>
                {gameComplete ? 'You cleaned them all!' : 'Swipe the fog to reveal the letter'}
              </Text>
            </View>
            <View style={styles.scoreBadge}>
              <Text style={styles.scoreLabel}>Letters</Text>
              <Text style={styles.scoreValue}>{score}/{WIN_TARGET}</Text>
            </View>
          </View>

          <View style={styles.content}>
            <GestureDetector gesture={panGesture}>
              <View
                style={[styles.board, { width: boardWidth, height: boardHeight }]}
                onLayout={e => {
                  const { width: w, height: h } = e.nativeEvent.layout;
                  setBoardSize({ w, h });
                }}
              >
                {/* Reveal layer */}
                {currentLetter ? (
                  <View style={styles.revealLayer}>
                    <Animated.Text style={[styles.bigLetter, letterStyle]}>
                      {currentLetter}
                    </Animated.Text>
                    <Animated.View style={[styles.pictureWrap, pictureStyle]}>
                      <Image
                        source={LETTER_IMAGES[currentLetter]}
                        style={styles.picture}
                        resizeMode="contain"
                      />
                      <Text style={styles.wordText}>{word}</Text>
                    </Animated.View>
                  </View>
                ) : null}

                {/* Fog overlay with mask */}
                {boardSize.w > 0 && boardSize.h > 0 ? (
                  <Svg
                    style={StyleSheet.absoluteFill}
                    width={boardSize.w}
                    height={boardSize.h}
                    pointerEvents="none"
                  >
                    <Defs>
                      <Mask id="fogMask" x="0" y="0" width={boardSize.w} height={boardSize.h}>
                        <Rect x="0" y="0" width={boardSize.w} height={boardSize.h} fill="white" />
                        {wipePoints.map((p, i) => (
                          <Circle key={i} cx={p.x} cy={p.y} r={p.r} fill="black" />
                        ))}
                      </Mask>
                    </Defs>
                    <Rect
                      x="0"
                      y="0"
                      width={boardSize.w}
                      height={boardSize.h}
                      fill="#CFE6F2"
                      mask="url(#fogMask)"
                    />
                  </Svg>
                ) : null}

                {!revealed && wipePoints.length === 0 ? (
                  <View pointerEvents="none" style={styles.fogHint}>
                    <Text style={styles.fogHintText}>Swipe to clean!</Text>
                  </View>
                ) : null}

                {visibleSparkles.map(s => (
                  <SparkleBurst key={s.id} x={s.x} y={s.y} emoji={s.emoji} color={s.color} />
                ))}

                <Animated.View pointerEvents="none" style={[styles.tutorialHand, handStyle]}>
                  <Text style={styles.tutorialHandText}>{tool.emoji}</Text>
                </Animated.View>

                <View pointerEvents="none" style={styles.toolBadge}>
                  <Text style={styles.toolBadgeEmoji}>{tool.emoji}</Text>
                </View>

                {visibleConfetti.map(piece => (
                  <ConfettiPiece
                    key={piece.id}
                    x={piece.x}
                    emoji={piece.emoji}
                    delay={piece.delay}
                    fallHeight={boardSize.h + 60}
                  />
                ))}

                {cheerMessage ? <CheerBubble key={cheerMessage + score} message={cheerMessage} /> : null}
              </View>
            </GestureDetector>
          </View>
        </SafeAreaView>

        {gameComplete ? (
          <View style={styles.winOverlay}>
            <View style={styles.winCard}>
              <Text style={styles.winTitle}>Amazing!</Text>
              <Text style={styles.winSubtitle}>You cleaned all 10 letters!</Text>
              <Text style={styles.winScore}>{score}/{WIN_TARGET}</Text>
              <PrimaryButton
                label="Play Again"
                onPress={resetGame}
                variant="accent"
                size="large"
                style={styles.winButton}
              />
              <PrimaryButton
                label="Back"
                onPress={() => navigation.goBack()}
                variant="secondary"
                size="small"
              />
            </View>
          </View>
        ) : null}
      </ImageBackground>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  backgroundImage: { flex: 1, width: '100%', height: '100%' },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  headerButton: { minWidth: 86 },
  headerCopy: { flex: 1, alignItems: 'center' },
  title: {
    ...typography.h2,
    color: colors.text,
    fontWeight: '900',
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    color: colors.textLight,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  scoreBadge: {
    minWidth: 112,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#E4EEF4',
    alignItems: 'center',
  },
  scoreLabel: {
    ...typography.caption,
    color: colors.textLight,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  scoreValue: {
    ...typography.h3,
    color: colors.secondary,
    fontWeight: '900',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  board: {
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#D8EEF2',
    overflow: 'hidden',
    shadowColor: '#5B6C7A',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 22,
    elevation: 10,
  },
  revealLayer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
  },
  bigLetter: {
    fontSize: isPad ? 280 : 110,
    lineHeight: isPad ? 300 : 124,
    fontWeight: '900',
    color: colors.primary,
    textAlign: 'center',
  },
  pictureWrap: {
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  picture: {
    width: isPad ? 160 : 72,
    height: isPad ? 160 : 72,
  },
  wordText: {
    ...typography.h2,
    color: colors.text,
    fontWeight: '900',
    marginTop: spacing.sm,
  },
  fogHint: {
    position: 'absolute',
    top: '45%',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  fogHintText: {
    ...typography.h3,
    color: colors.text,
    fontWeight: '900',
    backgroundColor: 'rgba(255,255,255,0.6)',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 20,
  },
  tutorialHand: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tutorialHandText: { fontSize: 44 },
  sparkle: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sparkleText: {
    fontSize: 22,
    textShadowColor: 'rgba(255,255,255,0.9)',
    textShadowRadius: 6,
  },
  toolBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderWidth: 2,
    borderColor: '#E4EEF4',
  },
  toolBadgeEmoji: { fontSize: 30 },
  confetti: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confettiText: {
    fontSize: 28,
  },
  cheerBubble: {
    position: 'absolute',
    top: '20%',
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 30,
    backgroundColor: '#FFE6A8',
    borderWidth: 3,
    borderColor: '#FFB86B',
    shadowColor: '#5B6C7A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  cheerText: {
    fontSize: isPad ? 56 : 40,
    fontWeight: '900',
    color: '#D86A1A',
    textAlign: 'center',
  },
  winOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255,255,255,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  winCard: {
    width: '100%',
    maxWidth: 460,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    padding: spacing.xl,
    borderWidth: 2,
    borderColor: '#E5EEF2',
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
    ...typography.h1,
    color: colors.secondary,
    fontWeight: '900',
    marginTop: spacing.lg,
  },
  winButton: {
    alignSelf: 'stretch',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
});
