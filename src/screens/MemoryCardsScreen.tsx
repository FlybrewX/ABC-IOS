import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { BaseScreenProps } from '../navigation/types';
import { cheerOnCorrect, playCheer } from '../audio/praise';
import { TodayLetterBadge, todaysLetter } from '../components/TodayLetterBadge';
import { GameBackButton, ScoreBadge } from '../components/GameChrome';
import { GuideHand, HelpButton, useGuide } from '../components/GameGuide';
import { WinCelebration } from '../components/WinCelebration';
import { LETTER_IMAGES } from '../data/letterImages';
import {
  isMemoryPair,
  levelFromWins,
  MEMORY_MAX_LEVEL,
  MemoryCard,
  memoryDeck,
  memoryGrid,
  memoryPairsForLevel,
  memoryPartnerForLevel,
} from '../data/funModes';
import { playLetterSound, playSparkleSound, playWordSound } from '../audio/audio';
import { celebrateWin, recordLetter } from '../storage/progress';
import { useGameSession } from '../utils/useGameSession';
import { isPad } from '../utils/device';

const LETTER_COLORS = ['#FF6B7F', '#4FA8FF', '#FFB13D', '#3FCB8E', '#A07CFF', '#FF8A4C'];
const letterColor = (letter: string) => LETTER_COLORS[(letter.charCodeAt(0) - 65) % LETTER_COLORS.length];

export const MemoryCardsScreen: React.FC<BaseScreenProps<'MemoryCards'>> = ({ navigation }) => {
  const { soundEnabled, wins, ready, isFocused, playIntro } = useGameSession('memory', 'memory');
  const guide = useGuide();
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const [level, setLevel] = useState(1);
  const [deck, setDeck] = useState<MemoryCard[]>([]);
  const [deckId, setDeckId] = useState(0);
  const [open, setOpen] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string[]>([]);
  const [banner, setBanner] = useState<string | null>(null);
  const busy = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };

  const newDeck = useCallback((lvl: number, feature?: string) => {
    busy.current = false;
    setOpen([]);
    setMatched([]);
    setWrong([]);
    setDeck(memoryDeck(memoryPairsForLevel(lvl), Math.random, feature, memoryPartnerForLevel(lvl)));
    setDeckId(id => id + 1);
  }, []);

  useEffect(() => {
    if (!ready || !isFocused) return;
    const start = levelFromWins(wins, MEMORY_MAX_LEVEL);
    setLevel(start);
    newDeck(start, todaysLetter());
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, [isFocused, newDeck, ready, wins]);

  const pairs = deck.length / 2;
  const found = matched.length;

  const flip = (card: MemoryCard) => {
    guide.poke();
    if (busy.current || open.includes(card.id) || matched.includes(card.letter) || banner) return;
    if (card.kind === 'picture') playWordSound(card.letter, soundEnabled);
    else playLetterSound(card.letter, soundEnabled);

    if (open.length === 0) {
      setOpen([card.id]);
      return;
    }
    const first = deck.find(c => c.id === open[0]);
    setOpen([open[0], card.id]);
    busy.current = true;
    if (first && isMemoryPair(first, card)) {
      recordLetter(card.letter);
      const nextMatched = [...matched, card.letter];
      later(() => {
        playLetterSound('correct', soundEnabled);
        later(() => playWordSound(card.letter, soundEnabled), 350);
        if (nextMatched.length < pairs) cheerOnCorrect(soundEnabled, 1400);
        setMatched(nextMatched);
        setOpen([]);
        busy.current = false;
        if (nextMatched.length === pairs) {
          celebrateWin('memory');
          const nextLevel = Math.min(level + 1, MEMORY_MAX_LEVEL);
          later(() => {
            playSparkleSound(soundEnabled);
            playCheer(soundEnabled, 250);
            setBanner(nextLevel > level ? `Level ${nextLevel}!` : 'You found them all!');
          }, 1300);
          later(() => {
            setBanner(null);
            setLevel(nextLevel);
            newDeck(nextLevel);
          }, 4200);
        }
      }, 700);
    } else {
      // Missing is part of memory games: no buzzer, just a gentle wobble and flip back.
      later(() => setWrong([open[0], card.id]), 650);
      later(() => {
        setOpen([]);
        setWrong([]);
        busy.current = false;
      }, 1150);
    }
  };

  // ---- layout ----
  const { cols, rows } = memoryGrid(pairs || 3);
  const gap = isPad ? 18 : 10;
  const cardH = Math.floor(Math.min(
    (stage.height - gap * (rows + 1)) / rows,
    ((stage.width - gap * (cols + 1)) / cols) / 0.78,
    isPad ? 300 : 200,
  ));
  const cardW = Math.floor(cardH * 0.78);

  // The guide taps a hidden card; with one card open, it points at that card's partner.
  const firstOpen = open.length === 1 ? deck.find(c => c.id === open[0]) : undefined;
  const guideIndex = firstOpen
    ? deck.findIndex(c => c.id !== firstOpen.id && c.letter === firstOpen.letter)
    : deck.findIndex(c => !matched.includes(c.letter) && !open.includes(c.id));
  const gridW = cols * cardW + (cols - 1) * gap;
  const gridH = rows * cardH + (rows - 1) * gap;
  const handAt = guideIndex >= 0 && cardH > 0 ? {
    x: (stage.width - gridW) / 2 + (guideIndex % cols) * (cardW + gap) + cardW / 2,
    y: (stage.height - gridH) / 2 + Math.floor(guideIndex / cols) * (cardH + gap) + cardH * 0.55,
  } : null;
  const help = () => { playIntro(); guide.replay(); };

  return (
    <LinearGradient colors={['#EAF3FF', '#F6EEFF']} style={styles.container}>
      <View style={[styles.blob, { top: -70, left: -50, backgroundColor: '#FFE3A3' }]} />
      <View style={[styles.blob, { bottom: -80, right: -60, backgroundColor: '#D7F2FF' }]} />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
        <View style={styles.header}>
          <View style={styles.headerSide}>
            <GameBackButton onPress={() => navigation.goBack()} compact={!isPad} />
            <HelpButton onPress={help} compact={!isPad} />
          </View>
          <View style={styles.titleRow}>
            <Text style={styles.title}>Memory Cards</Text>
            <View style={styles.levelChip}><Text style={styles.levelText}>Level {level}</Text></View>
          </View>
          <ScoreBadge value={found} total={pairs || 3} compact={!isPad} label="pairs found" />
        </View>

        <View style={styles.stage} onLayout={e => setStage({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
          {stage.width > 0 && cardH > 0 && (
            <View style={[styles.grid, { width: cols * cardW + (cols - 1) * gap, gap }]}>
              {deck.map(card => (
                <FlipCard
                  key={`${deckId}-${card.id}`}
                  card={card}
                  width={cardW}
                  height={cardH}
                  faceUp={open.includes(card.id) || matched.includes(card.letter)}
                  matched={matched.includes(card.letter)}
                  wrong={wrong.includes(card.id)}
                  onPress={() => flip(card)}
                />
              ))}
            </View>
          )}
          <GuideHand from={handAt} visible={guide.show && open.length < 2 && !banner} />
        </View>
      </SafeAreaView>
      <TodayLetterBadge letter={open.length ? deck.find(c => c.id === open[open.length - 1])?.letter : null} />
      <WinCelebration title={banner} subtitle="Super memory!" color={'#6A57DB'} />
    </LinearGradient>
  );
};

const FlipCard: React.FC<{
  card: MemoryCard;
  width: number;
  height: number;
  faceUp: boolean;
  matched: boolean;
  wrong: boolean;
  onPress: () => void;
}> = ({ card, width, height, faceUp, matched, wrong, onPress }) => {
  const turn = useSharedValue(0);
  const pop = useSharedValue(1);
  useEffect(() => {
    turn.value = withTiming(faceUp ? 1 : 0, { duration: 320 });
  }, [faceUp, turn]);
  useEffect(() => {
    if (matched) pop.value = withSequence(withTiming(1.12, { duration: 160 }), withSpring(1, { damping: 7 }));
  }, [matched, pop]);
  useEffect(() => {
    if (wrong) pop.value = withSequence(withTiming(0.94, { duration: 90 }), withSpring(1, { damping: 7 }));
  }, [wrong, pop]);

  const back = useAnimatedStyle(() => ({
    opacity: turn.value < 0.5 ? 1 : 0,
    transform: [{ perspective: 800 }, { rotateY: `${interpolate(turn.value, [0, 1], [0, 180])}deg` }, { scale: pop.value }],
  }));
  const front = useAnimatedStyle(() => ({
    opacity: turn.value >= 0.5 ? 1 : 0,
    transform: [{ perspective: 800 }, { rotateY: `${interpolate(turn.value, [0, 1], [180, 360])}deg` }, { scale: pop.value }],
  }));
  const radius = Math.round(width * 0.16);
  const color = letterColor(card.letter);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={faceUp ? (card.kind === 'letter' ? `Letter ${card.letter}` : card.kind === 'small' ? `Small letter ${card.letter.toLowerCase()}` : 'Picture card') : 'Hidden card'}
      testID={`memory-card-${card.id}`}
      style={{ width, height }}
    >
      <Animated.View style={[styles.face, styles.back, { borderRadius: radius }, back]}>
        <View style={[styles.backInner, { borderRadius: radius - 6 }]}>
          <Ionicons name="star" size={width * 0.36} color="rgba(255,255,255,0.9)" />
        </View>
      </Animated.View>
      <Animated.View style={[
        styles.face, styles.front, { borderRadius: radius },
        matched && styles.matched, wrong && styles.wrong, front,
      ]}>
        {card.kind !== 'picture' ? (
          <Text style={[styles.cardLetter, { fontSize: height * 0.48, color }]}>{card.kind === 'small' ? card.letter.toLowerCase() : card.letter}</Text>
        ) : (
          <Image source={LETTER_IMAGES[card.letter]} style={{ width: width * 0.8, height: width * 0.8 }} resizeMode="contain" />
        )}
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  safe: { flex: 1 },
  blob: { position: 'absolute', width: 260, height: 260, borderRadius: 130, opacity: 0.6 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 6, gap: 12 },
  headerSide: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  titleRow: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  title: { fontSize: isPad ? 32 : 22, fontWeight: '900', color: '#2F4A6B' },
  levelChip: { backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 2, borderColor: '#D6E4F5' },
  levelText: { fontSize: isPad ? 16 : 12, fontWeight: '900', color: '#4E7BB5' },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  face: {
    ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backfaceVisibility: 'hidden',
    shadowColor: '#2F4A6B', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.18, shadowRadius: 6, elevation: 5,
  },
  back: { backgroundColor: '#8E7CFF', borderWidth: 3, borderBottomWidth: 7, borderColor: '#6A57DB', padding: 6 },
  backInner: {
    flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.6)',
  },
  front: { backgroundColor: '#FFFFFF', borderWidth: 3, borderBottomWidth: 7, borderColor: '#DDE8F0' },
  matched: { borderColor: '#4CB782', backgroundColor: '#F1FBF5' },
  wrong: { borderColor: '#F08A7E', backgroundColor: '#FFF3F1' },
  cardLetter: { fontWeight: '900' },
});
