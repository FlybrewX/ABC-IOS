import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  ScrollView,
  ImageBackground,
  Image,
  TouchableOpacity,
  Modal,
  Alert,
  Platform,
  Linking,
  useWindowDimensions,
} from 'react-native';
import { DECO_ICONS, ICONS } from '../data/iconImages';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import { isPad, SCREEN_WIDTH, SCREEN_HEIGHT } from '../utils/device';
import { ALPHABET, ALPHABET_DATA } from '../data/letters';
import { playLetterSound, playWordSound, playBackgroundMusic, playSparkleSound, playAlphabetSong, playScreenIntro, stopAlphabetSong, stopSound, unloadAllSounds } from '../audio/audio';
import { loadSettings, AppSettings, saveSettings, DEFAULT_SETTINGS } from '../storage/settings';
import { DraggableLetter } from '../components/DraggableLetter';
import { PrimaryButton } from '../components/PrimaryButton';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withRepeat,
  withTiming,
  withSequence,
  runOnJS,
} from 'react-native-reanimated';

// Type for the ref that supports measurement
type MeasurableView = View;

const HINT_DELAY = 4000; // 4 seconds before showing hint
const DECO_ITEMS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', '⭐', '🎈', '✨', '🍎', '🐱'];

import { NavigationProp, BaseScreenProps } from '../navigation/types';
import { celebrateWin, loadProgress, recordLetter } from '../storage/progress';
import { touchChunks } from '../data/funModes';
import { WinCelebration } from '../components/WinCelebration';
import { TodayLetterBadge } from '../components/TodayLetterBadge';
import { LETTER_IMAGES } from '../data/letterImages';
import { cheerOnCorrect, playCheer } from '../audio/praise';
import { GameBackButton, ScoreBadge } from '../components/GameChrome';
import { HelpButton, useGuide } from '../components/GameGuide';

// Initial layout values for StyleSheet (static)
const width = SCREEN_WIDTH;
const height = SCREEN_HEIGHT;
const TARGET_SIZE = isPad ? 86 : 54;
const LETTER_SIZE = isPad ? 78 : 48;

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
  }, []);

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

  // Emoji decorations are drawn with the app's own art; letters stay as text.
  const art = DECO_ICONS[text] ?? (text === '🍎' ? LETTER_IMAGES.A : text === '🐱' ? LETTER_IMAGES.C : undefined);
  if (art) {
    return <Animated.Image source={art} style={[styles.decoImage, animatedStyle]} resizeMode="contain" accessible={false} />;
  }
  return (
    <Animated.Text style={[styles.decoText, animatedStyle]}>
      {text}
    </Animated.Text>
  );
};

interface PlayScreenProps extends BaseScreenProps<'Play'> {}

interface LetterItem {
  id: string;
  letter: string;
  x: number;
  y: number;
}

export const PlayScreen: React.FC<PlayScreenProps> = ({ navigation, route }) => {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  
  const width = Math.max(windowWidth, windowHeight);
  const height = Math.min(windowWidth, windowHeight);
  
  // Safe width accounts for landscape notches/home indicators
  const safeWidth = width - (insets.left + insets.right);
  const horizontalGaps = 12 * (isPad ? 12 : 4); // Increased from 8/2 to 12/4
  const totalPadding = isPad ? 120 : 40; // Conservative padding to prevent wrapping
  const TARGET_SIZE = Math.min(isPad ? 86 : 54, Math.floor((safeWidth - totalPadding - horizontalGaps) / 13));
  // A placed slot shows the picture and the letter; the word only where there is room for it.
  const SLOT_HEIGHT = TARGET_SIZE + (isPad ? 15 : 10);
  const showPlacedWord = SLOT_HEIGHT >= 80;
  const placedPictureSize = Math.round(SLOT_HEIGHT * (showPlacedWord ? 0.42 : 0.48));
  const placedLetterSize = Math.round(SLOT_HEIGHT * (showPlacedWord ? 0.28 : 0.33));
  const LETTER_SIZE = isPad ? Math.floor(TARGET_SIZE * 0.8) : Math.max(20, Math.min(48, TARGET_SIZE - 6));

  const [placedLetters, setPlacedLetters] = useState<string[]>([]);
  const [unplacedLetters, setUnplacedLetters] = useState<LetterItem[]>([]);
  const [nextExpected, setNextExpected] = useState('A');
  // Short rounds: the board fills a few letters at a time (see touchChunks).
  const [chunks, setChunks] = useState<string[][] | null>(null);
  const [chunkIndex, setChunkIndex] = useState(0);
  const [chunkBanner, setChunkBanner] = useState<string | null>(null);
  const [lastPlaced, setLastPlaced] = useState<string | null>(null);
  const chunksRef = useRef<string[][] | null>(null);
  const chunkIndexRef = useRef(0);
  const finishedChunk = useRef(-1);
  const chunkTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    loadProgress().then(p => {
      const c = touchChunks(p.wins.touch ?? 0);
      chunksRef.current = c;
      setChunks(c);
    });
    return () => chunkTimers.current.forEach(clearTimeout);
  }, []);
  const [draggingLetter, setDraggingLetter] = useState<string | null>(null);
  // Touch & Move's finger shows on the first letter, and again after a quiet spell or from "?".
  const guide = useGuide(`${placedLetters.length}-${draggingLetter ?? ''}`);
  const [songFinished, setSongFinished] = useState(false);
  const [playAgainVisible, setPlayAgainVisible] = useState(false);
  const [isWinSongActive, setIsWinSongActive] = useState(false);
  const [winPhrase, setWinPhrase] = useState("Listen to the Alphabet Song!");
  const [highlightedWinLetter, setHighlightedWinLetter] = useState<string | null>(null);
  const [highlightAllWinLetters, setHighlightAllWinLetters] = useState(false);
  const [isWinning, setIsWinning] = useState(false);
  const [gridBottom, setGridBottom] = useState(height * 0.6); // Default fallback
  const [isLayoutReady, setIsLayoutReady] = useState(false);
  const [settings, setSettings] = useState<AppSettings>({
    ...DEFAULT_SETTINGS,
    letterSize: LETTER_SIZE,
  });
  
  const isFocused = useIsFocused();
  const targetLayouts = useRef<{ [key: string]: { x: number; y: number; width: number; height: number } }>({});
  const slotRefs = useRef<{ [key: string]: any }>({});
  const gridLayoutMeasured = useRef(false);
  const gridRef = useRef<any>(null);
  const letterItemIdRef = useRef(0);

  const winTimeouts = useRef<ReturnType<typeof setTimeout>[]>([]);
  const winTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const confettiOpacity = useSharedValue(0);
  const winScale = useSharedValue(0);
  const winJump = useSharedValue(0);
  const buttonOpacity = useSharedValue(1);
  const hintOpacity = useSharedValue(0);
  const fingerProgress = useSharedValue(0);
  const fingerOpacity = useSharedValue(0);
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playAgainPulseStarted = useRef(false);
  const startPlayAgainPulse = useCallback(() => {
    if (playAgainPulseStarted.current) return;
    playAgainPulseStarted.current = true;
    buttonOpacity.value = withRepeat(
      withTiming(0.4, { duration: 600 }),
      -1,
      true
    );
  }, []);

  // Function to update target layouts safely using individual measurements
  const updateTargetLayouts = useCallback(() => {
    if (!gridRef.current) return;

    // Re-measure grid after a tiny delay to ensure layout is final
    setTimeout(() => {
      if (gridRef.current) {
        gridRef.current.measureInWindow((gridX: number, gridY: number, gridW: number, gridH: number) => {
          if (gridY !== undefined && gridH > 0) {
            setGridBottom(gridY + gridH);
            
            // Measure all slots
            ALPHABET.forEach((letter) => {
              const ref = slotRefs.current[letter];
              if (ref) {
                ref.measureInWindow((x: number, y: number, w: number, h: number) => {
                  if (x !== undefined && y !== undefined && w > 0 && h > 0) {
                    targetLayouts.current[letter] = { x, y, width: w, height: h };
                  }
                });
              }
            });

            gridLayoutMeasured.current = true;
            setIsLayoutReady(true);
          }
        });
      }
    }, 300); // Slightly longer delay for stability
  }, []);

  useEffect(() => {
    if (isFocused) {
      // Re-calculate layouts after orientation change
      // Multiple attempts to ensure we catch the final layout after animations settle
      [100, 500, 1500].forEach(delay => {
        setTimeout(updateTargetLayouts, delay);
      });
    }
  }, [isFocused, updateTargetLayouts]);

  useEffect(() => {
    if (isFocused) {
      loadSettings().then(s => {
        setSettings(s);
        console.log(`[PlayScreen] Focus: bgMusicEnabled=${s.bgMusicEnabled}`);
        playBackgroundMusic(s.bgMusicEnabled, 'play');
        playScreenIntro('play', s.soundEnabled);
      });
    } else {
      console.log('[PlayScreen] Blur: pausing music');
      playBackgroundMusic(false, 'play');
      stopSound();
      stopAlphabetSong();
      setPlayAgainVisible(false);
      setIsWinSongActive(false);
      if (hintTimer.current) clearTimeout(hintTimer.current);
    }
  }, [isFocused]);

  useEffect(() => {
    return () => {
      if (hintTimer.current) clearTimeout(hintTimer.current);
      if (winTimer.current) clearTimeout(winTimer.current);
      console.log('[PlayScreen] Unmount: pausing music');
      playBackgroundMusic(false, 'play'); 
      stopSound();
      stopAlphabetSong();
      winTimeouts.current.forEach(clearTimeout);
    };
  }, []);

  useEffect(() => {
    if (isLayoutReady && chunks && unplacedLetters.length === 0 && placedLetters.length === 0) {
      initializeLetters(chunks[0]);
    }
  }, [isLayoutReady, chunks]);

  // Fallback for measurement failure (ensure game starts after 3 seconds anyway)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!isLayoutReady && unplacedLetters.length === 0 && placedLetters.length === 0) {
        console.warn("[PlayScreen] Layout measurement timeout, initializing anyway");
        setIsLayoutReady(true);
      }
    }, 3000);
    return () => clearTimeout(timer);
  }, [isLayoutReady]);

  useEffect(() => {
    resetHintTimer();
  }, [placedLetters, draggingLetter]);

  const resetHintTimer = () => {
    if (hintTimer.current) clearTimeout(hintTimer.current);
    hintOpacity.value = 0;
    
    // 2 seconds when holding/dragging, 4 seconds when idle
    const delay = draggingLetter ? 2000 : HINT_DELAY;
    
    // Only start timer if we aren't already finished
    if (placedLetters.length < ALPHABET.length) {
      hintTimer.current = setTimeout(() => {
        hintOpacity.value = withRepeat(
          withSequence(withTiming(0.8, { duration: 1000 }), withTiming(0, { duration: 1000 })),
          -1,
          true
        );
      }, delay);
    }
  };

  const toggleMusic = () => {
    const newValue = !settings.bgMusicEnabled;
    const newSettings = { ...settings, bgMusicEnabled: newValue };
    setSettings(newSettings);
    saveSettings(newSettings);
    playBackgroundMusic(newValue, 'play');
  };

  const getRandomSafePosition = (existing: LetterItem[], threshold: number, preferBottom: boolean = false) => {
    let attempts = 0;
    const padding = isPad ? 100 : 60; 
    const minX = padding;
    const maxX = width - padding - LETTER_SIZE;
    
    // Adaptive range: Use the measured gridBottom to avoid overlaps
    // For iPad, ensure at least 80px space below the grid
    const minY = Math.max(gridBottom + (isPad ? 80 : 20), height * (isPad ? 0.55 : 0.60)); 
    const bottomMargin = isPad ? 40 : 10; 
    const maxY = Math.max(minY + 40, height - bottomMargin - LETTER_SIZE);

    while (attempts < 800) { // More attempts for tight spaces
      const x = Math.random() * (maxX - minX) + minX;
      const y = Math.random() * (maxY - minY) + minY;
      
      const hasCollision = existing.some(item => {
        // Check if rectangles overlap with a small buffer
        return (
          x < item.x + threshold &&
          x + threshold > item.x &&
          y < item.y + threshold &&
          y + threshold > item.y
        );
      });

      if (!hasCollision) return { x, y };
      attempts++;
    }
    // Fallback if no safe position found after many attempts
    return { 
      x: Math.random() * (maxX - minX) + minX, 
      y: minY + (Math.random() * (maxY - minY)) 
    };
  };

  const initializeLetters = async (lettersToSpawn: string[] = ALPHABET, excludePlaced: boolean = true) => {
    setIsWinning(false);
    setSongFinished(false);
    setPlayAgainVisible(false);
    setIsWinSongActive(false);
    setWinPhrase("Listen to the Alphabet Song!");
    setHighlightedWinLetter(null);
    setHighlightAllWinLetters(false);
    winScale.value = 0;
    winJump.value = 0;
    buttonOpacity.value = 1;
    playAgainPulseStarted.current = false;
    
    // Clear all win timeouts
    if (winTimer.current) clearTimeout(winTimer.current);
    winTimeouts.current.forEach(clearTimeout);
    winTimeouts.current = [];
    
    const finalLetters = excludePlaced 
      ? lettersToSpawn.filter(l => !placedLetters.includes(l))
      : lettersToSpawn;

    // Use a shuffled grid approach for "perfect" scattering without overlap
    const cols = 13; // 13 columns for both iPhone and iPad to keep it uniform
    const rows = 2;
    const totalSlots = cols * rows; // 26 slots
    
    const slots: number[] = [];
    for (let i = 0; i < totalSlots; i++) slots.push(i);
    
    // Shuffle slots
    for (let i = slots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }

    const padding = isPad ? 100 : 20;
    const bottomMargin = isPad ? 40 : 10;
    const minY = Math.max(gridBottom + (isPad ? 80 : 10), height * (isPad ? 0.55 : 0.55)); // Relaxed minY
    const maxY = Math.max(minY + 40, height - bottomMargin - LETTER_SIZE);
    
    const cellWidth = (width - padding * 2) / cols;
    const cellHeight = (maxY - minY) / rows;

    const finalPositions: { x: number; y: number }[] = [];
    
    finalLetters.forEach((_, index) => {
      if (index < slots.length) {
        const slotIdx = slots[index];
        const col = slotIdx % cols;
        const row = Math.floor(slotIdx / cols);
        
        // Base position
        let x = padding + col * cellWidth + (cellWidth - LETTER_SIZE) / 2;
        let y = minY + row * cellHeight + (cellHeight - LETTER_SIZE) / 2;
        
        // Add jitter (up to 30% of cell size) for "scattered" look
        const jitterX = (Math.random() - 0.5) * cellWidth * 0.3;
        const jitterY = (Math.random() - 0.5) * cellHeight * 0.3;
        
        x = Math.max(padding, Math.min(width - padding - LETTER_SIZE, x + jitterX));
        y = Math.max(minY, Math.min(maxY, y + jitterY));
        
        finalPositions.push({ x, y });
      } else {
        // Fallback for any extras (rare)
        const pos = getRandomSafePosition(
          finalPositions.map((p, i) => ({ id: i.toString(), letter: '', ...p })), 
          isPad ? 100 : 65,
          true
        );
        finalPositions.push(pos);
      }
    });

    const initialItems: LetterItem[] = finalLetters.map((letter, index) => ({
      id: `play-letter-${letter}-${letterItemIdRef.current++}-${index}`,
      letter,
      x: finalPositions[index].x,
      y: finalPositions[index].y, 
    }));

    setUnplacedLetters(initialItems);
  };

  const getSafeFallPosition = (existing: LetterItem[], startX: number, startY: number, threshold: number) => {
    const minY = Math.max(gridBottom + (isPad ? 80 : 10), height * (isPad ? 0.55 : 0.55));
    const bottomMargin = isPad ? 40 : 10; 
    const maxY = Math.max(minY + 40, height - bottomMargin - LETTER_SIZE);
    const step = 20;
    const padding = isPad ? 100 : 20; 
    
    // Try to stay near where the user dropped it, but look for a safe spot
    for (let radius = 0; radius < height * 0.5; radius += step) {
      for (const angle of [0, 45, 90, 135, 180, 225, 270, 315]) {
        const rad = (angle * Math.PI) / 180;
        const x = Math.max(padding, Math.min(width - padding - LETTER_SIZE, startX + radius * Math.cos(rad)));
        const y = Math.max(minY, Math.min(maxY, startY + radius * Math.sin(rad)));

        const hasCollision = existing.some(item => {
          return (
            x < item.x + threshold &&
            x + threshold > item.x &&
            y < item.y + threshold &&
            y + threshold > item.y
          );
        });

        if (!hasCollision) return { x, y };
      }
    }
    return { x: startX, y: Math.max(minY, Math.min(maxY, startY)) };
  };

  const handleDrop = useCallback((letterItem: LetterItem, absX: number, absY: number) => {
    const { letter } = letterItem;
    
    // If the letter was already "auto-filled" during drag, it won't be in unplacedLetters
    const isStillUnplaced = unplacedLetters.some(item => item.id === letterItem.id);
    if (!isStillUnplaced) return;

    const target = targetLayouts.current[letter];
    const COLLISION_THRESHOLD = 80;
    const DROP_MARGIN = isPad ? 45 : 35; // More forgiving on iPad
    
    if (target) {
      const isInside = 
        absX >= target.x - DROP_MARGIN && 
        absX <= target.x + target.width + DROP_MARGIN &&
        absY >= target.y - DROP_MARGIN && 
        absY <= target.y + target.height + DROP_MARGIN;

      if (isInside) {
        completeLetter(letterItem);
        return;
      }
    }

    // Wrong position fallback
    const otherLetters = unplacedLetters.filter(i => i.id !== letterItem.id);
    const safePos = getSafeFallPosition(otherLetters, absX, absY, COLLISION_THRESHOLD);

    if (!isWinSongActive) {
      // Name the letter the child is holding, so a miss still teaches something.
      playLetterSound('wrong', settings.soundEnabled);
      clearVoiceTimers();
      voiceTimers.current.push(setTimeout(() => playLetterSound(letterItem.letter, settings.soundEnabled), 450));
    }

    setUnplacedLetters(prev => prev.map(item => 
      item.id === letterItem.id 
        ? { ...item, x: safePos.x, y: safePos.y }
        : item
    ));
  }, [placedLetters, unplacedLetters, settings.soundEnabled, width, height, settings.gamesPlayed, settings.difficulty, isWinSongActive]);

  const handleDragUpdate = useCallback((letterItem: LetterItem, absX: number, absY: number) => {
    // Difficulty: Mid/Hard will not auto-fill on match, must be dropped manually
    if (settings.difficulty !== 'easy') return;
    
    const { letter } = letterItem;
    const target = targetLayouts.current[letter];
    const HOVER_MARGIN = isPad ? 35 : 25; // More forgiving auto-fill on iPad

    if (target) {
      const isInside = 
        absX >= target.x - HOVER_MARGIN && 
        absX <= target.x + target.width + HOVER_MARGIN &&
        absY >= target.y - HOVER_MARGIN && 
        absY <= target.y + target.height + HOVER_MARGIN;

      if (isInside) {
        // Only trigger if not already placed
        if (!placedLetters.includes(letter)) {
          completeLetter(letterItem);
        }
      }
    }
  }, [unplacedLetters, placedLetters, settings.soundEnabled, settings.difficulty]);

  const voiceTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clearVoiceTimers = () => {
    voiceTimers.current.forEach(clearTimeout);
    voiceTimers.current = [];
  };

  const completeLetter = (letterItem: LetterItem) => {
    const { letter } = letterItem;
    recordLetter(letter);
    setLastPlaced(letter);
    
    setUnplacedLetters(prev => prev.filter(item => item.id !== letterItem.id));
    
    // Ding, then the letter, then the word. A new placement cancels the previous letter's voice,
    // so two quick placements never end with the old word over the new letter.
    clearVoiceTimers();
    playLetterSound('correct', settings.soundEnabled);
    voiceTimers.current.push(setTimeout(() => playLetterSound(letter, settings.soundEnabled), 450));
    voiceTimers.current.push(setTimeout(() => playWordSound(letter, settings.soundEnabled), 1500));
    cheerOnCorrect(settings.soundEnabled, 2600);
    
    const nextIdx = ALPHABET.indexOf(letter) + 1;
    if (nextIdx < ALPHABET.length) {
      setNextExpected(ALPHABET[nextIdx]);
    } else {
      setNextExpected('');
    }

    // Win condition: Check if all letters are now placed
    setPlacedLetters(prev => {
      const isNew = !prev.includes(letter);
      const newPlaced = isNew ? [...prev, letter] : prev;
      
      if (newPlaced.length === ALPHABET.length) {
        showWinEffect();
      } else {
        const chunk = chunksRef.current?.[chunkIndexRef.current];
        if (chunk && chunk.every(l => newPlaced.includes(l))) finishChunk();
      }
      
      return newPlaced;
    });
  };

  // A short round is done: a little party, then the next letters arrive.
  const finishChunk = () => {
    const index = chunkIndexRef.current;
    if (finishedChunk.current === index) return;
    finishedChunk.current = index;
    const all = chunksRef.current ?? [];
    const later = (ms: number, fn: () => void) => chunkTimers.current.push(setTimeout(fn, ms));
    later(1900, () => {
      setChunkBanner(['Super!', 'Great job!', 'Keep going!'][index % 3]);
      playSparkleSound(settings.soundEnabled);
      playCheer(settings.soundEnabled, 150);
    });
    later(4000, () => {
      setChunkBanner(null);
      const next = index + 1;
      if (next < all.length) {
        chunkIndexRef.current = next;
        setChunkIndex(next);
        initializeLetters(all[next], false);
      }
    });
  };

  const onTargetLayout = (letter: string, event: any) => {
    const { x, y, width, height } = event.nativeEvent.layout;
    // We need absolute coordinates, but layout gives relative to parent
    // For simplicity in this demo, we'll use a more robust way if needed, 
    // but often MeasureInWindow is better for drag/drop
  };

  const showConfetti = () => {
    confettiOpacity.value = withSpring(1);
    setTimeout(() => {
      confettiOpacity.value = withSpring(0);
    }, 3000);
  };

  const showWinEffect = () => {
    // Stop background music during win song
    playBackgroundMusic(false);
    
    // Reset all win states
    setIsWinning(true);
    celebrateWin('touch');
    setSongFinished(false);
    setPlayAgainVisible(false);
    setIsWinSongActive(false);
    playAgainPulseStarted.current = false;
    setHighlightedWinLetter(null);
    setHighlightAllWinLetters(false);
    
    // Clear any lingering win timeouts
    winTimeouts.current.forEach(clearTimeout);
    winTimeouts.current = [];
    
    showConfetti();
    winScale.value = withSpring(1, { damping: 10, stiffness: 100 });
    
    // Perfectly synchronized timings based on (0:00, 0:05, 0:09, 0:14, 0:18, 0:23)
    const letterTimings: { [key: string]: number } = {
      // 0:00 - 0:05 (A, B, C, D, E, F, G)
      'A': 500, 'B': 1200, 'C': 1900, 'D': 2600, 'E': 3300, 'F': 4000, 'G': 4700,
      // 0:05 - 0:09 (H, I, J, K, L, M, N, O, P)
      'H': 5200, 'I': 5700, 'J': 6200, 'K': 6700, 'L': 7200, 'M': 7600, 'N': 8000, 'O': 8400, 'P': 8800,
      // 0:09 - 0:14 (Q, R, S, T, U, V)
      'Q': 9400, 'R': 10200, 'S': 11000, 'T': 11800, 'U': 12600, 'V': 13400,
      // 0:14 - 0:18 (W, X, Y, Z)
      'W': 14400, 'X': 15400, 'Y': 16400, 'Z': 17400
    };

    // Start dancing animation
    winJump.value = withRepeat(
      withSequence(
        withTiming(-20, { duration: 300 }),
        withTiming(0, { duration: 300 })
      ),
      -1,
      true
    );

    const winPhrases = [
      { time: 0, text: "A, B, C, D, E, F, G" },
      { time: 5000, text: "H, I, J, K, L, M, N, O, P" },
      { time: 9200, text: "Q, R, S, T, U, V" },
      { time: 14200, text: "W, X, Y, and Z" },
      { time: 18000, text: "Now I know my ABC's" },
      { time: 23000, text: "Next time won't you sing with me!" },
    ];

    playSparkleSound(settings.soundEnabled);
    
    // Initial win card text
    setWinPhrase("Let's sing together!");

    // Wait 2s for "Z" sound to finish, then start the song and highlights simultaneously
    winTimer.current = setTimeout(() => {
      setIsWinSongActive(true);
      // Start the song
      playAlphabetSong(settings.soundEnabled, () => {
        setSongFinished(true);
        setIsWinSongActive(false);
        setPlayAgainVisible(true);
        startPlayAgainPulse();
        setWinPhrase("You matched the whole alphabet!");
        setHighlightedWinLetter(null);
        setHighlightAllWinLetters(true); // Keep all highlighted at the end
        
        // Restart background music after win song
        playBackgroundMusic(settings.bgMusicEnabled, 'play', true);
      });

      // Synchronize letter highlights with song (started at the same time)
      ALPHABET.forEach(letter => {
        const t = setTimeout(() => {
          setHighlightedWinLetter(letter);
        }, letterTimings[letter]);
        winTimeouts.current.push(t);
      });

      // Synchronize transcript phrases with song
      winPhrases.forEach(p => {
        const t = setTimeout(() => {
          setWinPhrase(p.text);
          // When we reach "Now I know my ABC's" at 18s, highlight all letters
          if (p.time === 18000) {
            setHighlightedWinLetter(null);
            setHighlightAllWinLetters(true);
            setPlayAgainVisible(true);
            startPlayAgainPulse();
          }
        }, p.time);
        winTimeouts.current.push(t);
      });
    }, 2000); 
  };

  const winAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: winScale.value }, { translateY: winJump.value }],
    opacity: winScale.value,
  }));

  const buttonAnimatedStyle = useAnimatedStyle(() => ({
    opacity: buttonOpacity.value,
    transform: [{ scale: withSpring(buttonOpacity.value === 1 ? 1 : 1.05) }]
  }));

  const confettiStyle = useAnimatedStyle(() => ({
    opacity: confettiOpacity.value,
  }));

  const hintStyle = useAnimatedStyle(() => ({
    opacity: hintOpacity.value,
    transform: [{ scale: withSpring(hintOpacity.value > 0 ? 1.1 : 1) }]
  }));

  const fingerGuideItem = useMemo(() => {
    if (placedLetters.length !== 0 && !guide.show) return null;
    if (!unplacedLetters.length || draggingLetter || isWinning || isWinSongActive || !isLayoutReady) return null;
    const item = unplacedLetters.find(i => i.letter === nextExpected) ?? unplacedLetters[0];
    const target = targetLayouts.current[item.letter];
    if (!target) return null;
    return { item, target };
  }, [placedLetters.length, guide.show, unplacedLetters, draggingLetter, isWinning, isWinSongActive, isLayoutReady, nextExpected]);

  const fingerStartX = fingerGuideItem ? fingerGuideItem.item.x + LETTER_SIZE / 2 : 0;
  const fingerStartY = fingerGuideItem ? fingerGuideItem.item.y + LETTER_SIZE / 2 : 0;
  const fingerDx = fingerGuideItem ? (fingerGuideItem.target.x + fingerGuideItem.target.width / 2) - fingerStartX : 0;
  const fingerDy = fingerGuideItem ? (fingerGuideItem.target.y + fingerGuideItem.target.height / 2) - fingerStartY : 0;

  const animatedFingerStyle = useAnimatedStyle(() => ({
    opacity: fingerOpacity.value,
    transform: [
      { translateX: fingerDx * fingerProgress.value },
      { translateY: fingerDy * fingerProgress.value },
      { scale: 1 - fingerProgress.value * 0.15 },
    ],
  }));

  useEffect(() => {
    if (fingerGuideItem) {
      fingerOpacity.value = withTiming(1, { duration: 300 });
      fingerProgress.value = 0;
      fingerProgress.value = withRepeat(
        withSequence(
          withTiming(0, { duration: 0 }),
          withTiming(1, { duration: 1200 }),
          withTiming(1, { duration: 300 }),
          withTiming(0, { duration: 0 }),
          withTiming(0, { duration: 500 })
        ),
        -1,
        false
      );
    } else {
      fingerOpacity.value = withTiming(0, { duration: 200 });
      fingerProgress.value = withTiming(0, { duration: 200 });
    }
  }, [fingerGuideItem, fingerOpacity, fingerProgress]);

  const handlePlayAgain = () => {
    if (isWinning && !songFinished) return; // Prevent restart while song is playing
    
    stopAlphabetSong();

    // Reset Win State
    setIsWinning(false);
    setSongFinished(false);
    setPlayAgainVisible(false);
    setIsWinSongActive(false);
    playAgainPulseStarted.current = false;
    setWinPhrase("Listen to the Alphabet Song!");
    setHighlightedWinLetter(null);
    setHighlightAllWinLetters(false);
    winJump.value = 0;
    winScale.value = 0;
    buttonOpacity.value = 1;
    if (winTimer.current) clearTimeout(winTimer.current);
    winTimeouts.current.forEach(clearTimeout);
    winTimeouts.current = [];

    setPlacedLetters([]);
    setNextExpected('A');
    unloadAllSounds(true);
    // Multiple measurements for robustness
    setTimeout(updateTargetLayouts, 100);
    setTimeout(updateTargetLayouts, 500);
    playBackgroundMusic(settings.bgMusicEnabled, 'play', true);
    chunkTimers.current.forEach(clearTimeout);
    chunkTimers.current = [];
    setChunkBanner(null);
    finishedChunk.current = -1;
    loadProgress().then(p => {
      const c = touchChunks(p.wins.touch ?? 0);
      chunksRef.current = c;
      chunkIndexRef.current = 0;
      setChunks(c);
      setChunkIndex(0);
      initializeLetters(c[0], false);
    });
  };

  const decorations = useRef(
    DECO_ITEMS.map((char, i) => (
      <FloatingDecoration 
        key={i} 
        text={char} 
        initialX={Math.random() * (width - 40)} 
        initialY={Math.random() * (height - 40)} 
        delay={Math.random() * 2000} 
      />
    ))
  ).current;

  return (
    <View style={styles.container}>
      <ImageBackground
        source={require('../../assets/images/background.png')}
        style={styles.backgroundImage}
        resizeMode="cover"
        imageStyle={{ width: '100%', height: '100%' }}
      >
        <View style={styles.overlay} />
        {decorations}
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.header}>
            {(!isWinning || songFinished) && (
              <View style={styles.headerSide}>
                <GameBackButton onPress={() => navigation.goBack()} />
                <HelpButton onPress={() => { playScreenIntro('play', settings.soundEnabled); guide.replay(); }} />
              </View>
            )}
            <View style={styles.headerCenter}>
              <Text style={styles.headerTitle}>ABC Learning</Text>
              <View style={styles.starsContainer}>
                {[1, 2, 3, 4, 5].map(star => (
                  <Image
                    key={star}
                    source={placedLetters.length >= star * 5 ? ICONS.goalStarOn : ICONS.goalStarOff}
                    style={styles.star}
                    resizeMode="contain"
                    accessible={false}
                  />
                ))}
              </View>
            </View>
            <View style={styles.headerRight}>
              {(!isWinning || songFinished) && (
                <TouchableOpacity
                  onPress={toggleMusic}
                  style={styles.musicToggle}
                  accessibilityRole="button"
                  accessibilityLabel={settings.bgMusicEnabled ? 'Music on. Turn music off' : 'Music off. Turn music on'}
                >
                  <Image source={settings.bgMusicEnabled ? ICONS.musicOn : ICONS.musicOff} style={styles.musicIcon} resizeMode="contain" accessible={false} />
                </TouchableOpacity>
              )}
            </View>
          </View>

          <View style={styles.gameContainer}>
            <View 
              ref={gridRef as any}
              onLayout={updateTargetLayouts}
              style={[
                styles.alphabetGrid,
                highlightAllWinLetters && { gap: isPad ? 12 : 4 }
              ]}
              collapsable={false}
            >
            {ALPHABET_DATA.map((item) => {
              const letter = item.char;
              const isVowel = item.isVowel;
              const letterColor = isVowel ? '#FF6B6B' : '#4D96FF';
              
              const isHint = draggingLetter 
                ? letter === draggingLetter 
                : letter === nextExpected;

              const isWinHighlight = highlightedWinLetter === letter || highlightAllWinLetters;
              
              const letterAnimatedStyle = useAnimatedStyle(() => ({
                transform: [
                  { translateY: isWinHighlight ? winJump.value : 0 },
                  { scale: isWinHighlight ? (highlightAllWinLetters ? 1.2 : 1.5) : 1 }
                ],
              }));

              return (
                <Animated.View 
                  key={letter} 
                  ref={(el: any) => slotRefs.current[letter] = el}
                  collapsable={false}
                  style={[
                    styles.targetSlot,
                    // Size from this screen, so 13 slots fit per row on every device.
                    { width: TARGET_SIZE, height: TARGET_SIZE + (isPad ? 15 : 10) },
                    placedLetters.includes(letter) && { borderColor: letterColor, borderStyle: 'solid' },
                    placedLetters.includes(letter) && { backgroundColor: letterColor + '15' },
                    // Letters for a later short round wait quietly.
                    !placedLetters.includes(letter) && chunks && !chunks[chunkIndex]?.includes(letter) && !isWinning && { opacity: 0.35 },
                    isWinHighlight && { 
                      backgroundColor: colors.accent + '60', 
                      borderColor: colors.accent, 
                      zIndex: 2000, 
                    },
                    letterAnimatedStyle
                  ]}
                >
                  {isHint && (
                    <Animated.View style={[
                      styles.hintOverlay, 
                      hintStyle, 
                      { borderColor: letterColor, backgroundColor: letterColor + '20' }
                    ]} />
                  )}
                  
                  {placedLetters.includes(letter) ? (
                    <TouchableOpacity 
                      style={styles.placedContent}
                      onPress={() => {
                        if (isWinSongActive) return;
                        playSparkleSound(settings.soundEnabled);
                        playLetterSound('correct', settings.soundEnabled);
                        setTimeout(() => {
                          playLetterSound(letter, settings.soundEnabled);
                          setTimeout(() => {
                            playWordSound(letter, settings.soundEnabled);
                          }, 1200);
                        }, 500);
                      }}
                      activeOpacity={0.7}
                    >
                      {LETTER_IMAGES[letter] ? (
                        <Image
                          source={LETTER_IMAGES[letter]}
                          style={{ width: placedPictureSize, height: placedPictureSize }}
                          resizeMode="contain"
                          accessible={false}
                        />
                      ) : (
                        <Text style={{ fontSize: Math.round(placedPictureSize * 0.8), lineHeight: placedPictureSize }}>{item.emoji}</Text>
                      )}
                      <Text
                        style={[
                          styles.targetText,
                          styles.targetTextVisible,
                          { color: letterColor, fontSize: placedLetterSize, lineHeight: Math.round(placedLetterSize * 1.15) },
                        ]}
                      >
                        {letter}
                      </Text>
                      {showPlacedWord ? (
                        <Text style={styles.wordText} numberOfLines={1} adjustsFontSizeToFit>{item.word}</Text>
                      ) : null}
                    </TouchableOpacity>
                  ) : (
                    <Text style={[
                      styles.targetText, 
                      settings.difficulty === 'hard' && { opacity: 0 }
                    ]}>
                      {true ? letter : letter.toLowerCase()}
                    </Text>
                  )}
                </Animated.View>
              );
            })}
          </View>

          {unplacedLetters.length === 0 && (
            <Animated.View style={[styles.winContainer, winAnimatedStyle]}>
              <PrimaryButton
                label="Lobby"
                onPress={() => navigation.popTo('WorldMap')}
                variant="secondary"
                size="small"
                style={styles.lobbyButton}
              />
              <LinearGradient
                colors={['#FFF9C4', '#FFF']}
                style={styles.winCard}
              >
                {playAgainVisible && (
                  <Animated.View style={[styles.winButtonContainer, buttonAnimatedStyle]}>
                    <PrimaryButton 
                      label="AMAZING JOB!" 
                      onPress={() => {
                        winScale.value = withTiming(0);
                        handlePlayAgain();
                      }}
                      variant="secondary"
                      size="large"
                      style={styles.winButton}
                    />
                  </Animated.View>
                )}
                <Text style={styles.playAgainLabel}>PLAY AGAIN</Text>
                <Image source={ICONS.winTrophy} style={styles.trophy} resizeMode="contain" accessible={false} />
                <View style={styles.iconRow}>
                  <Image source={ICONS.goalStarOn} style={styles.winStar} resizeMode="contain" accessible={false} />
                  <Text style={styles.winText}>AMAZING JOB!</Text>
                  <Image source={ICONS.goalStarOn} style={styles.winStar} resizeMode="contain" accessible={false} />
                </View>
                <View style={styles.iconRow}>
                  <Image source={ICONS.note1} style={styles.winNote} resizeMode="contain" accessible={false} />
                  <Text style={[styles.winSubText, styles.shrink]}>
                    {winPhrase}
                  </Text>
                  <Image source={ICONS.note2} style={styles.winNote} resizeMode="contain" accessible={false} />
                </View>
              </LinearGradient>
            </Animated.View>
          )}
        </View>
      </SafeAreaView>

      {unplacedLetters.map((item) => {
        const data = ALPHABET_DATA.find(d => d.char === item.letter);
        return (
          <DraggableLetter
            key={item.id}
            letter={item.letter}
            isVowel={data?.isVowel || false}
            isUppercase={true}
            useAbsolutePosition
            disabled={isWinSongActive}
            x={item.x}
            y={item.y}
            onTap={() => {
              // Only auto-fill if the letter is already near its target
              // This prevents accidental jumps from long distances when clicking
              const target = targetLayouts.current[item.letter];
              if (target) {
                const DISTANCE_THRESHOLD = isPad ? 120 : 80;
                // Calculate distance between letter's current resting position and its target
                const dx = item.x - target.x;
                const dy = item.y - target.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                if (distance < DISTANCE_THRESHOLD) {
                  completeLetter(item);
                }
              }
            }}
            onDoubleTap={() => {}}
            onPress={(l) => {
              if (isWinSongActive) return;
              playSparkleSound(settings.soundEnabled);
              playLetterSound(l, settings.soundEnabled);
            }}
            onDragStart={(l) => setDraggingLetter(l)}
            onDragEnd={() => setDraggingLetter(null)}
            onDragUpdate={(absX, absY) => handleDragUpdate(item, absX, absY)}
            onDrop={(absX, absY) => handleDrop(item, absX, absY)}
            size={LETTER_SIZE}
          />
        );
      })}

      <Animated.View style={[styles.confetti, confettiStyle]} pointerEvents="none">
        <View style={styles.iconRow}>
          <Image source={ICONS.party} style={styles.confettiIcon} resizeMode="contain" accessible={false} />
          <Text style={styles.confettiText}>SUPER!</Text>
          <Image source={ICONS.party} style={[styles.confettiIcon, styles.flipX]} resizeMode="contain" accessible={false} />
        </View>
      </Animated.View>

      {fingerGuideItem && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.fingerGuide,
            {
              left: fingerStartX - (isPad ? 32 : 24),
              top: fingerStartY - (isPad ? 32 : 24),
            },
            animatedFingerStyle,
          ]}
        >
          <Image source={ICONS.guideHand} style={styles.fingerEmoji} resizeMode="contain" accessible={false} />
        </Animated.View>
      )}
      <WinCelebration title={chunkBanner} subtitle="More letters are coming!" color="#FF6B6B" />
      <TodayLetterBadge letter={isWinning ? null : lastPlaced} top={isPad ? 230 : 150} />
    </ImageBackground>
  </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFB6C1', // Fallback color
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 182, 193, 0.4)',
  },
  decoText: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFF',
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: isPad ? spacing.lg : spacing.md,
    paddingVertical: isPad ? spacing.md : spacing.xs, // Much tighter on phone landscape
  },
  headerTitle: {
    ...typography.h3,
    fontSize: isPad ? 28 : 20,
    color: colors.text,
  },
  headerCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  starsContainer: {
    flexDirection: 'row',
    gap: isPad ? 2 : 1,
  },
  star: { width: isPad ? 20 : 15, height: isPad ? 20 : 15 },
  musicIcon: { width: 26, height: 26 },
  iconRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: isPad ? 10 : 6, maxWidth: '100%' },
  shrink: { flexShrink: 1 },
  winStar: { width: isPad ? 40 : 22, height: isPad ? 40 : 22 },
  winNote: { width: isPad ? 22 : 14, height: isPad ? 22 : 14, marginBottom: isPad ? spacing.xl : spacing.md },
  confettiIcon: { width: 52, height: 52 },
  flipX: { transform: [{ scaleX: -1 }] },
  decoImage: { width: 40, height: 40 },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  musicToggle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EEE',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  caseToggle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EEE',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  gameContainer: {
    flex: 1,
    padding: isPad ? spacing.sm : spacing.xs,
  },
  alphabetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: isPad ? 12 : 4,
    paddingVertical: isPad ? spacing.sm : spacing.xs,
    paddingHorizontal: isPad ? spacing.xl : 5,
    borderRadius: isPad ? 28 : 18,
    backgroundColor: 'rgba(255,255,255,0.55)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.85)',
  },
  targetSlot: {
    width: TARGET_SIZE,
    height: TARGET_SIZE + (isPad ? 15 : 10),
    borderRadius: isPad ? 14 : 10,
    borderWidth: 2,
    borderColor: 'rgba(120,140,170,0.35)',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.85)',
    overflow: 'hidden',
  },
  hintOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 215, 0, 0.3)',
    borderRadius: 6,
  },
  placedContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  targetText: {
    ...typography.h3,
    color: 'rgba(60,80,110,0.22)',
    fontSize: isPad ? 28 : 18,
    fontWeight: '900',
  },
  targetTextVisible: {
    opacity: 1,
    fontSize: isPad ? 32 : 20,
    fontWeight: '700',
  },
  wordText: {
    fontSize: isPad ? 13 : 8,
    lineHeight: isPad ? 15 : 10,
    fontWeight: '700',
    color: colors.text,
    maxWidth: '94%',
  },
  scatteredLetter: {
    position: 'absolute',
  },
  winContainer: {
    ...StyleSheet.absoluteFill,
    zIndex: 1000,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: isPad ? spacing.lg : spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.75)', // Reduced opacity for better visibility
  },
  winCard: {
    padding: isPad ? spacing.xl : spacing.md, 
    borderRadius: isPad ? 40 : 28,
    alignItems: 'center',
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#FFF',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 15 },
    shadowOpacity: 0.2,
    shadowRadius: 30,
    elevation: 20,
    borderWidth: isPad ? 6 : 4,
    borderColor: '#FFE38A',
  },
  winText: {
    ...typography.h1,
    color: colors.primary,
    fontWeight: '900',
    fontSize: isPad ? 40 : 22,
    textAlign: 'center',
    marginVertical: isPad ? spacing.xl : spacing.sm,
  },
  winSubText: {
    ...typography.h3,
    color: colors.textLight,
    textAlign: 'center',
    marginBottom: isPad ? spacing.xl : spacing.md,
    lineHeight: isPad ? 32 : 20,
    fontSize: isPad ? 18 : 12,
  },
  playAgainLabel: {
    ...typography.h3,
    letterSpacing: 2,
    color: colors.primary,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: isPad ? spacing.sm : spacing.xs,
    fontSize: isPad ? 18 : 14,
  },
  winButton: {
    width: '100%',
    height: isPad ? 70 : 48,
    borderRadius: isPad ? 35 : 24,
  },
  winButtonContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: isPad ? spacing.md : spacing.sm,
  },
  trophy: {
    width: isPad ? 120 : 56,
    height: isPad ? 120 : 56,
    marginBottom: isPad ? 10 : 5,
  },
  confetti: {
    position: 'absolute',
    top: height * 0.4,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  confettiText: {
    ...typography.h1,
    color: colors.primary,
    fontWeight: '900',
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 5,
  },
  headerSide: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  fingerGuide: {
    position: 'absolute',
    zIndex: 500,
  },
  fingerEmoji: { width: isPad ? 80 : 60, height: isPad ? 80 : 60 },
  lobbyButton: {
    position: 'absolute',
    top: isPad ? spacing.xl : spacing.md,
    left: isPad ? spacing.lg : spacing.md,
    zIndex: 1010,
  },
});
