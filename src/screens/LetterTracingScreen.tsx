import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Image,
  useWindowDimensions,
} from 'react-native';
import { ICONS } from '../data/iconImages';
import { STICKER_IMAGES } from '../data/stickerImages';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  GestureDetector,
  Gesture,
} from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withRepeat,
  withSequence,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import Svg, { Path, Circle } from 'react-native-svg';
import {
  playLetterSound,
  playBackgroundMusic,
  playAlphabetSong,
  playScreenIntro,
  stopAlphabetSong,
  stopSound,
  playWordSound,
  playSparkleSound,
} from '../audio/audio';
import * as Haptics from 'expo-haptics';
import { Confetti } from '../components/WinCelebration';
import { cheerOnCorrect } from '../audio/praise';
import { loadSettings, AppSettings } from '../storage/settings';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import { getIsCompactLandscape, isPad } from '../utils/device';
import { ALPHABET, ALPHABET_DATA } from '../data/letters';
import { LETTER_IMAGES } from '../data/letterImages';
import { PrimaryButton } from '../components/PrimaryButton';
import { BaseScreenProps } from '../navigation/types';
import { celebrateWin, loadProgress, recordLetter } from '../storage/progress';
import { lettersWithName } from '../data/rewards';
import { TodayLetterBadge, todaysLetter } from '../components/TodayLetterBadge';
import { GameBackButton, ScoreBadge } from '../components/GameChrome';
import { HelpButton, useGuide } from '../components/GameGuide';

type Point = { x: number; y: number };

type LetterGuide = {
  char: string;
  strokes: Point[][];
};

const TODDLER_TRACE_TOLERANCE = isPad ? 110 : 88;
const DOT_RADIUS = isPad ? 12 : 8;
const GUIDE_STROKE_WIDTH = isPad ? 50 : 36;
const USER_STROKE_WIDTH = isPad ? 20 : 14;
const TODDLER_WIN_TARGET = 10;

const getRandomGameLetters = (count: number): string[] => {
  const today = todaysLetter();
  const shuffled = [...ALPHABET].filter(l => l !== today).sort(() => Math.random() - 0.5);
  return [today, ...shuffled].slice(0, count);
};

const generateLetterGuides = (cx: number, cy: number, size: number): { [key: string]: Point[][] } => {
  const s = size * 0.4;
  const t = s * 0.15;

  return {
    A: [
      [{ x: cx - s, y: cy + s }, { x: cx, y: cy - s }, { x: cx + s, y: cy + s }],
      [{ x: cx - s * 0.5, y: cy }, { x: cx + s * 0.5, y: cy }],
    ],
    B: [
      [{ x: cx - s * 0.6, y: cy - s }, { x: cx - s * 0.6, y: cy + s }],
      [{ x: cx - s * 0.6, y: cy - s }, { x: cx + s * 0.3, y: cy - s }, { x: cx + s * 0.5, y: cy - s * 0.5 }, { x: cx + s * 0.3, y: cy }, { x: cx - s * 0.6, y: cy }],
      [{ x: cx - s * 0.6, y: cy }, { x: cx + s * 0.4, y: cy }, { x: cx + s * 0.6, y: cy + s * 0.5 }, { x: cx + s * 0.3, y: cy + s }, { x: cx - s * 0.6, y: cy + s }],
    ],
    C: [
      [{ x: cx + s * 0.6, y: cy - s * 0.7 }, { x: cx, y: cy - s }, { x: cx - s * 0.6, y: cy - s * 0.5 }, { x: cx - s * 0.6, y: cy + s * 0.5 }, { x: cx, y: cy + s }, { x: cx + s * 0.6, y: cy + s * 0.7 }],
    ],
    D: [
      [{ x: cx - s * 0.6, y: cy - s }, { x: cx - s * 0.6, y: cy + s }],
      [{ x: cx - s * 0.6, y: cy - s }, { x: cx + s * 0.2, y: cy - s }, { x: cx + s * 0.6, y: cy - s * 0.3 }, { x: cx + s * 0.6, y: cy + s * 0.3 }, { x: cx + s * 0.2, y: cy + s }, { x: cx - s * 0.6, y: cy + s }],
    ],
    E: [
      [{ x: cx - s * 0.5, y: cy - s }, { x: cx - s * 0.5, y: cy + s }],
      [{ x: cx - s * 0.5, y: cy - s }, { x: cx + s * 0.5, y: cy - s }],
      [{ x: cx - s * 0.5, y: cy }, { x: cx + s * 0.3, y: cy }],
      [{ x: cx - s * 0.5, y: cy + s }, { x: cx + s * 0.5, y: cy + s }],
    ],
    F: [
      [{ x: cx - s * 0.5, y: cy - s }, { x: cx - s * 0.5, y: cy + s }],
      [{ x: cx - s * 0.5, y: cy - s }, { x: cx + s * 0.5, y: cy - s }],
      [{ x: cx - s * 0.5, y: cy }, { x: cx + s * 0.3, y: cy }],
    ],
    G: [
      [{ x: cx + s * 0.6, y: cy - s * 0.7 }, { x: cx, y: cy - s }, { x: cx - s * 0.6, y: cy - s * 0.5 }, { x: cx - s * 0.6, y: cy + s * 0.5 }, { x: cx, y: cy + s }, { x: cx + s * 0.6, y: cy + s * 0.5 }, { x: cx + s * 0.6, y: cy }, { x: cx + s * 0.2, y: cy }],
    ],
    H: [
      [{ x: cx - s * 0.6, y: cy - s }, { x: cx - s * 0.6, y: cy + s }],
      [{ x: cx + s * 0.6, y: cy - s }, { x: cx + s * 0.6, y: cy + s }],
      [{ x: cx - s * 0.6, y: cy }, { x: cx + s * 0.6, y: cy }],
    ],
    I: [
      [{ x: cx, y: cy - s }, { x: cx, y: cy + s }],
      [{ x: cx - s * 0.3, y: cy - s }, { x: cx + s * 0.3, y: cy - s }],
      [{ x: cx - s * 0.3, y: cy + s }, { x: cx + s * 0.3, y: cy + s }],
    ],
    J: [
      [{ x: cx + s * 0.3, y: cy - s }, { x: cx + s * 0.3, y: cy + s * 0.6 }, { x: cx, y: cy + s }, { x: cx - s * 0.3, y: cy + s * 0.6 }],
    ],
    K: [
      [{ x: cx - s * 0.5, y: cy - s }, { x: cx - s * 0.5, y: cy + s }],
      [{ x: cx + s * 0.5, y: cy - s }, { x: cx - s * 0.5, y: cy }],
      [{ x: cx - s * 0.5, y: cy }, { x: cx + s * 0.5, y: cy + s }],
    ],
    L: [
      [{ x: cx - s * 0.5, y: cy - s }, { x: cx - s * 0.5, y: cy + s }],
      [{ x: cx - s * 0.5, y: cy + s }, { x: cx + s * 0.5, y: cy + s }],
    ],
    M: [
      [{ x: cx - s * 0.7, y: cy + s }, { x: cx - s * 0.7, y: cy - s }, { x: cx, y: cy + s * 0.3 }, { x: cx + s * 0.7, y: cy - s }, { x: cx + s * 0.7, y: cy + s }],
    ],
    N: [
      [{ x: cx - s * 0.6, y: cy + s }, { x: cx - s * 0.6, y: cy - s }, { x: cx + s * 0.6, y: cy + s }, { x: cx + s * 0.6, y: cy - s }],
    ],
    O: [
      [{ x: cx, y: cy - s }, { x: cx - s * 0.6, y: cy - s * 0.5 }, { x: cx - s * 0.6, y: cy + s * 0.5 }, { x: cx, y: cy + s }, { x: cx + s * 0.6, y: cy + s * 0.5 }, { x: cx + s * 0.6, y: cy - s * 0.5 }, { x: cx, y: cy - s }],
    ],
    P: [
      [{ x: cx - s * 0.5, y: cy - s }, { x: cx - s * 0.5, y: cy + s }],
      [{ x: cx - s * 0.5, y: cy - s }, { x: cx + s * 0.3, y: cy - s }, { x: cx + s * 0.5, y: cy - s * 0.5 }, { x: cx + s * 0.3, y: cy }, { x: cx - s * 0.5, y: cy }],
    ],
    Q: [
      [{ x: cx, y: cy - s }, { x: cx - s * 0.6, y: cy - s * 0.5 }, { x: cx - s * 0.6, y: cy + s * 0.5 }, { x: cx, y: cy + s }, { x: cx + s * 0.6, y: cy + s * 0.5 }, { x: cx + s * 0.6, y: cy - s * 0.5 }, { x: cx, y: cy - s }],
      [{ x: cx + s * 0.2, y: cy + s * 0.4 }, { x: cx + s * 0.7, y: cy + s }],
    ],
    R: [
      [{ x: cx - s * 0.5, y: cy - s }, { x: cx - s * 0.5, y: cy + s }],
      [{ x: cx - s * 0.5, y: cy - s }, { x: cx + s * 0.3, y: cy - s }, { x: cx + s * 0.5, y: cy - s * 0.5 }, { x: cx + s * 0.3, y: cy }, { x: cx - s * 0.5, y: cy }],
      [{ x: cx + s * 0.1, y: cy }, { x: cx + s * 0.5, y: cy + s }],
    ],
    S: [
      [{ x: cx + s * 0.5, y: cy - s * 0.7 }, { x: cx, y: cy - s }, { x: cx - s * 0.5, y: cy - s * 0.6 }, { x: cx - s * 0.5, y: cy - s * 0.2 }, { x: cx + s * 0.5, y: cy + s * 0.2 }, { x: cx + s * 0.5, y: cy + s * 0.6 }, { x: cx, y: cy + s }, { x: cx - s * 0.5, y: cy + s * 0.7 }],
    ],
    T: [
      [{ x: cx - s * 0.6, y: cy - s }, { x: cx + s * 0.6, y: cy - s }],
      [{ x: cx, y: cy - s }, { x: cx, y: cy + s }],
    ],
    U: [
      [{ x: cx - s * 0.6, y: cy - s }, { x: cx - s * 0.6, y: cy + s * 0.5 }, { x: cx, y: cy + s }, { x: cx + s * 0.6, y: cy + s * 0.5 }, { x: cx + s * 0.6, y: cy - s }],
    ],
    V: [
      [{ x: cx - s * 0.6, y: cy - s }, { x: cx, y: cy + s }, { x: cx + s * 0.6, y: cy - s }],
    ],
    W: [
      [{ x: cx - s * 0.8, y: cy - s }, { x: cx - s * 0.4, y: cy + s }, { x: cx, y: cy - s * 0.2 }, { x: cx + s * 0.4, y: cy + s }, { x: cx + s * 0.8, y: cy - s }],
    ],
    X: [
      [{ x: cx - s * 0.6, y: cy - s }, { x: cx + s * 0.6, y: cy + s }],
      [{ x: cx + s * 0.6, y: cy - s }, { x: cx - s * 0.6, y: cy + s }],
    ],
    Y: [
      [{ x: cx - s * 0.6, y: cy - s }, { x: cx, y: cy }],
      [{ x: cx + s * 0.6, y: cy - s }, { x: cx, y: cy }],
      [{ x: cx, y: cy }, { x: cx, y: cy + s }],
    ],
    Z: [
      [{ x: cx - s * 0.5, y: cy - s }, { x: cx + s * 0.5, y: cy - s }, { x: cx - s * 0.5, y: cy + s }, { x: cx + s * 0.5, y: cy + s }],
    ],
  };
};

const pointsToSvgPath = (points: Point[]): string => {
  if (points.length === 0) return '';
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    d += ` L ${points[i].x} ${points[i].y}`;
  }
  return d;
};

const distToSegment = (p: Point, a: Point, b: Point): number => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const projX = a.x + t * dx;
  const projY = a.y + t * dy;
  return Math.hypot(p.x - projX, p.y - projY);
};

const distToPolyline = (p: Point, polyline: Point[]): number => {
  let minDist = Infinity;
  for (let i = 0; i < polyline.length - 1; i++) {
    const d = distToSegment(p, polyline[i], polyline[i + 1]);
    if (d < minDist) minDist = d;
  }
  return minDist;
};

const polylineLength = (points: Point[]): number => {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return total;
};

const getPolylineProgressPoints = (points: Point[], progress: number): Point[] => {
  if (points.length === 0) return [];
  if (points.length === 1 || progress <= 0) return [points[0]];
  if (progress >= 1) return points;

  const totalLength = polylineLength(points);
  const targetLength = totalLength * progress;
  let traversed = 0;
  const result: Point[] = [points[0]];

  for (let i = 1; i < points.length; i++) {
    const start = points[i - 1];
    const end = points[i];
    const segmentLength = Math.hypot(end.x - start.x, end.y - start.y);

    if (segmentLength === 0) {
      continue;
    }

    if (traversed + segmentLength >= targetLength) {
      const remaining = targetLength - traversed;
      const t = remaining / segmentLength;
      result.push({
        x: start.x + (end.x - start.x) * t,
        y: start.y + (end.y - start.y) * t,
      });
      break;
    }

    result.push(end);
    traversed += segmentLength;
  }

  return result;
};

const getArrowPath = (points: Point[], size: number): string => {
  if (points.length < 2) return '';

  const tip = points[points.length - 1];
  let base = points[points.length - 2];

  for (let i = points.length - 2; i >= 0; i--) {
    if (Math.hypot(tip.x - points[i].x, tip.y - points[i].y) > 0.5) {
      base = points[i];
      break;
    }
  }

  const angle = Math.atan2(tip.y - base.y, tip.x - base.x);
  const wing = Math.PI / 7;
  const left = {
    x: tip.x - size * Math.cos(angle - wing),
    y: tip.y - size * Math.sin(angle - wing),
  };
  const right = {
    x: tip.x - size * Math.cos(angle + wing),
    y: tip.y - size * Math.sin(angle + wing),
  };

  return `M ${left.x} ${left.y} L ${tip.x} ${tip.y} L ${right.x} ${right.y}`;
};

const LETTER_COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
  '#FFEAA7', '#DDA0DD', '#FF8C69', '#87CEEB',
  '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
];

export const LetterTracingScreen: React.FC<BaseScreenProps<'LetterTracing'>> = ({ navigation, route }) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const isCompactLandscape = getIsCompactLandscape(width, height);

  const [settings, setSettings] = useState<AppSettings | null>(null);
  const soundEnabled = settings?.soundEnabled ?? true;

  const [letterIndex, setLetterIndex] = useState(0);
  const initialLetters = useRef(getRandomGameLetters(TODDLER_WIN_TARGET));
  const [gameLetters, setGameLetters] = useState<string[]>(initialLetters.current);
  const [guideProgress, setGuideProgress] = useState(0);
  const [retryHint, setRetryHint] = useState(false);
  const [playAgainReady, setPlayAgainReady] = useState(false);
  const [currentStrokeIndex, setCurrentStrokeIndex] = useState(0);
  const [userPaths, setUserPaths] = useState<string[]>([]);
  const [currentPath, setCurrentPath] = useState<Point[]>([]);
  const [completedStrokes, setCompletedStrokes] = useState<boolean[]>([]);
  const [score, setScore] = useState(0);
  const [isWinning, setIsWinning] = useState(false);
  const [introReady, setIntroReady] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [highlightedWinLetter, setHighlightedWinLetter] = useState<string | null>(null);
  const guide = useGuide(`${letterIndex}-${currentStrokeIndex}-${userPaths.length}-${currentPath.length > 0}`);

  const winScale = useSharedValue(0);
  const winJump = useSharedValue(0);
  const successScale = useSharedValue(0);
  const winTimeouts = useRef<ReturnType<typeof setTimeout>[]>([]);
  const svgRef = useRef<React.ComponentRef<typeof View>>(null);
  const svgLayout = useRef({ x: 0, y: 0 });

  const safeWidth = width - insets.left - insets.right;
  const safeHeight = height - insets.top - insets.bottom;
  const winTarget = TODDLER_WIN_TARGET;

  // Name mode: trace the letters of the child's name first, then random letters.
  const childName = useRef('');
  useEffect(() => {
    loadProgress().then(progress => {
      childName.current = progress.childName;
      if (progress.childName) {
        setGameLetters(current => (current === initialLetters.current ? lettersWithName(progress.childName, winTarget) : current));
      }
    });
  }, [winTarget]);
  const traceTolerance = TODDLER_TRACE_TOLERANCE;
  const guideStrokeWidth = GUIDE_STROKE_WIDTH * (isCompactLandscape ? 0.96 : 1.18);
  const userStrokeWidth = USER_STROKE_WIDTH * (isCompactLandscape ? 0.94 : 1.2);
  const dotRadius = DOT_RADIUS * (isCompactLandscape ? 1.05 : 1.35);
  // The tracing pad sits in a coloured frame, with a picture card on its left and the
  // round's stars on its right when there is room beside it.
  const frameWidth = isCompactLandscape ? 8 : 12;
  const canvasSize = (isCompactLandscape
    ? Math.min(safeWidth * 0.5, safeHeight * 0.68)
    : Math.min(safeWidth * 0.6, safeHeight * 0.78)) - frameWidth * 2;
  const sideCardWidth = Math.min(
    isPad || !isCompactLandscape ? 240 : 170,
    Math.floor((safeWidth - canvasSize - frameWidth * 2) / 2) - (isCompactLandscape ? 20 : 40),
  );
  const showSideCards = width > height && sideCardWidth >= 110;
  // Two even rows of five stars.
  const starCell = Math.floor((sideCardWidth - spacing.sm * 2 - 6 - 4 * 4) / 5);
  const centerX = canvasSize / 2;
  const centerY = canvasSize / 2;

  const currentLetter = gameLetters[letterIndex] ?? gameLetters[0] ?? ALPHABET[0];
  const letterData = ALPHABET_DATA.find(data => data.char === currentLetter) ?? ALPHABET_DATA[0];
  const currentLetterImage = LETTER_IMAGES[currentLetter];
  const guides = generateLetterGuides(centerX, centerY, canvasSize);
  const currentGuide = guides[currentLetter] || [];
  const activeStroke = currentGuide[currentStrokeIndex];
  const activeStrokeStart = activeStroke?.[0];
  const activeStrokeEnd = activeStroke?.[activeStroke.length - 1];
  const activeStrokeProgressPoints = activeStroke ? getPolylineProgressPoints(activeStroke, guideProgress) : [];
  const activeStrokePath = activeStrokeProgressPoints.length > 0 ? pointsToSvgPath(activeStrokeProgressPoints) : '';
  const activeArrowPath = activeStrokeProgressPoints.length > 1
    ? getArrowPath(activeStrokeProgressPoints, isCompactLandscape ? 14 : isPad ? 28 : 20)
    : '';
  const startDotColor = '#FFD54A';
  // A finger rides the tip of the moving guide line, showing which way to trace.
  const guideTip = activeStrokeProgressPoints[activeStrokeProgressPoints.length - 1];
  const showTraceHand = guide.show && !!guideTip && currentPath.length === 0 && !isWinning && !showSuccess;
  const traceHandSize = isCompactLandscape ? 40 : isPad ? 60 : 48;

  const winOverlayStyle = useAnimatedStyle(() => ({
    opacity: winScale.value,
  }));

  const winJumpStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: winJump.value }],
  }));

  const successStyle = useAnimatedStyle(() => ({
    transform: [{ scale: successScale.value }],
    opacity: successScale.value,
  }));

  useEffect(() => {
    if (isFocused) {
      setIntroReady(false);
      loadSettings().then(s => {
        setSettings(s);
        playBackgroundMusic(s.bgMusicEnabled, 'play');
        playScreenIntro('letterTracing', s.soundEnabled, () => setIntroReady(true));
      });
    } else {
      setIntroReady(false);
      playBackgroundMusic(false, 'play');
      stopSound();
      stopAlphabetSong();
    }
    return () => {
      stopSound();
      stopAlphabetSong();
      winTimeouts.current.forEach(clearTimeout);
    };
  }, [isFocused]);

  useEffect(() => {
    if (isFocused && soundEnabled && introReady) {
      const timer = setTimeout(() => {
        playLetterSound(currentLetter, soundEnabled);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [currentLetter, introReady, isFocused, soundEnabled]);

  useEffect(() => {
    setCurrentStrokeIndex(0);
    setUserPaths([]);
    setCurrentPath([]);
    setCompletedStrokes(new Array(currentGuide.length).fill(false));
    setRetryHint(false);
    setShowSuccess(false);
    successScale.value = 0;
  }, [letterIndex]);

  useEffect(() => {
    if (!activeStroke || activeStroke.length < 2 || isWinning) {
      setGuideProgress(0);
      return;
    }

    setGuideProgress(0);
    const progressTimer = setInterval(() => {
      setGuideProgress(prev => {
        const next = prev + 0.03;
        return next > 1 ? 0 : next;
      });
    }, 45);

    return () => clearInterval(progressTimer);
  }, [currentStrokeIndex, currentLetter, isWinning]);

  const checkStrokeAccuracy = useCallback((userPoints: Point[], guideStroke: Point[]): boolean => {
    if (userPoints.length < 2 || guideStroke.length === 0) return false;

    let nearPoints = 0;
    for (const p of userPoints) {
      if (distToPolyline(p, guideStroke) < traceTolerance) {
        nearPoints++;
      }
    }
    const ratio = nearPoints / userPoints.length;
    const guideCoverage =
      guideStroke.filter(point => distToPolyline(point, userPoints) < traceTolerance).length / guideStroke.length;
    const userLength = polylineLength(userPoints);
    const guideLength = polylineLength(guideStroke);
    const lengthCoverage = guideLength > 0 ? userLength / guideLength : 0;

    const startDist = Math.hypot(
      userPoints[0].x - guideStroke[0].x,
      userPoints[0].y - guideStroke[0].y
    );
    const endDist = Math.hypot(
      userPoints[userPoints.length - 1].x - guideStroke[guideStroke.length - 1].x,
      userPoints[userPoints.length - 1].y - guideStroke[guideStroke.length - 1].y
    );

    const startOk = startDist < traceTolerance * 2.8;
    const endOk = endDist < traceTolerance * 3.4;
    const minRatio = 0.7;
    const minGuideCoverage = 0.7;
    const minLengthCoverage = 0.65;
    const maxLengthCoverage = 1.7;
    return (
      startOk &&
      endOk &&
      ratio >= minRatio &&
      guideCoverage >= minGuideCoverage &&
      lengthCoverage >= minLengthCoverage &&
      lengthCoverage <= maxLengthCoverage
    );
  }, [traceTolerance]);

  const handleStrokeComplete = useCallback((points: Point[]) => {
    if (currentStrokeIndex >= currentGuide.length) return;

    const guideStroke = currentGuide[currentStrokeIndex];
    const accurate = checkStrokeAccuracy(points, guideStroke);

    if (accurate) {
      playLetterSound('correct', soundEnabled);
      const pathStr = pointsToSvgPath(points);
      setUserPaths(prev => [...prev, pathStr]);
      setCompletedStrokes(prev => {
        const next = [...prev];
        next[currentStrokeIndex] = true;
        return next;
      });

      const nextStroke = currentStrokeIndex + 1;
      if (nextStroke >= currentGuide.length) {
        recordLetter(currentLetter);
        setShowSuccess(true);
        successScale.value = withSpring(1, { damping: 8 });
        // Name the letter the child just wrote, then its word ("B ... Ball!").
        setTimeout(() => playLetterSound(currentLetter, soundEnabled), 450);
        setTimeout(() => playWordSound(currentLetter, soundEnabled), 1250);
        setTimeout(() => playSparkleSound(soundEnabled), 300);
        const cheer = cheerOnCorrect(soundEnabled, 2250);

        setTimeout(() => {
          if (letterIndex + 1 >= gameLetters.length) {
            setScore(s => s + 1);
            showWinEffect();
          } else {
            setScore(s => s + 1);
            setLetterIndex(i => i + 1);
          }
        }, 2300 + cheer);
      } else {
        setCurrentStrokeIndex(nextStroke);
      }
    } else if (points.length > 4) {
      // Not quite: a little buzz, and the guide arrow starts again from the beginning to show the way.
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
      setGuideProgress(0);
      setRetryHint(true);
    }
    setCurrentPath([]);
  }, [currentStrokeIndex, currentGuide, checkStrokeAccuracy, soundEnabled, letterIndex, gameLetters.length]);

  const handleStrokeCompleteJS = useCallback((points: Point[]) => {
    handleStrokeComplete(points);
  }, [handleStrokeComplete]);

  const currentPathRef = useRef<Point[]>([]);
  const beginStroke = useCallback((x: number, y: number) => {
    const nextPath = [{ x, y }];
    currentPathRef.current = nextPath;
    setCurrentPath(nextPath);
  }, []);

  const appendStrokePoint = useCallback((x: number, y: number) => {
    const nextPath = [...currentPathRef.current, { x, y }];
    currentPathRef.current = nextPath;
    setCurrentPath(nextPath);
  }, []);

  const endStroke = useCallback(() => {
    const points = currentPathRef.current;
    currentPathRef.current = [];
    handleStrokeCompleteJS(points);
  }, [handleStrokeCompleteJS]);

  const gesture = Gesture.Pan()
    .onStart((e) => {
      'worklet';
      runOnJS(beginStroke)(e.x, e.y);
    })
    .onUpdate((e) => {
      'worklet';
      runOnJS(appendStrokePoint)(e.x, e.y);
    })
    .onEnd(() => {
      'worklet';
      runOnJS(endStroke)();
    });

  const showWinEffect = useCallback(() => {
    setIsWinning(true);
    celebrateWin('tracing');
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

  const handleRestart = () => {
    stopAlphabetSong();
    setPlayAgainReady(false);
    setIsWinning(false);
    setScore(0);
    setGameLetters(childName.current ? lettersWithName(childName.current, winTarget) : getRandomGameLetters(winTarget));
    setLetterIndex(0);
    setHighlightedWinLetter(null);
    winScale.value = 0;
    winJump.value = 0;
    winTimeouts.current.forEach(clearTimeout);
    winTimeouts.current = [];
    if (settings?.bgMusicEnabled) {
      playBackgroundMusic(true, 'play');
    }
  };

  const strokeColor = LETTER_COLORS[letterIndex % LETTER_COLORS.length];

  return (
    <View style={styles.container}>
      <ImageBackground source={require('../../assets/images/background.png')} style={styles.backgroundImage} resizeMode="cover" imageStyle={{ width: '100%', height: '100%' }}>
        <View style={styles.overlay} />
        <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
          <View style={[styles.header, isCompactLandscape && styles.headerCompact]}>
            <View style={styles.headerSide}>
              <GameBackButton onPress={() => navigation.goBack()} compact={isCompactLandscape} />
              <HelpButton onPress={() => { playScreenIntro('letterTracing', soundEnabled); guide.replay(); }} compact={isCompactLandscape} />
            </View>
            <View style={[styles.letterInfo, isCompactLandscape && styles.letterInfoCompact]}>
              {showSideCards ? null : currentLetterImage ? (
                <Image
                  source={currentLetterImage}
                  style={[styles.letterImage, isCompactLandscape && styles.letterImageCompact]}
                  resizeMode="contain"
                />
              ) : (
                <Text style={[styles.letterEmoji, isCompactLandscape && styles.letterEmojiCompact]}>
                  {letterData.emoji}
                </Text>
              )}
              <Text style={[styles.letterLabel, isCompactLandscape && styles.letterLabelCompact]}>
                {showSideCards ? 'Trace the letter' : `${currentLetter} for ${letterData.word}`}
              </Text>
            </View>
            <ScoreBadge value={score} total={winTarget} compact={isCompactLandscape} label="letters traced" />
          </View>

          <View style={[styles.mainContent, isCompactLandscape && styles.mainContentCompact]}>
            <View style={[styles.instructionContainer, isCompactLandscape && styles.instructionContainerCompact]}>
              <View style={styles.iconRow}>
                <Text style={[styles.instruction, isCompactLandscape && styles.instructionCompact]}>
                  {retryHint ? 'Try again! Start at the dot' : 'Follow the yellow line'}
                </Text>
                {retryHint && (
                  <Image source={ICONS.sparkle} style={isCompactLandscape ? styles.hintSparkleCompact : styles.hintSparkle} resizeMode="contain" accessible={false} />
                )}
              </View>
              {currentGuide.length > 1 ? (
                <View style={styles.strokePips} accessibilityLabel={`Line ${currentStrokeIndex + 1} of ${currentGuide.length}`}>
                  {currentGuide.map((_, idx) => (
                    <View
                      key={`pip-${idx}`}
                      style={[
                        styles.strokePip,
                        idx < currentStrokeIndex && styles.strokePipDone,
                        idx === currentStrokeIndex && { backgroundColor: strokeColor, transform: [{ scale: 1.25 }] },
                      ]}
                    />
                  ))}
                </View>
              ) : null}
            </View>

            <View style={styles.stageRow}>
            {showSideCards ? (
              <View style={[styles.sideCard, { width: sideCardWidth }]}>
                {currentLetterImage ? (
                  <Image
                    source={currentLetterImage}
                    style={{ width: sideCardWidth * 0.62, height: sideCardWidth * 0.62 }}
                    resizeMode="contain"
                    accessible={false}
                  />
                ) : (
                  <Text style={{ fontSize: sideCardWidth * 0.4 }}>{letterData.emoji}</Text>
                )}
                <Text style={[styles.sideLetter, { color: strokeColor, fontSize: Math.round(sideCardWidth * 0.26) }]}>
                  {currentLetter}
                </Text>
                <Text style={[styles.sideWord, { fontSize: Math.max(14, Math.round(sideCardWidth * 0.12)) }]} numberOfLines={1} adjustsFontSizeToFit>
                  {letterData.word}
                </Text>
              </View>
            ) : null}

            <View style={[styles.canvasFrame, { borderColor: strokeColor, borderWidth: frameWidth, borderBottomWidth: frameWidth + 4 }]}>

            <GestureDetector gesture={gesture}>
              <View
                ref={svgRef}
                style={[styles.canvas, { width: canvasSize, height: canvasSize }]}
                onLayout={(e) => {
                  svgRef.current?.measureInWindow((x, y) => {
                    svgLayout.current = { x, y };
                  });
                }}
              >
                <Svg width={canvasSize} height={canvasSize} style={StyleSheet.absoluteFill}>
                  {currentGuide.map((stroke, idx) => (
                    <Path
                      key={`guide-${idx}`}
                      d={pointsToSvgPath(stroke)}
                      stroke={completedStrokes[idx] ? colors.success + '30' : (idx === currentStrokeIndex ? strokeColor + '40' : '#DDD')}
                      strokeWidth={guideStrokeWidth}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="none"
                    />
                  ))}

                  {activeStrokePath ? (
                    <Path
                      d={activeStrokePath}
                      stroke="#FFD54A"
                      strokeWidth={guideStrokeWidth * 0.34}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="none"
                    />
                  ) : null}

                  {activeArrowPath ? (
                    <Path
                      d={activeArrowPath}
                      stroke="#FFB703"
                      strokeWidth={isPad ? 10 : 7}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="none"
                    />
                  ) : null}

                  {userPaths.map((pathD, idx) => (
                    <Path
                      key={`user-${idx}`}
                      d={pathD}
                      stroke={colors.success}
                      strokeWidth={userStrokeWidth}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="none"
                    />
                  ))}

                  {currentPath.length > 0 && (
                    <Path
                      d={pointsToSvgPath(currentPath)}
                      stroke={strokeColor}
                      strokeWidth={userStrokeWidth}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="none"
                    />
                  )}

                  {activeStrokeStart && activeStrokeEnd && (
                    <>
                      <Circle
                        cx={activeStrokeStart.x}
                        cy={activeStrokeStart.y}
                        r={dotRadius}
                        fill={startDotColor}
                      />
                      <Circle
                        cx={activeStrokeEnd.x}
                        cy={activeStrokeEnd.y}
                        r={dotRadius}
                        fill={colors.danger}
                      />
                    </>
                  )}
                </Svg>

                {showTraceHand && guideTip && (
                  <Image
                    source={ICONS.guideHand}
                    resizeMode="contain"
                    accessible={false}
                    pointerEvents="none"
                    style={[styles.traceHand, {
                      // the fingertip is at the top centre of the art
                      left: guideTip.x - traceHandSize * 0.675, top: guideTip.y - traceHandSize * 0.027,
                      width: traceHandSize * 1.35, height: traceHandSize * 1.35,
                    }]}
                  />
                )}

                {showSuccess && (
                  <Animated.View style={[styles.successOverlay, successStyle]}>
                    <Image source={ICONS.goalStarOn} style={styles.successStar} resizeMode="contain" accessible={false} />
                  </Animated.View>
                )}
              </View>
            </GestureDetector>
            </View>

            {showSideCards ? (
              <View style={[styles.sideCard, { width: sideCardWidth }]} accessibilityLabel={`${score} of ${winTarget} letters traced`}>
                <View style={[styles.starGrid, { width: starCell * 5 + 4 * 4 }]}>
                  {Array.from({ length: winTarget }, (_, idx) => (
                    <Image
                      key={`star-${idx}`}
                      source={idx < score ? ICONS.goalStarOn : ICONS.goalStarOff}
                      style={{ width: starCell, height: Math.round(starCell * 1.1) }}
                      resizeMode="contain"
                      accessible={false}
                    />
                  ))}
                </View>
              </View>
            ) : null}
            </View>
          </View>
        </SafeAreaView>
        <TodayLetterBadge letter={isWinning ? null : currentLetter} />

        {isWinning && (
          <Animated.View style={[styles.winOverlay, winOverlayStyle]}>
            <PrimaryButton
              label="Lobby"
              onPress={() => navigation.popTo('WorldMap')}
              variant="secondary"
              size="small"
              style={styles.lobbyButton}
            />
            <Confetti />
            <View style={styles.iconRow}>
              <Text style={styles.winTitle}>Amazing Tracing!</Text>
              <Image source={STICKER_IMAGES.pencil} style={styles.winPencil} resizeMode="contain" accessible={false} />
            </View>
            <View style={styles.winGrid}>
              {ALPHABET_DATA.map(data => (
                <Animated.View
                  key={data.char}
                  style={[
                    styles.winLetterItem,
                    highlightedWinLetter === data.char && styles.highlightedLetter,
                    winJumpStyle,
                  ]}
                >
                  <Text style={styles.winLetterText}>{data.char}</Text>
                </Animated.View>
              ))}
            </View>
            {playAgainReady && (
              <PrimaryButton
                label="Play Again"
                onPress={handleRestart}
                style={styles.restartButton}
              />
            )}
          </Animated.View>
        )}
      </ImageBackground>
    </View>
  );
};

const styles = StyleSheet.create({
  headerSide: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  traceHand: { position: 'absolute' },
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
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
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
  },
  headerCompact: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
  backButton: {
    minWidth: 44,
  },
  backButtonCompact: {
    minWidth: 72,
  },
  letterInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  letterInfoCompact: {
    flex: 1,
    justifyContent: 'center',
  },
  letterEmoji: {
    fontSize: isPad ? 32 : 24,
  },
  letterEmojiCompact: {
    fontSize: 20,
  },
  letterImage: {
    width: isPad ? 64 : 48,
    height: isPad ? 64 : 48,
  },
  letterImageCompact: {
    width: 36,
    height: 36,
  },
  letterLabel: {
    ...typography.h3,
    color: colors.text,
    fontWeight: '800',
  },
  letterLabelCompact: {
    flexShrink: 1,
    fontSize: 20,
    lineHeight: 24,
  },
  scoreBadge: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  scoreBadgeCompact: {
    borderRadius: 16,
    paddingHorizontal: spacing.sm,
  },
  scoreText: {
    color: '#FFF',
    fontWeight: '800',
    fontSize: isPad ? 18 : 14,
  },
  scoreTextCompact: {
    fontSize: 12,
  },
  mainContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: spacing.lg,
  },
  mainContentCompact: {
    justifyContent: 'flex-start',
    paddingBottom: spacing.md,
  },
  instructionContainer: {
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  instructionContainerCompact: {
    marginBottom: spacing.xs,
  },
  instruction: {
    ...typography.bodyLarge,
    color: colors.textLight,
    fontWeight: '600',
    marginTop: spacing.xs,
  },
  instructionCompact: {
    fontSize: 14,
    lineHeight: 18,
    marginTop: 0,
    textAlign: 'center',
    paddingHorizontal: spacing.md,
  },
  skipButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: colors.secondary + '20',
    borderRadius: 12,
  },
  skipText: {
    display: 'none',
    color: colors.secondary,
    fontWeight: '700',
    fontSize: 13,
  },
  canvas: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    overflow: 'hidden',
  },
  canvasFrame: {
    borderRadius: 30,
    backgroundColor: colors.surface,
    shadowColor: '#3D5A80',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 8,
  },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: isPad ? 40 : 20,
  },
  sideCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#3D5A80',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 5,
  },
  sideLetter: {
    fontWeight: '900',
    marginTop: spacing.xs,
  },
  sideWord: {
    fontWeight: '900',
    color: colors.text,
  },
  starGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 4,
  },
  strokePips: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  strokePip: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#D9E2EA',
  },
  strokePipDone: {
    backgroundColor: colors.success,
  },
  successOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(46, 204, 113, 0.15)',
  },
  successStar: { width: isPad ? 96 : 72, height: isPad ? 96 : 72 },
  iconRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  hintSparkle: { width: 22, height: 22, marginTop: spacing.xs },
  hintSparkleCompact: { width: 16, height: 16 },
  winPencil: { width: isPad ? 48 : 38, height: isPad ? 48 : 38, marginBottom: spacing.lg },
  winOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 255, 255, 0.97)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  lobbyButton: {
    position: 'absolute',
    top: spacing.xxxl,
    left: spacing.lg,
  },
  winTitle: {
    fontSize: isPad ? 36 : 28,
    fontWeight: '900',
    color: colors.primary,
    marginBottom: spacing.lg,
  },
  winGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.xs,
    maxWidth: 600,
  },
  winLetterItem: {
    width: isPad ? 44 : 32,
    height: isPad ? 44 : 32,
    borderRadius: isPad ? 22 : 16,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#EEE',
  },
  highlightedLetter: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  winLetterText: {
    fontSize: isPad ? 20 : 14,
    fontWeight: '800',
    color: colors.text,
  },
  restartButton: {
    marginTop: spacing.xl,
  },
});
