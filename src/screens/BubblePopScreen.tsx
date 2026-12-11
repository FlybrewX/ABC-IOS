import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ImageBackground,
  useWindowDimensions,
  TouchableOpacity,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { ICONS } from '../data/iconImages';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  withSpring,
  runOnJS,
  type SharedValue,
} from 'react-native-reanimated';
import { 
  playLetterSound, 
  playBackgroundMusic,
  playAlphabetSong,
  playScreenIntro,
  stopSound,
  stopAlphabetSong,
  playSparkleSound,
} from '../audio/audio';
import { loadSettings, AppSettings } from '../storage/settings';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { getIsCompactLandscape, isPad } from '../utils/device';
import { ALPHABET, ALPHABET_DATA } from '../data/letters';
import { PrimaryButton } from '../components/PrimaryButton';

interface Bubble {
  id: string;
  letter: string;
  x: number;
  yIndex: number; // Index into the shared values array
  size: number;
  speed: number;
  isPopped: boolean;
}

interface WrongBoom {
  id: string;
  x: number;
  y: number;
  size: number;
  /** 'pop' = a correct pop (splash + letter), otherwise a soft wrong puff. */
  kind?: 'pop' | 'wrong';
  letter?: string;
}

const BUBBLE_COUNT = 4;
const WIN_TARGET = 10;

import { BaseScreenProps } from '../navigation/types';
import { celebrateWin, recordLetter } from '../storage/progress';
import { cheerOnCorrect } from '../audio/praise';
import { TodayLetterBadge, todaysLetter } from '../components/TodayLetterBadge';
import { GameBackButton, ScoreBadge } from '../components/GameChrome';
import { GuideHand, HelpButton, useGuide } from '../components/GameGuide';
import { Confetti } from '../components/WinCelebration';

export const BubblePopScreen: React.FC<BaseScreenProps<'BubblePop'>> = ({ navigation }) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const isCompactLandscape = getIsCompactLandscape(width, height);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const soundEnabled = settings?.soundEnabled ?? true;

  const [targetLetter, setTargetLetter] = useState('A');
  const [usedLetters, setUsedLetters] = useState<string[]>([]);
  const targetLetterRef = useRef(targetLetter);
  useEffect(() => {
    targetLetterRef.current = targetLetter;
  }, [targetLetter]);

  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [wrongBooms, setWrongBooms] = useState<WrongBoom[]>([]);
  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);
  scoreRef.current = score;
  const [isWinning, setIsWinning] = useState(false);
  const [introReady, setIntroReady] = useState(false);
  const [highlightedWinLetter, setHighlightedWinLetter] = useState<string | null>(null);
  const [lastInteraction, setLastInteraction] = useState(Date.now());
  const [misses, setMisses] = useState(0);
  const [playAgainReady, setPlayAgainReady] = useState(false);
  const guide = useGuide(`${score}-${misses}`);
  
  // Create fixed shared values for bubbles
  const yValues = [
    useSharedValue(0),
    useSharedValue(0),
    useSharedValue(0),
    useSharedValue(0),
    useSharedValue(0),
    useSharedValue(0),
  ];

  const winScale = useSharedValue(0);
  const winJump = useSharedValue(0);
  const winTimeouts = useRef<ReturnType<typeof setTimeout>[]>([]);

  const winOverlayStyle = useAnimatedStyle(() => ({
    opacity: winScale.value,
  }));

  const screenShake = useSharedValue(0);
  const bubbleAreaShakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: screenShake.value }],
  }));

  const winJumpStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: winJump.value }],
  }));

  const bubbleSize = isPad ? 120 : isCompactLandscape ? 70 : 90;

  const getRandomLetter = useCallback((exclude?: string | string[]) => {
    const excludeList = Array.isArray(exclude) ? exclude : (exclude ? [exclude] : []);
    const pool = ALPHABET.filter(l => !excludeList.includes(l));
    if (pool.length === 0) return ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    return pool[Math.floor(Math.random() * pool.length)];
  }, []);

  const startBubbleAnimationRef = useRef<(bubble: Bubble) => void>(() => {});
  const handleBubbleMissRef = useRef<(id: string) => void>(() => {});
  const resetBubblesRef = useRef<(target: string, slowStart?: boolean) => void>(() => {});

  // This bridge function is stable and can be safely used in worklets with runOnJS
  const onMissBridge = useCallback((id: string) => {
    handleBubbleMissRef.current(id);
  }, []);

  const createBubble = useCallback((letter?: string, yIndex: number = 0, slowStart: boolean = false): Bubble => {
    // Divide screen into lanes to prevent overlapping
    const laneWidth = (width - spacing.lg * 2) / BUBBLE_COUNT;
    const laneX = spacing.lg + (yIndex * laneWidth);
    // Randomize slightly within the lane but keep enough padding
    const startX = laneX + (Math.random() * (laneWidth - bubbleSize));
    
    // Reset the shared value to bottom edge
    yValues[yIndex].value = height;
    
    // If no specific letter is provided, get a random one that is NOT the target
    const bubbleLetter = letter || getRandomLetter(targetLetterRef.current);
    
    return {
      id: Math.random().toString(36).substring(7),
      letter: bubbleLetter,
      x: startX,
      yIndex: yIndex,
      size: bubbleSize,
      speed: slowStart
        ? Math.random() * 3000 + 15000 // 15-18 seconds for the welcome wave
        : Math.random() * 4000 + Math.max(5000, 8000 - scoreRef.current * 300), // 8-12s, quicker as the score grows
      isPopped: false,
    };
  }, [width, height, bubbleSize, getRandomLetter, yValues]);

  const startBubbleAnimation = useCallback((bubble: Bubble) => {
    const yVal = yValues[bubble.yIndex];
    // Start exactly at the bottom edge
    yVal.value = height;
    yVal.value = withTiming(-bubble.size, { duration: bubble.speed }, (finished) => {
      if (finished) {
        runOnJS(onMissBridge)(bubble.id);
      }
    });
  }, [height, yValues, onMissBridge]);
  startBubbleAnimationRef.current = startBubbleAnimation;

  const handleBubbleMiss = useCallback((id: string) => {
    setBubbles(prev => {
      const bubbleIndex = prev.findIndex(b => b.id === id);
      if (bubbleIndex === -1 || prev[bubbleIndex].isPopped) return prev;

      const bubble = prev[bubbleIndex];
      const wasTarget = bubble.letter === targetLetterRef.current;
      
      if (wasTarget) {
        // Reset the wave - use setTimeout(0) to break out of current cycle
        setTimeout(() => {
          resetBubblesRef.current(targetLetterRef.current);
        }, 0);
        return prev;
      } else {
        const newBubble = createBubble(undefined, bubble.yIndex);
        // Start animation immediately in next tick
        setTimeout(() => {
          startBubbleAnimationRef.current(newBubble);
        }, 0);
        const newBubbles = [...prev];
        newBubbles[bubbleIndex] = newBubble;
        return newBubbles;
      }
    });
  }, [createBubble]);
  handleBubbleMissRef.current = handleBubbleMiss;

  const resetBubbles = useCallback((newTarget: string, slowStart: boolean = false) => {
    const targetLane = Math.floor(Math.random() * BUBBLE_COUNT);

    const newBubbles = Array.from({ length: BUBBLE_COUNT }).map((_, i) => {
      const isTarget = i === targetLane;
      return createBubble(isTarget ? newTarget : undefined, i, slowStart);
    });
    setBubbles(newBubbles);
    setTimeout(() => {
      newBubbles.forEach(startBubbleAnimationRef.current);
    }, 0);
  }, [createBubble]);
  resetBubblesRef.current = resetBubbles;

  const triggerWrongPop = useCallback((bubble: Bubble) => {
    const boomId = Math.random().toString(36).substring(7);
    const currentY = yValues[bubble.yIndex].value;
    setWrongBooms(prev => [
      ...prev,
      {
        id: boomId,
        x: bubble.x,
        y: currentY,
        size: bubble.size,
      },
    ]);

    setTimeout(() => {
      setWrongBooms(prev => prev.filter(boom => boom.id !== boomId));
    }, 450);

    // Gentle: no lost points and no screen shake. Say the letter again, and show it after two misses.
    setMisses(m => m + 1);
    playLetterSound('wrong', soundEnabled);
    setTimeout(() => playLetterSound(targetLetterRef.current, soundEnabled), 650);
    setLastInteraction(Date.now());

    setBubbles(prev => {
      const bubbleIndex = prev.findIndex(b => b.id === bubble.id);
      if (bubbleIndex === -1) return prev;
      const replacement = createBubble(undefined, bubble.yIndex);
      const next = [...prev];
      next[bubbleIndex] = replacement;
      setTimeout(() => {
        startBubbleAnimationRef.current(replacement);
      }, 0);
      return next;
    });
  }, [createBubble, soundEnabled, yValues]);

  useEffect(() => {
    if (isWinning || !isFocused || !introReady) return;
    const timer = setTimeout(() => {
      playLetterSound(targetLetter, soundEnabled);
      setLastInteraction(Date.now());
    }, 6000);
    return () => clearTimeout(timer);
  }, [introReady, targetLetter, isWinning, isFocused, lastInteraction, soundEnabled]);

  const handlePop = (bubble: Bubble) => {
    if (bubble.isPopped) return;
    setLastInteraction(Date.now());

    if (bubble.letter === targetLetter) {
      recordLetter(bubble.letter);
      playLetterSound('correct', soundEnabled);
      playSparkleSound(soundEnabled);
      setScore(s => s + 1);
      setMisses(0);
      const cheer = cheerOnCorrect(soundEnabled, 350);
      const popId = Math.random().toString(36).substring(7);
      setWrongBooms(prev => [...prev, {
        id: popId, x: bubble.x, y: yValues[bubble.yIndex].value, size: bubble.size, kind: 'pop', letter: bubble.letter,
      }]);
      setTimeout(() => setWrongBooms(prev => prev.filter(b => b.id !== popId)), 900);
      
      // Mark as popped
      setBubbles(prev => prev.map(b => b.id === bubble.id ? { ...b, isPopped: true } : b));
      
      // Add current target to used letters
      const nowUsed = [...usedLetters, targetLetter];
      setUsedLetters(nowUsed);
      
      // Stop animation for this bubble
      yValues[bubble.yIndex].value = yValues[bubble.yIndex].value; // Stop current animation
      
      // Pick new target and restart bubbles after a small delay
      setTimeout(() => {
        if (score + 1 >= WIN_TARGET) {
          showWinEffect();
        } else {
          const next = getRandomLetter(nowUsed);
          setTargetLetter(next);
          playLetterSound(next, soundEnabled);
          resetBubbles(next);
        }
      }, 1000 + cheer);
    } else {
      triggerWrongPop(bubble);
    }
  };

  const showWinEffect = useCallback(() => {
    setIsWinning(true);
    celebrateWin('bubble');
    setWrongBooms([]);
    playBackgroundMusic(false, 'play');
    
    winScale.value = withSpring(1);
    winJump.value = withRepeat(
      withSequence(withTiming(-20, { duration: 300 }), withTiming(0, { duration: 300 })),
      -1,
      true
    );

    playAlphabetSong(soundEnabled, () => setPlayAgainReady(true));
    winTimeouts.current.push(setTimeout(() => setPlayAgainReady(true), 3000));

    const letterTimings: { [key: string]: number } = {
      'A': 500, 'B': 1200, 'C': 1900, 'D': 2600, 'E': 3300, 'F': 4000, 'G': 4700,
      'H': 5200, 'I': 5700, 'J': 6200, 'K': 6700, 'L': 7200, 'M': 7600, 'N': 8000, 'O': 8400, 'P': 8800,
      'Q': 9400, 'R': 10200, 'S': 11000, 'T': 11800, 'U': 12600, 'V': 13400,
      'W': 14400, 'X': 15400, 'Y': 16400, 'Z': 17400
    };

    ALPHABET.forEach(letter => {
      const t = setTimeout(() => {
        setHighlightedWinLetter(letter);
      }, letterTimings[letter]);
      winTimeouts.current.push(t);
    });
  }, [soundEnabled]);

  useEffect(() => {
    if (isFocused && width > 0 && height > 0) {
      setIntroReady(false);
      setWrongBooms([]);
      loadSettings().then(s => {
        setSettings(s);
        playBackgroundMusic(s.bgMusicEnabled, 'play');
        const first = todaysLetter();
        setTargetLetter(first);
        setUsedLetters([]);
        resetBubbles(first, true);
        playScreenIntro('bubblePop', s.soundEnabled, () => {
          setIntroReady(true);
          playLetterSound(first, s.soundEnabled);
          setLastInteraction(Date.now());
        });
      });
    } else {
      setIntroReady(false);
      setWrongBooms([]);
      playBackgroundMusic(false, 'play');
      stopSound();
      stopAlphabetSong();
      winTimeouts.current.forEach(clearTimeout);
    }
    return () => {
      stopSound();
      stopAlphabetSong();
      winTimeouts.current.forEach(clearTimeout);
    };
  }, [isFocused, width, height]);

  const handleRestart = () => {
    stopAlphabetSong();
    winTimeouts.current.forEach(clearTimeout);
    winTimeouts.current = [];
    winScale.value = 0;
    winJump.value = 0;
    setHighlightedWinLetter(null);
    setPlayAgainReady(false);
    setMisses(0);
    playBackgroundMusic(settings?.bgMusicEnabled ?? true, 'play');
    setIsWinning(false);
    setWrongBooms([]);
    setScore(0);
    setUsedLetters([]);
    const next = getRandomLetter([]);
    setTargetLetter(next);
    resetBubbles(next);
  };

  return (
    <View style={styles.container}>
      <ImageBackground source={require('../../assets/images/background.png')} style={styles.backgroundImage} resizeMode="cover" imageStyle={{ width: '100%', height: '100%' }}>
        <View style={styles.overlay} />
        <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
          <View style={[styles.header, isCompactLandscape && styles.headerCompact]}>
            <View style={styles.headerSide}>
              <GameBackButton onPress={() => navigation.goBack()} compact={isCompactLandscape} />
              <HelpButton onPress={() => { playScreenIntro('bubblePop', soundEnabled); guide.replay(); }} compact={isCompactLandscape} />
            </View>
            <TouchableOpacity 
              style={[styles.targetContainer, isCompactLandscape && styles.targetContainerCompact]}
              onPress={() => playLetterSound(targetLetter, soundEnabled)}
              activeOpacity={0.7}
            >
              <Text style={[styles.targetLabel, isCompactLandscape && styles.targetLabelCompact]}>Listen and pop:</Text>
              <View style={styles.targetRow}>
                <Image source={ICONS.sound} style={isCompactLandscape ? styles.targetSoundCompact : styles.targetSound} resizeMode="contain" accessible={false} />
                {misses >= 2 && <Text style={[styles.targetLetter, isCompactLandscape && styles.targetLetterCompact]}>{targetLetter}</Text>}
              </View>
            </TouchableOpacity>
            <ScoreBadge value={score} total={WIN_TARGET} compact={isCompactLandscape} label="bubbles popped" />
          </View>
        </SafeAreaView>
        <TodayLetterBadge letter={isWinning ? null : targetLetter} />

        <Animated.View style={[styles.bubbleArea, bubbleAreaShakeStyle]} pointerEvents="box-none">
          {!isWinning && bubbles.map(bubble => (
            <BubbleItem 
              key={bubble.id} 
              bubble={bubble} 
              yValue={yValues[bubble.yIndex]} 
              onPop={handlePop} 
              showHand={guide.show && introReady && bubble.letter === targetLetter}
            />
          ))}
          {wrongBooms.map(boom => (
            boom.kind === 'pop' ? <PopBurst key={boom.id} boom={boom} /> : <WrongBoomItem key={boom.id} boom={boom} />
          ))}
        </Animated.View>

        {isWinning && (
          <Animated.View style={[styles.winOverlay, isCompactLandscape && styles.winOverlayCompact, winOverlayStyle]}>
            <PrimaryButton
              label="Lobby"
              onPress={() => navigation.popTo('WorldMap')}
              variant="secondary"
              size="small"
              style={StyleSheet.flatten([styles.lobbyButton, isCompactLandscape && styles.lobbyButtonCompact])}
            />
            <Confetti />
            <View style={styles.winTitleRow}>
              <Text style={styles.winTitle}>Winner!</Text>
              <Image source={ICONS.balloon} style={styles.winBalloon} resizeMode="contain" accessible={false} />
            </View>
            <View style={[styles.winGrid, isCompactLandscape && styles.winGridCompact]}>
              {ALPHABET_DATA.map(data => (
                <Animated.View
                  key={data.char}
                  style={[
                    styles.winLetterItem,
                    isCompactLandscape && styles.winLetterItemCompact,
                    highlightedWinLetter === data.char && styles.highlightedLetter,
                    winJumpStyle
                  ]}
                >
                  <Text style={[styles.winLetterText, isCompactLandscape && styles.winLetterTextCompact]}>{data.char}</Text>
                </Animated.View>
              ))}
            </View>
            {playAgainReady && (
              <PrimaryButton
                label="Play Again"
                onPress={handleRestart}
                style={StyleSheet.flatten([styles.restartButton, isCompactLandscape && styles.restartButtonCompact])}
              />
            )}
          </Animated.View>
        )}
      </ImageBackground>
    </View>
  );
};

type BubbleItemProps = {
  bubble: Bubble;
  yValue: SharedValue<number>;
  onPop: (b: Bubble) => void;
  /** The guide's tapping finger rides along on this bubble. */
  showHand?: boolean;
};

type WrongBoomItemProps = {
  boom: WrongBoom;
};

// Soap-bubble tints: translucent fill, brighter rim, and a dark outline colour for the letter.
const BUBBLE_TINTS = [
  { fill: 'rgba(255,120,150,0.42)', rim: 'rgba(255,160,185,0.95)', text: '#B0294D' },
  { fill: 'rgba(90,170,255,0.42)', rim: 'rgba(150,205,255,0.95)', text: '#1F5FAF' },
  { fill: 'rgba(255,190,60,0.45)', rim: 'rgba(255,215,120,0.95)', text: '#A86400' },
  { fill: 'rgba(70,200,140,0.42)', rim: 'rgba(140,230,185,0.95)', text: '#167A4E' },
  { fill: 'rgba(165,120,255,0.42)', rim: 'rgba(200,170,255,0.95)', text: '#5B35B8' },
];
const bubbleTint = (letter: string) => BUBBLE_TINTS[(letter.charCodeAt(0) - 65 + BUBBLE_TINTS.length * 10) % BUBBLE_TINTS.length];

const BubbleItem = ({
  bubble,
  yValue,
  onPop,
  showHand,
}: BubbleItemProps) => {
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: yValue.value }],
    left: bubble.x,
  }));

  if (bubble.isPopped) return null;
  const tint = bubbleTint(bubble.letter);

  return (
    <Animated.View style={[styles.bubbleContainer, animatedStyle]}>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => onPop(bubble)}
        style={[
          styles.bubble,
          { width: bubble.size, height: bubble.size, borderRadius: bubble.size / 2 },
          { backgroundColor: tint.fill, borderColor: tint.rim, shadowColor: tint.rim },
        ]}
      >
        <View style={styles.bubbleShineMain} />
        <View style={styles.bubbleShineSecondary} />
        <Text style={[styles.bubbleText, { fontSize: Math.round(bubble.size * 0.42), lineHeight: Math.round(bubble.size * 0.48), textShadowColor: tint.text }]}>
          {bubble.letter}
        </Text>
      </TouchableOpacity>
      <GuideHand from={{ x: bubble.size * 0.62, y: bubble.size * 0.62 }} visible={!!showHand} />
    </Animated.View>
  );
};

const POP_DROPS = [0, 45, 90, 135, 180, 225, 270, 315];

// A correct pop: the bubble's rim bursts outward, droplets fly, and the letter floats up big.
const PopBurst = ({ boom }: WrongBoomItemProps) => {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(1, { duration: 850 });
  }, [t]);
  const tint = bubbleTint(boom.letter ?? 'A');
  const ring = useAnimatedStyle(() => ({
    opacity: 1 - t.value,
    transform: [{ scale: 1 + t.value * 0.9 }],
  }));
  const letter = useAnimatedStyle(() => ({
    opacity: t.value < 0.7 ? 1 : 1 - (t.value - 0.7) / 0.3,
    transform: [{ translateY: -boom.size * 0.6 * t.value }, { scale: 1 + t.value * 0.5 }],
  }));
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: boom.x, top: boom.y, width: boom.size, height: boom.size }}>
      <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: boom.size / 2, borderWidth: 6, borderColor: tint.rim }, ring]} />
      {POP_DROPS.map(angle => <PopDrop key={angle} angle={angle} size={boom.size} color={tint.rim} t={t} />)}
      <Animated.Text style={[styles.popLetter, { fontSize: boom.size * 0.5, color: tint.text }, letter]}>{boom.letter}</Animated.Text>
    </View>
  );
};

const PopDrop = ({ angle, size, color, t }: { angle: number; size: number; color: string; t: SharedValue<number> }) => {
  const rad = (angle * Math.PI) / 180;
  const dot = Math.max(8, size * 0.1);
  const style = useAnimatedStyle(() => ({
    opacity: 1 - t.value,
    transform: [
      { translateX: Math.cos(rad) * size * 0.85 * t.value },
      { translateY: Math.sin(rad) * size * 0.85 * t.value },
    ],
  }));
  return <Animated.View style={[{ position: 'absolute', left: size / 2 - dot / 2, top: size / 2 - dot / 2, width: dot, height: dot, borderRadius: dot / 2, backgroundColor: color }, style]} />;
};

const WrongBoomItem = ({ boom }: WrongBoomItemProps) => {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(1, { duration: 380 });
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
    transform: [
      { translateY: -22 * progress.value },
      { scale: 0.85 + progress.value * 0.55 },
    ],
    left: boom.x,
    top: boom.y,
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wrongBoom,
        animatedStyle,
        {
          width: boom.size,
          height: boom.size,
          borderRadius: boom.size / 2,
        },
      ]}
    >
      <Image source={ICONS.bubbleMissPuff} style={styles.wrongBoomImage} resizeMode="contain" accessible={false} />
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  headerSide: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  container: {
    flex: 1,
  },
  backgroundImage: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  safeArea: {
    flex: 0,
    zIndex: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  headerCompact: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
  backButton: {
    minWidth: 44,
  },
  backButtonCompact: {
    minWidth: 70,
  },
  targetContainer: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xs,
    borderRadius: 24,
    borderWidth: 3,
    borderBottomWidth: 6,
    borderColor: colors.primary,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  targetContainerCompact: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 6,
    borderRadius: 16,
  },
  targetLabel: {
    fontSize: 12,
    color: colors.textLight,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  targetLabelCompact: {
    fontSize: 10,
    letterSpacing: 0.7,
  },
  targetLetter: {
    fontSize: isPad ? 44 : 36,
    fontWeight: '900',
    color: colors.primary,
  },
  targetLetterCompact: {
    fontSize: 28,
    lineHeight: 32,
  },
  targetRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  targetSound: { width: isPad ? 48 : 40, height: isPad ? 48 : 40 },
  targetSoundCompact: { width: 32, height: 32 },
  scoreBadge: {
    backgroundColor: colors.accent,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 15,
  },
  scoreBadgeCompact: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: 12,
  },
  scoreText: {
    color: '#FFF',
    fontWeight: '900',
    fontSize: 18,
  },
  scoreTextCompact: {
    fontSize: 16,
    lineHeight: 18,
  },
  bubbleArea: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
  },
  bubbleContainer: {
    position: 'absolute',
  },
  popLetter: { position: 'absolute', alignSelf: 'center', top: '18%', fontWeight: '900', textShadowColor: '#FFFFFF', textShadowRadius: 6 },
  wrongBoom: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 159, 67, 0.35)',
    borderWidth: 2,
    borderColor: 'rgba(255, 99, 72, 0.75)',
  },
  wrongBoomImage: { width: '70%', height: '70%' },
  bubble: {
    backgroundColor: 'rgba(135, 206, 250, 0.45)', // Semi-transparent soap bubble
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#FFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 12,
    elevation: 8,
  },
  bubbleShineMain: {
    position: 'absolute',
    top: '12%',
    left: '18%',
    width: '34%',
    height: '22%',
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    borderRadius: 20,
    transform: [{ rotate: '-15deg' }],
  },
  bubbleShineSecondary: {
    position: 'absolute',
    bottom: '15%',
    right: '25%',
    width: '12%',
    height: '12%',
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderRadius: 10,
  },
  bubbleText: {
    fontSize: isPad ? 44 : 36,
    fontWeight: '900',
    color: '#FFF',
    textShadowColor: 'rgba(0, 0, 0, 0.35)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  winOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255,255,255,0.96)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 200,
  },
  winOverlayCompact: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
  },
  winTitle: {
    fontSize: 48,
    fontWeight: '900',
    color: colors.primary,
    marginBottom: spacing.xl,
  },
  winTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  winBalloon: { width: 52, height: 52, marginBottom: spacing.xl },
  winTitleCompact: {
    fontSize: 32,
    marginBottom: spacing.md,
  },
  winGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  winGridCompact: {
    paddingHorizontal: spacing.md,
  },
  winLetterItem: {
    width: isPad ? 60 : 40,
    height: isPad ? 60 : 40,
    margin: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#E6EDF3',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  winLetterItemCompact: {
    width: 32,
    height: 32,
    margin: 3,
  },
  winLetterText: {
    fontSize: isPad ? 24 : 18,
    fontWeight: '900',
    color: colors.text,
  },
  winLetterTextCompact: {
    fontSize: 15,
    lineHeight: 18,
  },
  highlightedLetter: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
    transform: [{ scale: 1.2 }],
  },
  restartButton: {
    marginTop: spacing.xl,
    minWidth: 180,
  },
  restartButtonCompact: {
    marginTop: spacing.md,
    minWidth: 150,
  },
  lobbyButton: {
    position: 'absolute',
    top: spacing.xl,
    left: spacing.lg,
    zIndex: 10,
  },
  lobbyButtonCompact: {
    top: spacing.md,
    left: spacing.md,
  },
});
