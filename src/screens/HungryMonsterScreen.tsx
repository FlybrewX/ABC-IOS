import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withTiming, ZoomIn } from 'react-native-reanimated';
import { BaseScreenProps } from '../navigation/types';
import { cheerOnCorrect, playCheer } from '../audio/praise';
import { TodayLetterBadge, todaysLetter } from '../components/TodayLetterBadge';
import { GameBackButton, ScoreBadge } from '../components/GameChrome';
import { WinCelebration } from '../components/WinCelebration';
import { DragTile } from '../components/DragTile';
import { GuideHand, HelpButton, useGuide } from '../components/GameGuide';
import { Monster, MonsterColor, MonsterEvent } from '../components/Monster';
import { LETTER_IMAGES } from '../data/letterImages';
import { ALPHABET_DATA } from '../data/letters';
import {
  levelFromWins,
  monsterFeedsForLevel,
  MONSTER_MAX_LEVEL,
  monsterRound,
  MonsterRound,
} from '../data/funModes';
import { playLetterSound, playSparkleSound, playWordSound } from '../audio/audio';
import { celebrateWin, recordLetter } from '../storage/progress';
import { useGameSession } from '../utils/useGameSession';
import { isPad } from '../utils/device';

// One monster colour per level, with the darker shade used for text that matches it.
const PALETTES: { monster: MonsterColor; ink: string }[] = [
  { monster: 'green', ink: '#3E9B6C' },
  { monster: 'blue', ink: '#4E8BDB' },
  { monster: 'purple', ink: '#8A5AD6' },
  { monster: 'pink', ink: '#D2628C' },
];
const MEADOW = require('../../assets/images/monster/monster-room.jpg');
const COOKIE = require('../../assets/images/monster/cookie.png');
const WORDS: Record<string, string> = Object.fromEntries(ALPHABET_DATA.map(d => [d.char, d.word]));

export const HungryMonsterScreen: React.FC<BaseScreenProps<'HungryMonster'>> = ({ navigation }) => {
  const { soundEnabled, wins, ready, isFocused, introDone, playIntro } = useGameSession('monster', 'monster');
  const guide = useGuide();
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const [level, setLevel] = useState(1);
  const [fed, setFed] = useState(0);
  const [round, setRound] = useState<MonsterRound | null>(null);
  const [roundId, setRoundId] = useState(0);
  const [eaten, setEaten] = useState<string | null>(null);
  const [flying, setFlying] = useState<string | null>(null);
  const [shakes, setShakes] = useState<Record<string, number>>({});
  const [hungry, setHungry] = useState(false);
  const [event, setEvent] = useState<MonsterEvent>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const busy = useRef(false);
  const feedsNeeded = monsterFeedsForLevel(level);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };

  const nextRound = useCallback((lvl: number, index: number, previous: string | null, feature?: string) => {
    busy.current = false;
    setEaten(null);
    setFlying(null);
    setShakes({});
    setHungry(false);
    setRound(monsterRound(lvl, index, previous, Math.random, feature));
    setRoundId(id => id + 1);
  }, []);

  useEffect(() => {
    if (!ready || !isFocused) return;
    const start = levelFromWins(wins, MONSTER_MAX_LEVEL);
    setLevel(start);
    setFed(0);
    nextRound(start, 0, null, todaysLetter());
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, [isFocused, nextRound, ready, wins]);

  // Say the letter the monster wants at the start of every feed.
  useEffect(() => {
    if (round && soundEnabled && introDone) {
      const t = setTimeout(() => playLetterSound(round.target, true), 350);
      return () => clearTimeout(t);
    }
  }, [introDone, round, roundId, soundEnabled]);

  // ---- layout (all positions in the stage's coordinates) ----
  const { width: sw, height: sh } = stage;
  const big = sh > 500;
  const bubbleH = big ? 112 : 72;
  const monsterSize = Math.max(120, Math.min(sh - bubbleH - 12, sw * 0.36, big ? 440 : 300));
  const mx = sw * 0.26 - monsterSize / 2;
  // Short screens: monster stands on the bottom edge. Tall screens: the scene is centred.
  const my = Math.min(sh - monsterSize - 6, bubbleH + (sh - bubbleH - monsterSize) * 0.55);
  const mouth = { x: mx + monsterSize * 0.5, y: my + monsterSize * 0.56 };
  const hitRadius = monsterSize * 0.4;
  const count = round?.options.length ?? 3;
  const cookie = Math.round(count === 3
    ? Math.min((sw * 0.46) / 3.6, sh * 0.42, big ? 170 : 130)
    : Math.min((sw * 0.46) / 2.7, sh * 0.36, big ? 160 : 120));
  const gap = cookie * 0.28;
  const plateHalfW = count === 3 ? cookie * 1.95 + gap : cookie * 1.3 + gap;
  const areaX = Math.min(sw * 0.73, sw - plateHalfW - 12);
  const areaY = Math.min(sh - cookie * (count === 3 ? 0.9 : 1.4) - 6, my + monsterSize * 0.5);
  const cookiePos = (i: number) => {
    if (count === 3) {
      const total = cookie * 3 + gap * 2;
      return { x: areaX - total / 2 + i * (cookie + gap), y: areaY - cookie / 2 };
    }
    const col = i % 2;
    const row = Math.floor(i / 2);
    return { x: areaX - cookie - gap / 2 + col * (cookie + gap), y: areaY - cookie - gap / 2 + row * (cookie + gap) };
  };

  const nextFedWillFinish = (n: number) => n >= feedsNeeded;

  const feed = useCallback((letter: string) => {
    if (!round || busy.current) return;
    busy.current = true;
    setEaten(letter);
    setHungry(false);
    setEvent({ type: 'chomp', id: Date.now() });
    recordLetter(round.target);
    playLetterSound('correct', soundEnabled);
    later(() => playWordSound(round.target, soundEnabled), 500);
    const cheer = nextFedWillFinish(fed + 1) ? 0 : cheerOnCorrect(soundEnabled, 1550);
    const nextFed = fed + 1;
    setFed(nextFed);
    if (nextFed >= feedsNeeded) {
      celebrateWin('monster');
      const nextLevel = Math.min(level + 1, MONSTER_MAX_LEVEL);
      later(() => {
        setEvent({ type: 'party', id: Date.now() });
        playSparkleSound(soundEnabled);
        playCheer(soundEnabled, 300);
        setBanner(nextLevel > level ? `Level ${nextLevel}!` : 'So full! Yum!');
      }, 900);
      later(() => {
        setBanner(null);
        setLevel(nextLevel);
        setFed(0);
        nextRound(nextLevel, 0, round.target);
      }, 3000);
    } else {
      later(() => nextRound(level, nextFed, round.target), 2200 + cheer);
    }
  }, [fed, feedsNeeded, level, nextRound, round, soundEnabled]);

  const refuse = useCallback((letter: string) => {
    setEvent({ type: 'no', id: Date.now() });
    setShakes(s => ({ ...s, [letter]: (s[letter] ?? 0) + 1 }));
    playLetterSound('wrong', soundEnabled);
    if (round) later(() => playLetterSound(round.target, soundEnabled), 700);
  }, [round, soundEnabled]);

  const handleDrop = (letter: string) => (cx: number, cy: number) => {
    guide.poke();
    setHungry(false);
    if (busy.current) return false;
    if (Math.hypot(cx - mouth.x, cy - mouth.y) > hitRadius) return false;
    if (letter === round?.target) {
      feed(letter);
      return true;
    }
    refuse(letter);
    return false;
  };
  const handleTap = (letter: string) => () => {
    guide.poke();
    if (busy.current || !round) return;
    if (letter === round.target) {
      setFlying(letter);
      later(() => feed(letter), 380);
    } else {
      refuse(letter);
    }
  };
  const handleMove = (cx: number, cy: number) => {
    guide.poke();
    const near = Math.hypot(cx - mouth.x, cy - mouth.y) < hitRadius * 1.7;
    setHungry(prev => (prev === near ? prev : near));
  };

  const palette = PALETTES[(level - 1) % PALETTES.length];
  const replay = () => round && playLetterSound(round.target, soundEnabled);
  const help = () => { playIntro(); guide.replay(); };
  const targetIndex = round ? round.options.indexOf(round.target) : -1;
  const handFrom = targetIndex >= 0 && sw > 0 ? { x: cookiePos(targetIndex).x + cookie / 2, y: cookiePos(targetIndex).y + cookie / 2 } : null;

  return (
    <View style={styles.container}>
      <Image source={MEADOW} resizeMode="cover" style={styles.fill} />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
        <View style={styles.header}>
          <View style={styles.headerSide}>
            <GameBackButton onPress={() => navigation.goBack()} compact={!isPad} />
            <HelpButton onPress={help} compact={!isPad} />
          </View>
          <View style={styles.titleRow}>
            <Text style={styles.title}>Hungry Monster</Text>
            <View style={styles.levelChip}><Text style={styles.levelText}>Level {level}</Text></View>
          </View>
          <ScoreBadge value={fed} total={feedsNeeded} compact={!isPad} label="cookies eaten" />
        </View>

        <View style={styles.stage} onLayout={e => setStage({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
          {sw > 0 && round && (
            <>
              <Pressable
                onPress={replay}
                accessibilityRole="button"
                accessibilityLabel={`The monster wants ${round.target}. Tap to hear it again`}
                style={[styles.bubble, { left: Math.max(8, mx + monsterSize * 0.5 - (big ? 110 : 80)), top: Math.max(4, my - bubbleH + 4), width: big ? 220 : 160 }]}
              >
                {eaten ? (
                  <Animated.View key={`said-${roundId}`} entering={ZoomIn.springify()} style={styles.bubbleSaid}>
                    <Text style={[styles.bubbleCaption, !big && styles.bubbleCaptionSmall]}>Yum! {round.target} is for</Text>
                    <View style={styles.bubbleRow}>
                      <Image source={LETTER_IMAGES[round.target]} style={{ width: big ? 50 : 32, height: big ? 50 : 32 }} resizeMode="contain" />
                      <Text style={[styles.bubbleWord, { fontSize: big ? 30 : 20, color: palette.ink }]} numberOfLines={1} adjustsFontSizeToFit>
                        {WORDS[round.target]}
                      </Text>
                    </View>
                  </Animated.View>
                ) : (
                  <>
                    <Text style={[styles.bubbleCaption, !big && styles.bubbleCaptionSmall]}>
                      {round.show === 'picture' ? 'Something for' : 'Feed me'}
                    </Text>
                    <View style={styles.bubbleRow}>
                      <Text style={[styles.bubbleLetter, { fontSize: big ? 54 : 34, color: palette.ink }]}>{round.target}</Text>
                      <Ionicons name="volume-high" size={big ? 26 : 20} color={palette.ink} />
                    </View>
                  </>
                )}
                <View style={styles.bubbleTail} />
              </Pressable>

              <View style={{ position: 'absolute', left: mx, top: my }} testID="monster">
                <Monster size={monsterSize} color={palette.monster} fullness={fed / feedsNeeded} hungry={hungry} event={event} />
              </View>
              {event?.type === 'chomp' && <Crumbs key={event.id} x={mouth.x} y={mouth.y} size={monsterSize} />}

              {round.options.map((letter, i) => {
                if (letter === eaten) return null;
                const pos = cookiePos(i);
                return (
                  <DragTile
                    key={`${roundId}-${letter}`}
                    x={pos.x}
                    y={pos.y}
                    width={cookie}
                    height={cookie}
                    onDrop={handleDrop(letter)}
                    onTap={handleTap(letter)}
                    onMove={handleMove}
                    onRelease={() => setHungry(false)}
                    flyTo={flying === letter ? mouth : null}
                    shake={shakes[letter]}
                    disabled={!!banner}
                    accessibilityLabel={round.show === 'picture' ? 'Cookie with a picture' : `Cookie ${round.show === 'small' ? `small ${letter.toLowerCase()}` : letter}`}
                    testID={`monster-cookie-${letter}`}
                  >
                    <Cookie size={cookie} letter={letter} show={round.show} />
                  </DragTile>
                );
              })}
              <GuideHand from={handFrom} to={mouth} visible={guide.show && !eaten && !banner && !flying} />
            </>
          )}
        </View>
      </SafeAreaView>
      <TodayLetterBadge letter={round?.target} />
      <WinCelebration title={banner} subtitle="The monster is full!" color={palette.ink} />
    </View>
  );
};

// A little burst of cookie crumbs from the monster's mouth on every chomp.
const CRUMBS = [[-1, -0.6], [-0.7, -1], [0, -1.1], [0.7, -1], [1, -0.6], [-0.5, 0.2], [0.5, 0.2]];
const Crumbs: React.FC<{ x: number; y: number; size: number }> = ({ x, y, size }) => (
  <View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 4 }]}>
    {CRUMBS.map(([dx, dy], i) => <Crumb key={i} x={x} y={y} dx={dx * size * 0.32} dy={dy * size * 0.28} dot={Math.max(7, size * 0.035)} />)}
  </View>
);
const Crumb: React.FC<{ x: number; y: number; dx: number; dy: number; dot: number }> = ({ x, y, dx, dy, dot }) => {
  const t = useSharedValue(0);
  useEffect(() => { t.value = withTiming(1, { duration: 650, easing: Easing.out(Easing.quad) }); }, [t]);
  const style = useAnimatedStyle(() => ({
    opacity: 1 - t.value,
    transform: [{ translateX: dx * t.value }, { translateY: dy * t.value + 40 * t.value * t.value }, { scale: 1 - t.value * 0.4 }],
  }));
  return <Animated.View style={[{ position: 'absolute', left: x - dot / 2, top: y - dot / 2, width: dot, height: dot, borderRadius: dot / 2, backgroundColor: '#C2843A' }, style]} />;
};

// The painted cookie has a blank cream centre (62% of its width) for the letter or picture.
const Cookie: React.FC<{ size: number; letter: string; show: MonsterRound['show'] }> = ({ size, letter, show }) => (
  <Animated.View entering={FadeIn.duration(250)} style={[styles.cookie, { width: size, height: size }]}>
    <Image source={COOKIE} style={styles.fill} resizeMode="contain" fadeDuration={0} />
    <View style={[styles.cookieLabel, { width: size * 0.62, height: size * 0.62 }]}>
      {show === 'picture' ? (
        <Image source={LETTER_IMAGES[letter]} style={{ width: size * 0.5, height: size * 0.5 }} resizeMode="contain" />
      ) : (
        <Text style={[styles.cookieLetter, { fontSize: size * 0.4, lineHeight: size * 0.48 }]}>{show === 'small' ? letter.toLowerCase() : letter}</Text>
      )}
    </View>
  </Animated.View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#BFE6FF' },
  fill: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 6, gap: 12 },
  headerSide: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  titleRow: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  title: {
    fontSize: isPad ? 32 : 22, fontWeight: '900', color: '#4A3566',
    textShadowColor: 'rgba(255,255,255,0.9)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 8,
  },
  levelChip: { backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 2, borderColor: '#EADCF7' },
  levelText: { fontSize: isPad ? 16 : 12, fontWeight: '900', color: '#7A5BA8' },
  stage: { flex: 1 },
  bubble: {
    position: 'absolute', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 24, paddingVertical: 6,
    borderWidth: 3, borderColor: '#EADCF7', zIndex: 3,
    shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.1, shadowRadius: 6, elevation: 3,
  },
  bubbleCaption: { fontSize: 16, fontWeight: '800', color: '#7A6A8C' },
  bubbleCaptionSmall: { fontSize: 12 },
  bubbleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bubbleLetter: { fontWeight: '900' },
  bubbleSaid: { alignItems: 'center' },
  bubbleWord: { fontWeight: '900', maxWidth: isPad ? 150 : 110 },
  bubbleTail: {
    position: 'absolute', bottom: -10, width: 18, height: 18, backgroundColor: '#FFFFFF',
    borderRightWidth: 3, borderBottomWidth: 3, borderColor: '#EADCF7', transform: [{ rotate: '45deg' }],
  },
  cookie: { alignItems: 'center', justifyContent: 'center' },
  cookieLabel: { alignItems: 'center', justifyContent: 'center' },
  cookieLetter: { fontWeight: '900', color: '#4A3566' },
});
