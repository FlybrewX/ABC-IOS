import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  ImageBackground,
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { ICONS } from '../data/iconImages';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Svg, { Line } from 'react-native-svg';
import Animated, {
  Easing,
  cancelAnimation,
  interpolate,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { playBackgroundMusic, playLetterSound, playScreenIntro, playSparkleSound, playWordSound, stopSound } from '../audio/audio';

const AnimatedLine = Animated.createAnimatedComponent(Line);
import { loadSettings, AppSettings } from '../storage/settings';
import { ALPHABET_DATA } from '../data/letters';
import { LETTER_IMAGES, LETTER_IMAGE_KEYS } from '../data/letterImages';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import { getIsCompactLandscape, isPad } from '../utils/device';
import { PrimaryButton } from '../components/PrimaryButton';

const BACKGROUND = require('../../assets/images/background.png');
const MATCH_COUNT = 4;
const WIN_TARGET = 10;
// One bright colour per letter lane: [face, darker edge].
const LANE_COLORS: [string, string][] = [
  ['#FF7A8A', '#D9506A'],
  ['#4FB3FF', '#2B86D1'],
  ['#FFB23F', '#E08A12'],
  ['#9B7BFF', '#7254D9'],
];

type RoundItem = {
  id: string;
  letter: string;
  word: string;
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

import { BaseScreenProps } from '../navigation/types';
import { celebrateWin, recordLetter } from '../storage/progress';
import { cheerOnCorrect, playCheer } from '../audio/praise';
import { TodayLetterBadge, todaysLetter } from '../components/TodayLetterBadge';
import { GameBackButton, ScoreBadge } from '../components/GameChrome';
import { HelpButton, useGuide } from '../components/GameGuide';
import { Confetti } from '../components/WinCelebration';

export const LetterImageLanesScreen: React.FC<BaseScreenProps<'LetterImageLanes'>> = ({ navigation, route }) => {
  const isFocused = useIsFocused();
  const { width, height } = useWindowDimensions();
  const isCompactLandscape = getIsCompactLandscape(width, height);

  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [letters, setLetters] = useState<RoundItem[]>([]);
  const [images, setImages] = useState<RoundItem[]>([]);
  const [selectedLetter, setSelectedLetter] = useState<string | null>(null);
  const [matchedLetters, setMatchedLetters] = useState<string[]>([]);
  const [celebratingLetter, setCelebratingLetter] = useState<string | null>(null);
  const [wrongImageLetter, setWrongImageLetter] = useState<string | null>(null);
  const [wrongLetterCard, setWrongLetterCard] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [gameComplete, setGameComplete] = useState(false);
  const guide = useGuide(`${score}-${matchedLetters.length}`);

  const [hoveredImage, setHoveredImage] = useState<string | null>(null);

  // Gesture State (UI Thread)
  const lineX1 = useSharedValue(0);
  const lineY1 = useSharedValue(0);
  const lineX2 = useSharedValue(0);
  const lineY2 = useSharedValue(0);
  const lineActive = useSharedValue(false);

  // Tutorial hand animation
  const tutorialProgress = useSharedValue(0);
  const tutorialActive = useSharedValue(0);
  const tutorialStartX = useSharedValue(0);
  const tutorialStartY = useSharedValue(0);
  const tutorialEndX = useSharedValue(0);
  const tutorialEndY = useSharedValue(0);

  // JS State
  const [matchedLines, setMatchedLines] = useState<{ letter: string; x1: number; y1: number; x2: number; y2: number }[]>([]);
  const [tutorialTick, setTutorialTick] = useState(0);
  const letterCoords = useRef<Record<string, { x: number; y: number; w: number; h: number }>>({});
  const imageCoords = useRef<Record<string, { x: number; y: number; w: number; h: number }>>({});
  const boardRef = useRef<React.ComponentRef<typeof View>>(null);
  const columnsOffset = useRef({ x: 0, y: 0 });
  const leftColOffset = useRef({ x: 0, y: 0 });
  const rightColOffset = useRef({ x: 0, y: 0 });
  // Card rects relative to their own column. letterCoords/imageCoords (board space) are rebuilt
  // from these whenever any column or card moves, so they never go stale when the board re-centres.
  const letterLocal = useRef<Record<string, { x: number; y: number; w: number; h: number }>>({});
  const imageLocal = useRef<Record<string, { x: number; y: number; w: number; h: number }>>({});
  const rebuildCoords = useCallback(() => {
    const toBoard = (
      local: Record<string, { x: number; y: number; w: number; h: number }>,
      col: { x: number; y: number },
    ) => Object.fromEntries(Object.entries(local).map(([k, r]) => [k, {
      x: r.x + col.x + columnsOffset.current.x,
      y: r.y + col.y + columnsOffset.current.y,
      w: r.w,
      h: r.h,
    }]));
    letterCoords.current = toBoard(letterLocal.current, leftColOffset.current);
    imageCoords.current = toBoard(imageLocal.current, rightColOffset.current);
  }, []);
  const roundItemIdRef = useRef(0);

  const activeLineProps = useAnimatedProps(() => ({
    x1: lineX1.value,
    y1: lineY1.value,
    x2: lineX2.value,
    y2: lineY2.value,
    opacity: lineActive.value ? 1 : 0,
  }));

  const soundEnabled = settings?.soundEnabled ?? true;
  const nextRoundTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const promptWordTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrongStateTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();
  const horizontalInset = Math.max(insets.left, insets.right);

  // The board fills the space under the header; the four lanes share its height so the
  // pictures are as big as the screen allows (phones and iPads alike).
  const [areaHeight, setAreaHeight] = useState(0);
  const boardPadV = isPad ? spacing.lg : spacing.sm;
  const statsHeight = isPad ? 40 : 28;
  const rowGap = isPad ? spacing.md : spacing.sm;
  const boardHeight = Math.max(0, (areaHeight || height * 0.7) - (isPad ? spacing.lg : spacing.sm));
  const cardHeight = Math.max(40, Math.min(
    isPad ? 150 : 100,
    Math.floor((boardHeight - boardPadV * 2 - statsHeight - rowGap * MATCH_COUNT) / MATCH_COUNT),
  ));
  const imageSize = Math.round(cardHeight * 0.82);
  const letterFontSize = Math.round(cardHeight * 0.6);
  const boardWidth = Math.max(0, Math.min(
    width - horizontalInset * 2 - (isPad ? spacing.xxl * 2 : spacing.md * 2),
    isPad ? 960 : 760,
  ));
  const letterColumnWidth = Math.round(Math.min(cardHeight * 1.6, boardWidth * 0.3));
  const imageColumnWidth = Math.round(Math.min(cardHeight * 2.1, boardWidth * 0.36));

  const clearTimeoutRef = useCallback((ref: React.MutableRefObject<ReturnType<typeof setTimeout> | null>) => {
    if (ref.current) {
      clearTimeout(ref.current);
      ref.current = null;
    }
  }, []);

  const stopRoundTimers = useCallback(() => {
    clearTimeoutRef(nextRoundTimeout);
    clearTimeoutRef(promptWordTimeout);
    clearTimeoutRef(wrongStateTimeout);
  }, [clearTimeoutRef]);

  const firstBoard = useRef(true);
  const buildRound = useCallback(() => {
    const today = todaysLetter();
    const featureToday = firstBoard.current && LETTER_IMAGE_KEYS.includes(today);
    firstBoard.current = false;
    const roundLetters = featureToday
      ? shuffle([today, ...shuffle(LETTER_IMAGE_KEYS.filter(l => l !== today)).slice(0, MATCH_COUNT - 1)])
      : shuffle(LETTER_IMAGE_KEYS).slice(0, MATCH_COUNT);
    const roundItems = roundLetters.map((letter, index) => ({
      id: `lane-round-${letter}-${roundItemIdRef.current++}-${index}`,
      letter,
      word: getWordForLetter(letter),
    }));

    setLetters(roundItems);
    setImages(shuffle(roundItems));
    setSelectedLetter(null);
    setMatchedLetters([]);
    setCelebratingLetter(null);
    setWrongImageLetter(null);
    setWrongLetterCard(null);
    lineActive.value = false;
    setMatchedLines([]);
    letterCoords.current = {};
    imageCoords.current = {};
    letterLocal.current = {};
    imageLocal.current = {};
  }, []);

  const resetGame = useCallback(() => {
    stopRoundTimers();
    setScore(0);
    setGameComplete(false);
    buildRound();
  }, [buildRound, stopRoundTimers]);

  const playPromptAudio = useCallback((letter: string) => {
    if (!soundEnabled) return;
    clearTimeoutRef(promptWordTimeout);
    playLetterSound(letter, true);
    promptWordTimeout.current = setTimeout(() => {
      playWordSound(letter, true);
    }, 700);
  }, [clearTimeoutRef, soundEnabled]);

  useEffect(() => {
    return () => {
      stopRoundTimers();
      stopSound();
    };
  }, [stopRoundTimers]);

  useEffect(() => {
    if (!isFocused) {
      playBackgroundMusic(false, 'play');
      stopRoundTimers();
      stopSound();
      return;
    }

    loadSettings().then(loaded => {
      setSettings(loaded);
      playBackgroundMusic(loaded.bgMusicEnabled, 'play');
      playScreenIntro('imageLanes', loaded.soundEnabled);
    });

    if (!gameComplete) {
      buildRound();
    }
  }, [buildRound, gameComplete, isFocused, stopRoundTimers]);

  useEffect(() => {
    if (!letters.length && !gameComplete) {
      buildRound();
    }
  }, [buildRound, gameComplete, letters.length]);

  useEffect(() => {
    if (score !== 0 || !letters.length) return;
    const timers = [
      setTimeout(() => setTutorialTick(t => t + 1), 250),
      setTimeout(() => setTutorialTick(t => t + 1), 600),
    ];
    return () => {
      timers.forEach(clearTimeout);
    };
  }, [letters, score]);

  const tutorialLine = useMemo(() => {
    if (!letters.length || gameComplete) return null;
    if ((score !== 0 || matchedLetters.length > 0) && !guide.show) return null;
    const firstLetter = letters.find(l => !matchedLetters.includes(l.letter))?.letter;
    if (!firstLetter) return null;
    const lCoord = letterCoords.current[firstLetter];
    const iCoord = imageCoords.current[firstLetter];
    if (!lCoord || !iCoord) return null;
    return {
      x1: lCoord.x + lCoord.w,
      y1: lCoord.y + lCoord.h / 2,
      x2: iCoord.x,
      y2: iCoord.y + iCoord.h / 2,
    };
  }, [gameComplete, guide.show, letters, matchedLetters, score, tutorialTick]);

  useEffect(() => {
    if (tutorialLine) {
      tutorialStartX.value = tutorialLine.x1;
      tutorialStartY.value = tutorialLine.y1;
      tutorialEndX.value = tutorialLine.x2;
      tutorialEndY.value = tutorialLine.y2;
      tutorialActive.value = 1;
      tutorialProgress.value = 0;
      tutorialProgress.value = withRepeat(
        withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
        -1,
        false,
      );
    } else {
      cancelAnimation(tutorialProgress);
      tutorialActive.value = 0;
      tutorialProgress.value = 0;
    }
  }, [tutorialLine, tutorialActive, tutorialEndX, tutorialEndY, tutorialProgress, tutorialStartX, tutorialStartY]);

  const handStyle = useAnimatedStyle(() => {
    const x = interpolate(tutorialProgress.value, [0, 1], [tutorialStartX.value, tutorialEndX.value]);
    const y = interpolate(tutorialProgress.value, [0, 1], [tutorialStartY.value, tutorialEndY.value]);
    const scale = interpolate(tutorialProgress.value, [0, 0.5, 1], [0.9, 1.1, 0.9]);
    return {
      opacity: tutorialActive.value,
      transform: [
        { translateX: x - 18 },
        { translateY: y - 12 },
        { scale },
      ],
    };
  });

  const unmatchedCount = MATCH_COUNT - matchedLetters.length;

  const findLetterAt = useCallback((x: number, y: number) => {
    for (const [letter, coords] of Object.entries(letterCoords.current)) {
      if (x >= coords.x && x <= coords.x + coords.w && y >= coords.y && y <= coords.y + coords.h) {
        return letter;
      }
    }
    return null;
  }, []);

  const findImageAt = useCallback((x: number, y: number) => {
    for (const [letter, coords] of Object.entries(imageCoords.current)) {
      if (x >= coords.x && x <= coords.x + coords.w && y >= coords.y && y <= coords.y + coords.h) {
        return letter;
      }
    }
    return null;
  }, []);

  const [isDragging, setIsDragging] = useState(false);

  const handleGestureStart = useCallback((x: number, y: number) => {
    const letter = findLetterAt(x, y);
    if (!letter) return;
    if (gameComplete || matchedLetters.includes(letter) || celebratingLetter) return;
    setSelectedLetter(letter);
    setIsDragging(true);
    lineX1.value = x;
    lineY1.value = y;
    lineX2.value = x;
    lineY2.value = y;
    lineActive.value = true;
    playPromptAudio(letter);
  }, [celebratingLetter, findLetterAt, gameComplete, matchedLetters, playPromptAudio, lineX1, lineY1, lineX2, lineY2, lineActive]);

  const completeRound = useCallback(() => {
    const nextScore = score + 1;
    setScore(nextScore);

    if (nextScore >= WIN_TARGET) {
      setGameComplete(true);
      celebrateWin('lanes');
      playSparkleSound(soundEnabled);
      playCheer(soundEnabled, 300);
      setSelectedLetter(null);
      return;
    }

    clearTimeoutRef(nextRoundTimeout);
    nextRoundTimeout.current = setTimeout(() => {
      buildRound();
    }, 1000);
  }, [buildRound, clearTimeoutRef, score, soundEnabled]);

  const handleLetterPress = useCallback((letter: string) => {
    if (gameComplete || matchedLetters.includes(letter) || celebratingLetter) return;

    setSelectedLetter(letter);
    setWrongLetterCard(null);
    setWrongImageLetter(null);
    playPromptAudio(letter);
  }, [celebratingLetter, gameComplete, matchedLetters, playPromptAudio]);

  const handleImagePress = useCallback((imageLetter: string) => {
    if (gameComplete || matchedLetters.includes(imageLetter) || celebratingLetter) return;

    if (!selectedLetter) {
      playPromptAudio(imageLetter);
      return;
    }

    if (selectedLetter === imageLetter) {
      clearTimeoutRef(wrongStateTimeout);
      setCelebratingLetter(imageLetter);
      recordLetter(imageLetter);
      setWrongImageLetter(null);
      setWrongLetterCard(null);
      playLetterSound('correct', soundEnabled);

      playSparkleSound(soundEnabled);
      clearTimeoutRef(promptWordTimeout);
      promptWordTimeout.current = setTimeout(() => playWordSound(imageLetter, soundEnabled), 450);
      cheerOnCorrect(soundEnabled, 1450);

      setMatchedLetters(prev => {
        const next = [...prev, imageLetter];
        if (next.length === MATCH_COUNT) {
          setTimeout(() => {
            setCelebratingLetter(null);
            completeRound();
          }, 550);
        } else {
          setTimeout(() => {
            setCelebratingLetter(null);
          }, 450);
        }
        return next;
      });
      setSelectedLetter(null);
      return;
    }

    playLetterSound('wrong', soundEnabled);
    setWrongLetterCard(selectedLetter);
    setWrongImageLetter(imageLetter);
    playPromptAudio(selectedLetter);
    clearTimeoutRef(wrongStateTimeout);
    wrongStateTimeout.current = setTimeout(() => {
      setWrongLetterCard(null);
      setWrongImageLetter(null);
    }, 500);
  }, [
    celebratingLetter,
    clearTimeoutRef,
    completeRound,
    gameComplete,
    matchedLetters,
    playPromptAudio,
    selectedLetter,
    soundEnabled,
  ]);

  const handleGestureEnd = useCallback((x: number, y: number) => {
    const imageLetter = findImageAt(x, y);
    setIsDragging(false);
    if (!selectedLetter) {
      lineActive.value = false;
      return;
    }

    if (imageLetter === selectedLetter) {
      const letter = selectedLetter;
      const lCoord = letterCoords.current[letter];
      const iCoord = imageCoords.current[letter];

      if (lCoord && iCoord) {
        const newLine = {
          letter,
          x1: lCoord.x + lCoord.w,
          y1: lCoord.y + lCoord.h / 2,
          x2: iCoord.x,
          y2: iCoord.y + iCoord.h / 2,
        };
        setMatchedLines(prev => [...prev, newLine]);
      }

      handleImagePress(letter);
    } else {
      if (imageLetter) {
        handleImagePress(imageLetter);
      }
      setSelectedLetter(null);
    }
    lineActive.value = false;
  }, [selectedLetter, findImageAt, handleImagePress, lineActive]);

  const handleGestureCancel = useCallback((x: number, y: number) => {
    setIsDragging(false);
    lineActive.value = false;
    const imageLetter = findImageAt(x, y);
    if (imageLetter && selectedLetter) handleImagePress(imageLetter);
  }, [findImageAt, handleImagePress, lineActive, selectedLetter]);

  const handleHover = useCallback((x: number, y: number) => {
    const imageLetter = findImageAt(x, y);
    setHoveredImage(prev => (prev === imageLetter ? prev : imageLetter));
  }, [findImageAt]);

  const panGesture = useMemo(() => Gesture.Pan()
    .onBegin((e) => {
      'worklet';
      runOnJS(handleGestureStart)(e.x, e.y);
    })
    .onUpdate((e) => {
      'worklet';
      lineX2.value = e.x;
      lineY2.value = e.y;
      runOnJS(handleHover)(e.x, e.y);
    })
    .onEnd((e) => {
      'worklet';
      runOnJS(handleGestureEnd)(e.x, e.y);
    })
    .onFinalize((e, success) => {
      'worklet';
      runOnJS(setHoveredImage)(null);
      // A tap never becomes a drag, so onEnd doesn't run: tidy up, and treat it as tap-to-match.
      if (!success) runOnJS(handleGestureCancel)(e.x, e.y);
    }), [handleGestureStart, handleGestureEnd, handleGestureCancel, handleHover, lineX2, lineY2]);

  return (
    <View style={styles.container}>
      <ImageBackground source={BACKGROUND} style={styles.backgroundImage} resizeMode="cover" imageStyle={{ width: '100%', height: '100%' }}>
        <View style={styles.overlay} />
        <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
          <View style={[styles.header, isCompactLandscape && styles.headerCompact]}>
            <View style={styles.headerSide}>
              <GameBackButton onPress={() => navigation.goBack()} compact={isCompactLandscape} />
              <HelpButton onPress={() => { playScreenIntro('imageLanes', soundEnabled); guide.replay(); }} compact={isCompactLandscape} />
            </View>
            <View style={styles.headerCopy}>
              <Text style={[styles.title, isCompactLandscape && styles.titleCompact]}>Image Lanes</Text>
              <Text style={[styles.subtitle, isCompactLandscape && styles.subtitleCompact]}>
                {gameComplete
                  ? 'You finished all 10 rounds.'
                  : 'Draw a line from a letter to its picture'}
              </Text>
            </View>
            <ScoreBadge value={score} total={WIN_TARGET} compact={isCompactLandscape} label="rounds" />
          </View>

          <View
            style={[styles.content, isCompactLandscape && styles.contentCompact]}
            onLayout={(e) => setAreaHeight(Math.round(e.nativeEvent.layout.height))}
          >
            <ScrollView
              style={styles.boardScroll}
              contentContainerStyle={[
                styles.boardScrollContent,
                isCompactLandscape && styles.boardScrollContentCompact,
              ]}
              showsVerticalScrollIndicator={false}
              scrollEnabled={!isDragging}
            >
              <GestureDetector gesture={panGesture}>
              <View
                ref={boardRef}
                style={[
                  styles.board,
                  isCompactLandscape && styles.boardCompact,
                  { width: boardWidth, minHeight: boardHeight, paddingVertical: boardPadV },
                ]}
              >
              {/* SVG Connector Layer */}
              <Svg style={[StyleSheet.absoluteFill, styles.svgLayer]} pointerEvents="none">
                {tutorialLine ? (
                  <Line
                    x1={tutorialLine.x1}
                    y1={tutorialLine.y1}
                    x2={tutorialLine.x2}
                    y2={tutorialLine.y2}
                    stroke={colors.accent ?? colors.secondary}
                    strokeWidth={5}
                    strokeLinecap="round"
                    strokeDasharray="8, 8"
                    opacity={0.7}
                  />
                ) : null}
                {matchedLines.map((line, idx) => (
                  <Line
                    key={`matched-${line.letter}-${idx}`}
                    x1={line.x1}
                    y1={line.y1}
                    x2={line.x2}
                    y2={line.y2}
                    stroke={colors.success}
                    strokeWidth={6}
                    strokeLinecap="round"
                    opacity={0.6}
                  />
                ))}
                <AnimatedLine
                  animatedProps={activeLineProps}
                  stroke={colors.secondary}
                  strokeWidth={4}
                  strokeLinecap="round"
                  strokeDasharray="10, 5"
                />
              </Svg>

              {tutorialLine ? (
                <Animated.View pointerEvents="none" style={[styles.tutorialHand, handStyle]}>
                  <Image source={ICONS.guideHand} style={styles.tutorialHandText} resizeMode="contain" accessible={false} />
                </Animated.View>
              ) : null}

              <View style={[styles.topStats, { height: statsHeight }]}>
                <View style={[styles.tipPill, isCompactLandscape && styles.tipPillCompact]}>
                  <Text style={[styles.tipPillText, isCompactLandscape && styles.tipPillTextCompact]}>
                    {gameComplete ? 'All done!' : unmatchedCount === 1 ? '1 more to match' : `${unmatchedCount} to match`}
                  </Text>
                </View>
              </View>

              {!letters.length || !images.length ? (
                <View style={styles.loadingState}>
                  <Text style={styles.loadingTitle}>Loading lanes...</Text>
                  <Text style={styles.loadingText}>Preparing letters and pictures for this round.</Text>
                </View>
              ) : (
                <View 
                  style={[styles.columns, isCompactLandscape && styles.columnsCompact]}
                  onLayout={(e) => {
                    columnsOffset.current = { x: e.nativeEvent.layout.x, y: e.nativeEvent.layout.y };
                    rebuildCoords();
                    setTutorialTick(t => t + 1);
                  }}
                >
                <View 
                  style={[styles.column, { width: letterColumnWidth, rowGap }]}
                  onLayout={(e) => {
                    leftColOffset.current = { x: e.nativeEvent.layout.x, y: e.nativeEvent.layout.y };
                    rebuildCoords();
                  }}
                >
                  {letters.map((item, index) => {
                    const [laneColor, laneEdge] = LANE_COLORS[index % LANE_COLORS.length];
                    const isMatched = matchedLetters.includes(item.letter);
                    const isSelected = selectedLetter === item.letter;
                    const isWrong = wrongLetterCard === item.letter;

                    return (
                      <View
                        key={item.id}
                        style={[
                          styles.letterCard,
                          { height: cardHeight, backgroundColor: laneColor, borderColor: laneEdge },
                          isSelected && styles.selectedLetterCard,
                          isMatched && styles.matchedLetterCard,
                          isWrong && styles.wrongLetterCard,
                        ]}
                        onLayout={(e) => {
                          const { x, y, width: w, height: h } = e.nativeEvent.layout;
                          letterLocal.current[item.letter] = { x, y, w, h };
                          rebuildCoords();
                        }}
                      >
                        <Text style={[styles.letterText, { fontSize: letterFontSize, lineHeight: Math.round(letterFontSize * 1.15) }]}>
                          {item.letter}
                        </Text>
                        {isMatched ? <Text style={styles.matchedTick}>✓</Text> : null}
                      </View>
                    );
                  })}
                </View>

                <View 
                  style={[styles.column, { width: imageColumnWidth, rowGap }]}
                  onLayout={(e) => {
                    rightColOffset.current = { x: e.nativeEvent.layout.x, y: e.nativeEvent.layout.y };
                    rebuildCoords();
                    setTutorialTick(t => t + 1);
                  }}
                >
                  {images.map(item => {
                    const isMatched = matchedLetters.includes(item.letter);
                    const isWrong = wrongImageLetter === item.letter;
                    const isCelebrating = celebratingLetter === item.letter;
                    const isHovered = hoveredImage === item.letter && !isMatched;

                    return (
                      <View
                        key={item.id}
                        style={[
                          styles.imageCard,
                          { height: cardHeight },
                          isHovered && styles.targetCard,
                          isMatched && styles.matchedCard,
                          isWrong && styles.wrongCard,
                          isCelebrating && styles.celebratingCard,
                        ]}
                        onLayout={(e) => {
                          const { x, y, width: w, height: h } = e.nativeEvent.layout;
                          imageLocal.current[item.letter] = { x, y, w, h };
                          rebuildCoords();
                        }}
                      >
                        <Image source={LETTER_IMAGES[item.letter]} style={[styles.image, { width: imageSize, height: imageSize }]} resizeMode="contain" />
                      </View>
                    );
                  })}
                </View>
                </View>
              )}

              </View>
              </GestureDetector>
            </ScrollView>
          </View>
        </SafeAreaView>
        <TodayLetterBadge letter={selectedLetter} />

        {gameComplete ? (
          <View style={styles.winOverlay}>
            <Confetti />
            <View style={[styles.winCard, isCompactLandscape && styles.winCardCompact]}>
              <Text style={[styles.winTitle, isCompactLandscape && styles.winTitleCompact]}>Great Job!</Text>
              <Text style={[styles.winSubtitle, isCompactLandscape && styles.winSubtitleCompact]}>
                You rebuilt every image lane and finished all 10 rounds.
              </Text>
              <Text style={[styles.winScore, isCompactLandscape && styles.winScoreCompact]}>{score}/{WIN_TARGET}</Text>
              <PrimaryButton
                label="Play Again"
                onPress={resetGame}
                variant="accent"
                size="large"
                style={StyleSheet.flatten([styles.winButton, isCompactLandscape && styles.winButtonCompact])}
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
  headerSide: { flexDirection: 'row', alignItems: 'center', gap: 8 },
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
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  headerCompact: {
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
  headerButton: {
    minWidth: 86,
  },
  headerButtonCompact: {
    minWidth: 72,
  },
  headerCopy: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    ...typography.h2,
    color: colors.text,
    fontWeight: '900',
    textAlign: 'center',
  },
  titleCompact: {
    fontSize: isPad ? 28 : 24,
    lineHeight: isPad ? 34 : 28,
  },
  subtitle: {
    ...typography.body,
    color: colors.textLight,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  subtitleCompact: {
    fontSize: isPad ? 15 : 13,
    lineHeight: isPad ? 20 : 17,
    marginTop: 2,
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
  scoreBadgeCompact: {
    minWidth: 88,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 16,
  },
  scoreLabel: {
    ...typography.caption,
    color: colors.textLight,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  scoreLabelCompact: {
    fontSize: 10,
    lineHeight: 12,
  },
  scoreValue: {
    ...typography.h3,
    color: colors.secondary,
    fontWeight: '900',
  },
  scoreValueCompact: {
    fontSize: isPad ? 24 : 20,
    lineHeight: isPad ? 28 : 22,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: isPad ? spacing.md : spacing.xs,
    paddingBottom: isPad ? spacing.lg : spacing.sm,
  },
  contentCompact: {
    paddingBottom: spacing.sm,
  },
  boardScroll: {
    flex: 1,
    width: '100%',
  },
  boardScrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boardScrollContentCompact: {
    paddingVertical: 0,
  },
  board: {
    borderRadius: isPad ? 36 : 26,
    backgroundColor: 'rgba(255,255,255,0.88)',
    paddingHorizontal: isPad ? spacing.xxl : spacing.lg,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.95)',
    justifyContent: 'center',
    shadowColor: '#3D5A80',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 8,
  },
  boardCompact: {
    borderRadius: 22,
  },
  topStats: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  tipPill: {
    paddingHorizontal: spacing.lg,
    paddingVertical: isPad ? 6 : 4,
    borderRadius: 999,
    backgroundColor: '#E3F7F5',
    borderWidth: 2,
    borderColor: '#BFEAE6',
  },
  tipPillCompact: {
    paddingHorizontal: spacing.md,
    paddingVertical: 2,
  },
  tipPillText: {
    ...typography.label,
    color: '#1E8C84',
    fontWeight: '900',
    fontSize: isPad ? 18 : 14,
    lineHeight: isPad ? 22 : 17,
  },
  tipPillTextCompact: {
    fontSize: 12,
    lineHeight: 14,
  },
  columns: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    width: '100%',
  },
  columnsCompact: {
    columnGap: 0,
  },
  loadingState: {
    minHeight: isPad ? 260 : 220,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  loadingTitle: {
    ...typography.h3,
    color: colors.text,
    fontWeight: '800',
    textAlign: 'center',
  },
  loadingText: {
    ...typography.body,
    color: colors.textLight,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  column: {
    alignItems: 'stretch',
  },
  middleRail: {
    alignItems: 'center',
    justifyContent: 'center',
    width: isPad ? 130 : 56,
  },
  middleRailLine: {
    width: 4,
    flex: 1,
    maxHeight: 360,
    borderRadius: 999,
    backgroundColor: '#D8EEF2',
  },
  middleRailText: {
    ...typography.caption,
    color: colors.textLight,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  letterCard: {
    borderRadius: isPad ? 28 : 20,
    borderWidth: 0,
    borderBottomWidth: isPad ? 7 : 5,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },
  imageCard: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: isPad ? 28 : 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderBottomWidth: isPad ? 7 : 5,
    borderColor: '#DDE8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  selectedLetterCard: {
    borderWidth: 4,
    borderBottomWidth: isPad ? 9 : 7,
    borderColor: '#FFFFFF',
    transform: [{ scale: 1.06 }],
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  matchedLetterCard: {
    opacity: 0.55,
  },
  wrongLetterCard: {
    backgroundColor: colors.danger,
    borderColor: '#B83227',
  },
  matchedTick: {
    position: 'absolute',
    top: 2,
    right: 8,
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  selectedCard: {
    backgroundColor: '#E8FAF7',
    borderColor: colors.secondary,
  },
  targetCard: {
    borderColor: colors.secondary,
    backgroundColor: '#EEFDFC',
    transform: [{ scale: 1.04 }],
  },
  matchedCard: {
    backgroundColor: '#EAF9EE',
    borderColor: colors.success,
  },
  wrongCard: {
    backgroundColor: '#FFE9E7',
    borderColor: colors.danger,
  },
  celebratingCard: {
    backgroundColor: '#E5F8EA',
    borderColor: colors.success,
  },
  letterText: {
    fontWeight: '900',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0,0,0,0.22)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 3,
  },
  letterTextCompact: {
    color: '#FFFFFF',
  },
  cardHint: {
    ...typography.label,
    marginTop: spacing.xs,
    color: colors.textLight,
    textAlign: 'center',
  },
  image: {
    flexShrink: 0,
  },
  imageCopy: {
    flex: 1,
  },
  imageWord: {
    ...typography.bodyLarge,
    color: colors.text,
    fontWeight: '900',
  },
  svgLayer: {
    zIndex: 10,
    elevation: 10,
  },
  tutorialHand: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 11,
    elevation: 11,
  },
  tutorialHandText: { width: 44, height: 44 },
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
  winCardCompact: {
    maxWidth: 380,
    borderRadius: 24,
    padding: spacing.lg,
  },
  winTitle: {
    ...typography.h2,
    color: colors.text,
    fontWeight: '900',
    textAlign: 'center',
  },
  winTitleCompact: {
    fontSize: isPad ? 30 : 26,
    lineHeight: isPad ? 36 : 30,
  },
  winSubtitle: {
    ...typography.bodyLarge,
    color: colors.textLight,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  winSubtitleCompact: {
    fontSize: 15,
    lineHeight: 20,
  },
  winScore: {
    ...typography.h1,
    color: colors.secondary,
    fontWeight: '900',
    marginTop: spacing.lg,
  },
  winScoreCompact: {
    fontSize: isPad ? 42 : 34,
    lineHeight: isPad ? 48 : 38,
    marginTop: spacing.md,
  },
  winButton: {
    alignSelf: 'stretch',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  winButtonCompact: {
    marginTop: spacing.md,
  },
});
