import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming, ZoomIn } from 'react-native-reanimated';
import { BaseScreenProps } from '../navigation/types';
import { cheerOnCorrect, playCheer } from '../audio/praise';
import { TodayLetterBadge, todaysLetter } from '../components/TodayLetterBadge';
import { GameBackButton, ScoreBadge } from '../components/GameChrome';
import { GuideHand, HelpButton, useGuide } from '../components/GameGuide';
import { WinCelebration } from '../components/WinCelebration';
import {
  CATCHER_MAX_LEVEL,
  CATCHES_PER_TARGET,
  catcherRound,
  CatcherRound,
  catcherSpeed,
  levelFromWins,
  nextStarLetter,
} from '../data/funModes';
import { playLetterSound, playSparkleSound } from '../audio/audio';
import { celebrateWin, recordLetter } from '../storage/progress';
import { useGameSession } from '../utils/useGameSession';
import { isPad } from '../utils/device';

type Star = {
  id: number;
  letter: string;
  /** Centre x and top y, in the sky's coordinates. */
  x: number;
  y: number;
  /** Set when the star bounces off the basket (a wrong letter). */
  bounce?: { vx: number; vy: number; age: number };
};

const TWINKLES = Array.from({ length: 26 }, (_, i) => ({
  left: `${(i * 37) % 100}%` as const,
  top: `${(i * 53) % 62}%` as const,
  size: 2 + (i % 3),
  delay: (i * 211) % 1800,
}));

// Star Catcher: letter stars fall from the night sky. Slide the basket under the stars
// with the letter you hear. Wrong stars just bounce off; nothing is ever lost.
export const StarCatcherScreen: React.FC<BaseScreenProps<'StarCatcher'>> = ({ navigation }) => {
  const { soundEnabled, wins, ready, isFocused, introDone, playIntro } = useGameSession('catcher', 'catcher');
  const [sky, setSky] = useState({ width: 0, height: 0 });
  const [level, setLevel] = useState(1);
  const [round, setRound] = useState<CatcherRound | null>(null);
  const [targetIndex, setTargetIndex] = useState(0);
  const [caught, setCaught] = useState(0);
  const [banner, setBanner] = useState<string | null>(null);
  const [basketX, setBasketX] = useState(0);
  const [cheerKey, setCheerKey] = useState(0);
  const [, setFrame] = useState(0);
  const stars = useRef<Star[]>([]);
  const nextId = useRef(1);
  const wrongInARow = useRef(0);
  const sinceSpawn = useRef(0);
  const basketRef = useRef(0);
  // Set when a letter is finished, so the loop empties the sky on its next pass.
  const clearSky = useRef(false);
  const state = useRef({ caught: 0, targetIndex: 0, busy: false });
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };
  const guide = useGuide(caught);

  const { width: sw, height: sh } = sky;
  const speed = catcherSpeed(level);
  const starSize = Math.round(Math.min(isPad ? 104 : 74, Math.max(54, sh * 0.2)));
  const basketW = Math.round(Math.min(isPad ? 200 : 150, sw * 0.22));
  const basketH = Math.round(basketW * 0.52);
  const groundH = Math.round(sh * 0.14);
  const basketTop = sh - groundH - basketH * 0.55;
  const target = round?.targets[targetIndex] ?? null;
  const totalNeeded = (round?.targets.length ?? 2) * CATCHES_PER_TARGET;
  const totalCaught = targetIndex * CATCHES_PER_TARGET + caught;

  const newRound = useCallback((lvl: number, feature?: string) => {
    stars.current = [];
    wrongInARow.current = 0;
    sinceSpawn.current = 0;
    state.current = { caught: 0, targetIndex: 0, busy: false };
    setCaught(0);
    setTargetIndex(0);
    setRound(catcherRound(lvl, Math.random, feature));
  }, []);

  useEffect(() => {
    if (!ready || !isFocused) return;
    const start = levelFromWins(wins, CATCHER_MAX_LEVEL);
    setLevel(start);
    newRound(start, todaysLetter());
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, [isFocused, newRound, ready, wins]);

  // Put the basket in the middle once the sky is measured.
  useEffect(() => {
    if (sw > 0 && basketRef.current === 0) {
      basketRef.current = sw / 2;
      setBasketX(sw / 2);
    }
  }, [sw]);

  // Say the letter to catch when it changes, and again every few seconds as a reminder.
  useEffect(() => {
    if (!target || !introDone || !isFocused || banner) return;
    const say = () => playLetterSound(target, soundEnabled);
    const first = setTimeout(say, 400);
    const again = setInterval(say, 7500);
    return () => { clearTimeout(first); clearInterval(again); };
  }, [banner, introDone, isFocused, soundEnabled, target]);

  const finishRound = useCallback(() => {
    state.current.busy = true;
    celebrateWin('catcher');
    const nextLevel = Math.min(level + 1, CATCHER_MAX_LEVEL);
    playSparkleSound(soundEnabled);
    playCheer(soundEnabled, 300);
    setBanner(nextLevel > level ? `Level ${nextLevel}!` : 'Star catcher!');
    later(() => {
      setBanner(null);
      setLevel(nextLevel);
      newRound(nextLevel);
    }, 3200);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level, newRound, soundEnabled]);

  const onCatch = useCallback((star: Star) => {
    if (!round || state.current.busy) return;
    const current = round.targets[state.current.targetIndex];
    if (star.letter !== current) {
      playLetterSound('wrong', soundEnabled);
      return;
    }
    recordLetter(current);
    playLetterSound(current, soundEnabled);
    setCheerKey(k => k + 1);
    const nextCaught = state.current.caught + 1;
    if (nextCaught < CATCHES_PER_TARGET) {
      state.current.caught = nextCaught;
      setCaught(nextCaught);
      cheerOnCorrect(soundEnabled, 700);
      return;
    }
    // This letter is done: clear the sky and move to the next one (or win).
    const nextTarget = state.current.targetIndex + 1;
    clearSky.current = true;
    if (nextTarget >= round.targets.length) {
      state.current.caught = nextCaught;
      setCaught(nextCaught);
      later(finishRound, 500);
      return;
    }
    state.current = { caught: 0, targetIndex: nextTarget, busy: true };
    playSparkleSound(soundEnabled);
    later(() => {
      state.current.busy = false;
      setCaught(0);
      setTargetIndex(nextTarget);
    }, 900);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finishRound, round, soundEnabled]);

  // The game loop: move the stars, catch the ones over the basket, drop new ones in.
  const playing = !!round && sw > 0 && introDone && isFocused && !banner;
  useEffect(() => {
    if (!playing || !round) return;
    let raf = 0;
    let last = Date.now();
    const fallPerMs = (sh + starSize) / speed.fallMs;
    const tick = () => {
      const now = Date.now();
      const dt = Math.min(64, now - last);
      last = now;
      const { busy, targetIndex: ti } = state.current;
      const current = round.targets[ti];
      const kept: Star[] = [];
      for (const star of stars.current) {
        if (star.bounce) {
          star.bounce.age += dt;
          star.x += star.bounce.vx * dt;
          star.y += star.bounce.vy * dt;
          star.bounce.vy += 0.0018 * dt;
          if (star.bounce.age < 700) kept.push(star);
          continue;
        }
        star.y += fallPerMs * dt;
        const bottom = star.y + starSize;
        const overBasket = Math.abs(star.x - basketRef.current) < basketW * 0.5;
        if (!busy && overBasket && bottom >= basketTop + basketH * 0.15 && bottom <= basketTop + basketH * 0.75) {
          if (star.letter === current) {
            onCatch(star);
            continue;
          }
          onCatch(star);
          star.bounce = { vx: star.x < basketRef.current ? -0.25 : 0.25, vy: -0.55, age: 0 };
          kept.push(star);
          continue;
        }
        if (star.y < sh) kept.push(star);
      }
      if (clearSky.current) {
        clearSky.current = false;
        kept.length = 0;
      }
      stars.current = kept;
      sinceSpawn.current += dt;
      if (!busy && sinceSpawn.current >= speed.spawnMs && kept.filter(s => !s.bounce).length < speed.maxStars) {
        sinceSpawn.current = 0;
        const letter = nextStarLetter(current, round.distractors[ti], wrongInARow.current);
        wrongInARow.current = letter === current ? 0 : wrongInARow.current + 1;
        const margin = starSize * 0.7;
        // Keep new stars away from the ones already falling.
        let x = margin + Math.random() * (sw - margin * 2);
        for (let tries = 0; tries < 6 && kept.some(s => Math.abs(s.x - x) < starSize && s.y < starSize * 2); tries++) {
          x = margin + Math.random() * (sw - margin * 2);
        }
        kept.push({ id: nextId.current++, letter, x, y: -starSize });
      }
      setFrame(f => (f + 1) % 1000000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [basketH, basketTop, basketW, onCatch, playing, round, sh, speed.fallMs, speed.maxStars, speed.spawnMs, starSize, sw]);

  const moveBasket = useCallback((x: number) => {
    const clamped = Math.max(basketW / 2, Math.min(sw - basketW / 2, x));
    basketRef.current = clamped;
    setBasketX(clamped);
  }, [basketW, sw]);

  const poke = guide.poke;
  const pan = useMemo(() => Gesture.Pan()
    .minDistance(0)
    .runOnJS(true)
    .onBegin(e => { poke(); moveBasket(e.x); })
    .onUpdate(e => moveBasket(e.x)), [moveBasket, poke]);

  // The guide slides the basket under the nearest star with the right letter.
  const guideStar = stars.current
    .filter(s => !s.bounce && s.letter === target)
    .sort((a, b) => b.y - a.y)[0];
  const help = () => { playIntro(); guide.replay(); };

  return (
    <LinearGradient colors={['#151447', '#2E2A78', '#5B4AA6']} style={styles.container}>
      {TWINKLES.map((t, i) => <Twinkle key={i} {...t} />)}
      <View style={[styles.moon, isPad && styles.moonPad]} />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <View style={styles.headerSide}>
            <GameBackButton onPress={() => navigation.goBack()} compact={!isPad} />
            <HelpButton onPress={help} compact={!isPad} />
          </View>
          <Pressable
            onPress={() => target && playLetterSound(target, soundEnabled)}
            accessibilityRole="button"
            accessibilityLabel={target ? `Catch the letter ${target}. Tap to hear it again` : 'Catch the stars'}
            style={styles.targetPill}
            testID="catcher-target"
          >
            <Text style={styles.targetLabel}>Catch</Text>
            {target && (
              <Animated.Text key={target} entering={ZoomIn.springify()} style={styles.targetLetter}>{target}</Animated.Text>
            )}
            <Ionicons name="volume-high" size={isPad ? 24 : 18} color="#FFD54A" />
            <View style={styles.dots}>
              {Array.from({ length: CATCHES_PER_TARGET }, (_, i) => (
                <View key={i} style={[styles.dot, i < caught && styles.dotOn]} />
              ))}
            </View>
          </Pressable>
          <ScoreBadge value={totalCaught} total={totalNeeded} compact={!isPad} label="stars caught" />
        </View>

        <GestureDetector gesture={pan}>
          <View
            style={styles.sky}
            onLayout={e => setSky({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
            testID="catcher-sky"
          >
            {sw > 0 && (
              <>
                <View style={[styles.ground, { height: groundH }]} />
                {stars.current.map(star => (
                  <FallingStar key={star.id} star={star} size={starSize} />
                ))}
                <Basket x={basketX} top={basketTop} width={basketW} height={basketH} cheerKey={cheerKey} />
                <GuideHand
                  from={{ x: basketX, y: basketTop + basketH * 0.5 }}
                  to={guideStar ? { x: guideStar.x, y: basketTop + basketH * 0.5 } : null}
                  visible={guide.show && playing && !!guideStar}
                />
              </>
            )}
          </View>
        </GestureDetector>
      </SafeAreaView>
      <TodayLetterBadge letter={target} />
      <WinCelebration title={banner} subtitle="You caught them all!" color="#5B4AA6" />
    </LinearGradient>
  );
};

const FallingStar: React.FC<{ star: Star; size: number }> = ({ star, size }) => (
  <View
    pointerEvents="none"
    style={[styles.star, { left: star.x - size / 2, top: star.y, width: size, height: size, opacity: star.bounce ? 1 - star.bounce.age / 700 : 1 }]}
    accessibilityLabel={`Star ${star.letter}`}
    testID={`catcher-star-${star.letter}`}
  >
    <View style={[styles.trail, { width: size * 0.18, height: size * 0.9, top: -size * 0.75, left: size * 0.41, borderRadius: size * 0.09 }]} />
    <Ionicons name="star" size={size * 1.08} color="#E89B1E" style={styles.starBack} />
    <Ionicons name="star" size={size} color="#FFD54A" />
    <Text style={[styles.starLetter, { fontSize: size * 0.36, lineHeight: size * 0.42, top: size * 0.32 }]}>{star.letter}</Text>
  </View>
);

const Basket: React.FC<{ x: number; top: number; width: number; height: number; cheerKey: number }> = ({ x, top, width, height, cheerKey }) => {
  const hop = useSharedValue(0);
  useEffect(() => {
    if (cheerKey) hop.value = withSequence(withTiming(-height * 0.25, { duration: 110 }), withTiming(0, { duration: 160 }));
  }, [cheerKey, height, hop]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: hop.value }] }));
  return (
    <Animated.View pointerEvents="none" style={[styles.basket, { left: x - width / 2, top, width, height }, style]} testID="catcher-basket">
      <View style={[styles.basketBody, { borderBottomLeftRadius: height * 0.5, borderBottomRightRadius: height * 0.5 }]}>
        <View style={[styles.weave, { top: '38%' }]} />
        <View style={[styles.weave, { top: '66%' }]} />
      </View>
      <View style={[styles.basketRim, { height: height * 0.24, borderRadius: height * 0.12 }]} />
    </Animated.View>
  );
};

const Twinkle: React.FC<{ left: `${number}%`; top: `${number}%`; size: number; delay: number }> = ({ left, top, size, delay }) => {
  const glow = useSharedValue(0.3);
  useEffect(() => {
    const t = setTimeout(() => {
      glow.value = withRepeat(withSequence(withTiming(1, { duration: 900 }), withTiming(0.3, { duration: 900 })), -1);
    }, delay);
    return () => clearTimeout(t);
  }, [delay, glow]);
  const style = useAnimatedStyle(() => ({ opacity: glow.value }));
  return <Animated.View pointerEvents="none" style={[styles.twinkle, { left, top, width: size, height: size, borderRadius: size / 2 }, style]} />;
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 6, gap: 12, zIndex: 5 },
  headerSide: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  targetPill: {
    flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(20,18,70,0.6)',
    borderColor: '#FFD54A', borderWidth: 2, borderRadius: 22, paddingHorizontal: 16, paddingVertical: isPad ? 6 : 2,
  },
  targetLabel: { fontSize: isPad ? 22 : 16, fontWeight: '900', color: '#FFFFFF' },
  targetLetter: { fontSize: isPad ? 44 : 30, fontWeight: '900', color: '#FFD54A' },
  dots: { flexDirection: 'row', gap: 4, marginLeft: 2 },
  dot: { width: isPad ? 12 : 9, height: isPad ? 12 : 9, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.25)' },
  dotOn: { backgroundColor: '#FFD54A' },
  sky: { flex: 1, overflow: 'hidden' },
  ground: {
    position: 'absolute', left: -40, right: -40, bottom: 0, backgroundColor: '#2F5E4E',
    borderTopLeftRadius: 600, borderTopRightRadius: 600,
  },
  moon: {
    position: 'absolute', top: 70, right: 60, width: 70, height: 70, borderRadius: 35, backgroundColor: '#FFF4C8',
    shadowColor: '#FFF4C8', shadowOpacity: 0.8, shadowRadius: 24, shadowOffset: { width: 0, height: 0 },
  },
  moonPad: { width: 110, height: 110, borderRadius: 55, top: 110, right: 90 },
  twinkle: { position: 'absolute', backgroundColor: '#FFFFFF' },
  star: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  starBack: { position: 'absolute' },
  trail: { position: 'absolute', backgroundColor: 'rgba(255,230,150,0.35)' },
  starLetter: { position: 'absolute', fontWeight: '900', color: '#4A2D7A' },
  basket: { position: 'absolute', zIndex: 4 },
  basketBody: {
    position: 'absolute', left: '6%', right: '6%', top: '14%', bottom: 0, backgroundColor: '#C98A4B',
    borderWidth: 3, borderColor: '#8A5A2B', overflow: 'hidden',
  },
  weave: { position: 'absolute', left: 0, right: 0, height: 3, backgroundColor: '#A96F38' },
  basketRim: { position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: '#E0A15E', borderWidth: 3, borderColor: '#8A5A2B' },
});
