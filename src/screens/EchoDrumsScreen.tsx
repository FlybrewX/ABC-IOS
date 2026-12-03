import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, ImageSourcePropType, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { BaseScreenProps } from '../navigation/types';
import { cheerOnCorrect, playCheer } from '../audio/praise';
import { TodayLetterBadge, todaysLetter } from '../components/TodayLetterBadge';
import { GameBackButton, ScoreBadge } from '../components/GameChrome';
import { GuideHand, HelpButton, useGuide } from '../components/GameGuide';
import { WinCelebration } from '../components/WinCelebration';
import { DRUMS_MAX_LEVEL, drumsRound, DrumsRound, levelFromWins } from '../data/funModes';
import { playLetterSound, playSparkleSound } from '../audio/audio';
import { celebrateWin, recordLetter } from '../storage/progress';
import { useGameSession } from '../utils/useGameSession';
import { isPad } from '../utils/device';

// Painted drums, each with its darker shade for the letter on the skin.
const DRUMS: { rest: ImageSourcePropType; hit: ImageSourcePropType; ink: string }[] = [
  { rest: require('../../assets/images/drums/drum-red-rest.png'), hit: require('../../assets/images/drums/drum-red-hit.png'), ink: '#C93D55' },
  { rest: require('../../assets/images/drums/drum-blue-rest.png'), hit: require('../../assets/images/drums/drum-blue-hit.png'), ink: '#2B74C7' },
  { rest: require('../../assets/images/drums/drum-green-rest.png'), hit: require('../../assets/images/drums/drum-green-hit.png'), ink: '#22935F' },
  { rest: require('../../assets/images/drums/drum-orange-rest.png'), hit: require('../../assets/images/drums/drum-orange-hit.png'), ink: '#C97F12' },
];
const STAGE = require('../../assets/images/drums/drums-stage.jpg');
const SPOTLIGHT = require('../../assets/images/drums/drums-spotlight.png');
// Drum art geometry (fractions of the square image): the blank skin ellipse, and the drum's bottom.
const SKIN = { cx: 0.5, cy: 0.22, w: 0.76, h: 0.28 };
const DRUM_BOTTOM = 0.96;
const BEAT_MS = 850;

/** wait: about to play the pattern. between: an echo just finished, the next one is coming. */
type Phase = 'wait' | 'listen' | 'play' | 'between';

// Echo Drums: the drums play a little pattern of letters; the child taps it back.
// Patterns grow from one beat to five. A slip just replays the pattern.
export const EchoDrumsScreen: React.FC<BaseScreenProps<'EchoDrums'>> = ({ navigation }) => {
  const { soundEnabled, wins, ready, isFocused, introDone, playIntro } = useGameSession('drums', 'drums');
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const [level, setLevel] = useState(1);
  const [round, setRound] = useState<DrumsRound | null>(null);
  const [patternIndex, setPatternIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('wait');
  const [step, setStep] = useState(0);
  const [lit, setLit] = useState(-1);
  const [hits, setHits] = useState<number[]>([0, 0, 0, 0]);
  const [banner, setBanner] = useState<string | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };
  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const guide = useGuide(`${patternIndex}-${step}`);

  const pattern = round?.patterns[patternIndex] ?? [];

  const hit = useCallback((drum: number) => {
    setHits(h => h.map((v, i) => (i === drum ? v + 1 : v)));
  }, []);

  const playPattern = useCallback((r: DrumsRound, index: number, delay = 700) => {
    clearTimers();
    setPhase('listen');
    setStep(0);
    const beats = r.patterns[index];
    beats.forEach((drum, i) => later(() => {
      setLit(drum);
      hit(drum);
      playLetterSound(r.letters[drum], soundEnabled);
    }, delay + i * BEAT_MS));
    later(() => {
      setLit(-1);
      setPhase('play');
    }, delay + beats.length * BEAT_MS);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hit, soundEnabled]);

  const newRound = useCallback((lvl: number, feature?: string) => {
    clearTimers();
    setPatternIndex(0);
    setStep(0);
    setLit(-1);
    setPhase('wait');
    setRound(drumsRound(lvl, Math.random, feature));
  }, []);

  useEffect(() => {
    if (!ready || !isFocused) return;
    const start = levelFromWins(wins, DRUMS_MAX_LEVEL);
    setLevel(start);
    newRound(start, todaysLetter());
    return clearTimers;
  }, [isFocused, newRound, ready, wins]);

  // The first pattern starts once the spoken intro has finished.
  useEffect(() => {
    if (round && introDone && phase === 'wait' && isFocused && !banner) playPattern(round, patternIndex, 600);
  }, [banner, introDone, isFocused, patternIndex, phase, playPattern, round]);

  const finishRound = useCallback(() => {
    celebrateWin('drums');
    const nextLevel = Math.min(level + 1, DRUMS_MAX_LEVEL);
    playSparkleSound(soundEnabled);
    playCheer(soundEnabled, 300);
    setBanner(nextLevel > level ? `Level ${nextLevel}!` : 'What a drummer!');
    later(() => {
      setBanner(null);
      setLevel(nextLevel);
      newRound(nextLevel);
    }, 3200);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level, newRound, soundEnabled]);

  const tap = (drum: number) => {
    if (!round || phase !== 'play' || banner) return;
    hit(drum);
    if (drum !== pattern[step]) {
      // A slip: a soft buzz, then the drums play the pattern again.
      playLetterSound('wrong', soundEnabled);
      setPhase('listen');
      playPattern(round, patternIndex, 1100);
      return;
    }
    playLetterSound(round.letters[drum], soundEnabled);
    recordLetter(round.letters[drum]);
    const nextStep = step + 1;
    setStep(nextStep);
    if (nextStep < pattern.length) return;
    // The whole pattern echoed back.
    setPhase('between');
    const nextPattern = patternIndex + 1;
    if (nextPattern >= round.patterns.length) {
      later(finishRound, 700);
      return;
    }
    const cheer = cheerOnCorrect(soundEnabled, 650);
    later(() => playSparkleSound(soundEnabled), 450);
    later(() => {
      setPatternIndex(nextPattern);
      setPhase('wait');
    }, 1300 + cheer);
  };

  // ---- layout ----
  const { width: sw, height: sh } = stage;
  const count = round?.letters.length ?? 3;
  const gap = sw * 0.04;
  const drumW = Math.floor(Math.min((sw * 0.78 - gap * (count - 1)) / count, sh * 0.62, isPad ? 230 : 170));
  const drumH = drumW;
  const rowW = count * drumW + (count - 1) * gap;
  const drumX = (i: number) => (sw - rowW) / 2 + i * (drumW + gap);
  const drumTop = Math.max(sh * 0.3, sh - drumH - sh * 0.12);
  const guideDrum = phase === 'play' ? pattern[step] : undefined;
  const help = () => { playIntro(); guide.replay(); };

  return (
    <View style={styles.container}>
      <Image source={STAGE} resizeMode="cover" style={styles.fill} />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <View style={styles.headerSide}>
            <GameBackButton onPress={() => navigation.goBack()} compact={!isPad} />
            <HelpButton onPress={help} compact={!isPad} />
          </View>
          <View style={styles.status} accessibilityLiveRegion="polite">
            <Text style={styles.statusText} testID="drums-phase">
              {phase === 'play' ? 'Your turn!' : phase === 'listen' ? 'Listen…' : phase === 'between' ? 'Great echo!' : 'Get ready…'}
            </Text>
            <View style={styles.beats}>
              {pattern.map((_, i) => (
                <View key={`${patternIndex}-${i}`} style={[styles.beat, (phase === 'play' ? i < step : phase === 'between') && styles.beatOn]} />
              ))}
            </View>
          </View>
          <ScoreBadge value={patternIndex} total={round?.patterns.length ?? 5} compact={!isPad} label="patterns echoed" />
        </View>

        <View style={styles.stage} onLayout={e => setStage({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
          {sw > 0 && lit !== null && (
            <Animated.Image
              key={`spot-${lit}`}
              source={SPOTLIGHT}
              entering={FadeIn.duration(120)}
              exiting={FadeOut.duration(250)}
              pointerEvents="none"
              resizeMode="stretch"
              style={[styles.spot, {
                left: drumX(lit) - drumW * 0.1, width: drumW * 1.2,
                top: drumTop + drumH * DRUM_BOTTOM - drumW * 2.2 * 0.85, height: drumW * 2.2,
              }]}
            />
          )}
          {sw > 0 && round && round.letters.map((letter, i) => (
            <Drum
              key={`${letter}-${i}`}
              letter={letter}
              art={DRUMS[i % DRUMS.length]}
              x={drumX(i)}
              top={drumTop}
              width={drumW}
              height={drumH}
              lit={lit === i}
              hit={hits[i]}
              active={phase === 'play' && !banner}
              onPress={() => { guide.poke(); tap(i); }}
            />
          ))}
          {sw > 0 && guideDrum !== undefined && (
            <GuideHand
              from={{ x: drumX(guideDrum) + drumW * SKIN.cx, y: drumTop + drumH * SKIN.cy }}
              visible={guide.show && phase === 'play' && !banner}
            />
          )}
        </View>
      </SafeAreaView>
      <TodayLetterBadge letter={round && patternIndex === 0 && round.letters[round.patterns[0][0]] === todaysLetter() ? todaysLetter() : null} />
      <WinCelebration title={banner} subtitle="You echoed every beat!" color="#A2477A" />
    </View>
  );
};

const Drum: React.FC<{
  letter: string; art: (typeof DRUMS)[number]; x: number; top: number; width: number; height: number;
  lit: boolean; hit: number; active: boolean; onPress: () => void;
}> = ({ letter, art, x, top, width, height, lit, hit, active, onPress }) => {
  const squash = useSharedValue(1);
  const lift = useSharedValue(0);
  const [struck, setStruck] = useState(false);
  useEffect(() => {
    if (!hit) return;
    squash.value = withSequence(withTiming(0.9, { duration: 70 }), withSpring(1, { damping: 6 }));
    lift.value = withSequence(withTiming(-height * 0.08, { duration: 90 }), withSpring(0, { damping: 7 }));
    setStruck(true);
    const t = setTimeout(() => setStruck(false), 380);
    return () => clearTimeout(t);
  }, [height, hit, lift, squash]);
  // Squash from the drum's base so it stays standing on the floor.
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: lift.value + height * 0.46 }, { scaleY: squash.value }, { translateY: -height * 0.46 }],
  }));
  const playing = lit || struck;
  const skin = { left: width * (SKIN.cx - SKIN.w / 2), top: height * (SKIN.cy - SKIN.h / 2), width: width * SKIN.w, height: height * SKIN.h };
  return (
    <Animated.View entering={FadeIn.duration(300)} style={[styles.drumWrap, { left: x, top, width, height }, style]}>
      <Pressable
        onPressIn={onPress}
        disabled={!active}
        accessibilityRole="button"
        accessibilityLabel={`Drum ${letter}`}
        testID={`drum-${letter}`}
        style={styles.fill}
      >
        {/* both poses stay mounted so switching never flickers */}
        <Image source={art.rest} style={[styles.fill, { opacity: playing ? 0 : 1 }]} resizeMode="contain" fadeDuration={0} />
        <Image source={art.hit} style={[styles.fill, { opacity: playing ? 1 : 0 }]} resizeMode="contain" fadeDuration={0} />
        <View pointerEvents="none" style={[styles.skin, skin, { borderRadius: skin.width / 2 }, lit && styles.skinLit]}>
          <Text style={[styles.skinLetter, { fontSize: skin.height * 0.72, lineHeight: skin.height * 0.9, color: art.ink }]}>{letter}</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#5A1530' },
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 6, gap: 12, zIndex: 5 },
  headerSide: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  status: {
    alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 22,
    paddingHorizontal: 18, paddingVertical: isPad ? 6 : 3, borderWidth: 3, borderColor: '#FFD54A', minWidth: isPad ? 220 : 160,
  },
  statusText: { fontSize: isPad ? 24 : 17, fontWeight: '900', color: '#6E2C66' },
  beats: { flexDirection: 'row', gap: 6, marginTop: 2, minHeight: 10 },
  beat: { width: isPad ? 14 : 10, height: isPad ? 14 : 10, borderRadius: 7, backgroundColor: '#E8D9EF' },
  beatOn: { backgroundColor: '#FFB13D' },
  stage: { flex: 1 },
  fill: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  spot: { position: 'absolute', opacity: 0.85 },
  drumWrap: { position: 'absolute' },
  skin: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  skinLit: { backgroundColor: 'rgba(255,225,107,0.55)' },
  skinLetter: { fontWeight: '900' },
});
