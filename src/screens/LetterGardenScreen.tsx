import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { BaseScreenProps } from '../navigation/types';
import { cheerOnCorrect, playCheer } from '../audio/praise';
import { TodayLetterBadge, todaysLetter } from '../components/TodayLetterBadge';
import { GameBackButton, ScoreBadge } from '../components/GameChrome';
import { GuideHand, HelpButton, useGuide } from '../components/GameGuide';
import { WinCelebration } from '../components/WinCelebration';
import { LETTER_IMAGES } from '../data/letterImages';
import { GARDEN_MAX_LEVEL, GARDENS_PER_ROUND, gardenGrowMs, gardenRound, GardenRound, levelFromWins } from '../data/funModes';
import { playLetterSound, playSparkleSound, playWordSound } from '../audio/audio';
import { celebrateWin, recordLetter } from '../storage/progress';
import { useGameSession } from '../utils/useGameSession';
import { isPad } from '../utils/device';

const PETALS = ['#FF8FB1', '#FFB13D', '#B48CFF', '#FF6B7F', '#5CC8FF'];

// Letter Garden: press and hold the watering can over the pot with the letter you hear.
// The flower grows while you hold and blooms into that letter's picture.
export const LetterGardenScreen: React.FC<BaseScreenProps<'LetterGarden'>> = ({ navigation }) => {
  const { soundEnabled, wins, ready, isFocused, introDone, playIntro } = useGameSession('garden', 'garden');
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const [level, setLevel] = useState(1);
  const [garden, setGarden] = useState<GardenRound | null>(null);
  const [gardenId, setGardenId] = useState(0);
  const [gardenIndex, setGardenIndex] = useState(0);
  const [ask, setAsk] = useState(0);
  const [bloomed, setBloomed] = useState<string[]>([]);
  const [holding, setHolding] = useState<string | null>(null);
  const [shakes, setShakes] = useState<Record<string, number>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const busy = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };
  const guide = useGuide(`${gardenId}-${bloomed.length}-${holding}`);

  const target = garden?.order[ask] ?? null;
  const growMs = gardenGrowMs(level);
  const potsPerGarden = garden?.pots.length ?? 3;

  const plant = useCallback((lvl: number, feature?: string) => {
    busy.current = false;
    setBloomed([]);
    setHolding(null);
    setShakes({});
    setAsk(0);
    setGarden(gardenRound(lvl, Math.random, feature));
    setGardenId(id => id + 1);
  }, []);

  useEffect(() => {
    if (!ready || !isFocused) return;
    const start = levelFromWins(wins, GARDEN_MAX_LEVEL);
    setLevel(start);
    setGardenIndex(0);
    plant(start, todaysLetter());
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, [isFocused, plant, ready, wins]);

  // Say which pot to water, and remind every few seconds.
  useEffect(() => {
    if (!target || !introDone || !isFocused || banner || holding) return;
    const say = () => playLetterSound(target, soundEnabled);
    const first = setTimeout(say, 450);
    const again = setInterval(say, 8000);
    return () => { clearTimeout(first); clearInterval(again); };
  }, [banner, holding, introDone, isFocused, soundEnabled, target]);

  const grown = useCallback((letter: string) => {
    if (!garden || busy.current) return;
    busy.current = true;
    setHolding(null);
    recordLetter(letter);
    const nextBloomed = [...bloomed, letter];
    setBloomed(nextBloomed);
    playLetterSound('correct', soundEnabled);
    later(() => playWordSound(letter, soundEnabled), 550);
    const gardenDone = nextBloomed.length >= garden.pots.length;
    if (!gardenDone) {
      const cheer = cheerOnCorrect(soundEnabled, 1700);
      later(() => {
        busy.current = false;
        setAsk(a => a + 1);
      }, 2000 + cheer);
      return;
    }
    const nextGarden = gardenIndex + 1;
    if (nextGarden < GARDENS_PER_ROUND) {
      later(() => { playSparkleSound(soundEnabled); playCheer(soundEnabled, 200); }, 1500);
      later(() => {
        setGardenIndex(nextGarden);
        plant(level);
      }, 3400);
      return;
    }
    celebrateWin('garden');
    const nextLevel = Math.min(level + 1, GARDEN_MAX_LEVEL);
    later(() => {
      playSparkleSound(soundEnabled);
      playCheer(soundEnabled, 300);
      setBanner(nextLevel > level ? `Level ${nextLevel}!` : 'What a garden!');
    }, 1500);
    later(() => {
      setBanner(null);
      setLevel(nextLevel);
      setGardenIndex(0);
      plant(nextLevel);
    }, 4600);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bloomed, garden, gardenIndex, level, plant, soundEnabled]);

  const pressIn = (letter: string) => {
    guide.poke();
    if (!garden || busy.current || banner || bloomed.includes(letter)) return;
    if (letter !== target) {
      setShakes(s => ({ ...s, [letter]: (s[letter] ?? 0) + 1 }));
      playLetterSound('wrong', soundEnabled);
      if (target) later(() => playLetterSound(target, soundEnabled), 700);
      return;
    }
    setHolding(letter);
  };
  const pressOut = () => setHolding(null);

  // ---- layout ----
  const { width: sw, height: sh } = stage;
  const count = garden?.pots.length ?? 3;
  const gap = sw * 0.03;
  const potW = Math.floor(Math.min((sw * 0.9 - gap * (count - 1)) / count, isPad ? 180 : 128, sh * 0.3));
  const potH = Math.floor(potW * 0.78);
  const stemMax = Math.floor(Math.min(sh * 0.42, potW * 1.5));
  const rowW = count * potW + (count - 1) * gap;
  const potX = (i: number) => (sw - rowW) / 2 + i * (potW + gap);
  const potTop = sh - potH - Math.max(10, sh * 0.06);
  const targetIndex = garden && target ? garden.pots.indexOf(target) : -1;
  const help = () => { playIntro(); guide.replay(); };

  return (
    <LinearGradient colors={['#BFE8FF', '#E8F8FF', '#D8F2C6']} locations={[0, 0.55, 1]} style={styles.container}>
      <Sun />
      <View style={[styles.hill, { left: -140, bottom: -230, backgroundColor: '#B6E39F' }]} />
      <View style={[styles.hill, { right: -180, bottom: -260, backgroundColor: '#A3D98A' }]} />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <View style={styles.headerSide}>
            <GameBackButton onPress={() => navigation.goBack()} compact={!isPad} />
            <HelpButton onPress={help} compact={!isPad} />
          </View>
          <Pressable
            onPress={() => target && playLetterSound(target, soundEnabled)}
            accessibilityRole="button"
            accessibilityLabel={target ? `Water the ${target} flower. Tap to hear it again` : 'Letter Garden'}
            style={styles.ask}
            testID="garden-ask"
          >
            <Ionicons name="water" size={isPad ? 26 : 20} color="#3B9BE0" />
            <Text style={styles.askText}>Water</Text>
            {target && <Animated.Text key={`${gardenId}-${target}`} entering={ZoomIn.springify()} style={styles.askLetter}>{target}</Animated.Text>}
            <Ionicons name="volume-high" size={isPad ? 24 : 18} color="#3F8F4A" />
          </Pressable>
          <ScoreBadge
            value={gardenIndex * potsPerGarden + bloomed.length}
            total={GARDENS_PER_ROUND * potsPerGarden}
            compact={!isPad}
            label="flowers grown"
          />
        </View>

        <View style={styles.stage} onLayout={e => setStage({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
          <View style={styles.fence}>
            {Array.from({ length: 22 }, (_, i) => <View key={i} style={styles.picket} />)}
          </View>
          {sw > 0 && garden && garden.pots.map((letter, i) => (
            <Pot
              key={`${gardenId}-${letter}`}
              letter={letter}
              index={i}
              x={potX(i)}
              top={potTop}
              width={potW}
              height={potH}
              stemMax={stemMax}
              growMs={growMs}
              holding={holding === letter}
              bloomed={bloomed.includes(letter)}
              shake={shakes[letter] ?? 0}
              onPressIn={() => pressIn(letter)}
              onPressOut={pressOut}
              onGrown={() => grown(letter)}
            />
          ))}
          {sw > 0 && targetIndex >= 0 && (
            <GuideHand
              from={{ x: potX(targetIndex) + potW / 2, y: potTop + potH * 0.45 }}
              visible={guide.show && !holding && !banner && !busy.current}
            />
          )}
          {sw > 0 && holding && (
            <Text style={styles.holdHint} pointerEvents="none">Keep holding…</Text>
          )}
        </View>
      </SafeAreaView>
      <TodayLetterBadge letter={target} />
      <WinCelebration title={banner} subtitle="Your garden is blooming!" color="#3F8F4A" />
    </LinearGradient>
  );
};

const Pot: React.FC<{
  letter: string; index: number; x: number; top: number; width: number; height: number; stemMax: number;
  growMs: number; holding: boolean; bloomed: boolean; shake: number;
  onPressIn: () => void; onPressOut: () => void; onGrown: () => void;
}> = ({ letter, index, x, top, width, height, stemMax, growMs, holding, bloomed, shake, onPressIn, onPressOut, onGrown }) => {
  const growth = useSharedValue(0.08);
  const wobble = useSharedValue(0);
  const bloom = useSharedValue(0);

  useEffect(() => {
    if (bloomed) {
      growth.value = withTiming(1, { duration: 200 });
      bloom.value = withSpring(1, { damping: 8 });
      return;
    }
    if (holding) {
      const remaining = Math.max(150, (1 - growth.value) * growMs);
      growth.value = withTiming(1, { duration: remaining, easing: Easing.linear }, finished => {
        if (finished) runOnJS(onGrown)();
      });
    } else {
      cancelAnimation(growth);
    }
  // onGrown changes every render; only holding/bloomed should restart the growth.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bloomed, growMs, holding]);

  useEffect(() => {
    if (!shake) return;
    wobble.value = withSequence(withTiming(-8, { duration: 70 }), withTiming(8, { duration: 90 }), withTiming(-5, { duration: 80 }), withTiming(0, { duration: 70 }));
  }, [shake, wobble]);

  const potStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${wobble.value}deg` }] }));
  const stemStyle = useAnimatedStyle(() => ({ height: growth.value * stemMax }));
  const leafStyle = useAnimatedStyle(() => ({ opacity: interpolate(growth.value, [0.25, 0.45], [0, 1], 'clamp') }));
  const budStyle = useAnimatedStyle(() => ({
    opacity: interpolate(growth.value, [0.6, 0.8], [0, 1], 'clamp') * (1 - bloom.value),
    transform: [{ scale: interpolate(growth.value, [0.6, 1], [0.4, 1], 'clamp') }],
  }));
  const flowerStyle = useAnimatedStyle(() => ({ opacity: bloom.value, transform: [{ scale: 0.3 + bloom.value * 0.7 }] }));

  const flower = Math.round(width * 0.95);
  const petal = Math.round(flower * 0.36);
  const color = PETALS[index % PETALS.length];
  const stemW = Math.max(6, Math.round(width * 0.07));

  return (
    <Animated.View style={[styles.potWrap, { left: x, top: top - stemMax - flower * 0.5, width, height: height + stemMax + flower * 0.5 }, potStyle]}>
      <Pressable
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        disabled={bloomed}
        accessibilityRole="button"
        accessibilityLabel={bloomed ? `${letter} flower, all grown` : `Pot ${letter}. Press and hold to water`}
        testID={`garden-pot-${letter}`}
        style={StyleSheet.absoluteFill}
      >
        {/* stem grows up from the soil */}
        <Animated.View style={[styles.stem, { width: stemW, left: width / 2 - stemW / 2, bottom: height * 0.8, borderRadius: stemW / 2 }, stemStyle]}>
          <Animated.View style={[styles.leaf, { left: stemW, top: '45%', width: width * 0.26, height: width * 0.13 }, leafStyle]} />
          <Animated.View style={[styles.leaf, styles.leafLeft, { right: stemW, top: '62%', width: width * 0.26, height: width * 0.13 }, leafStyle]} />
          <Animated.View style={[styles.bud, { width: width * 0.28, height: width * 0.32, left: stemW / 2 - width * 0.14, top: -width * 0.26, backgroundColor: color }, budStyle]} />
        </Animated.View>

        {/* the bloom: petals around the letter's picture */}
        <Animated.View pointerEvents="none" style={[styles.flower, { width: flower, height: flower, left: (width - flower) / 2, top: 0 }, flowerStyle]}>
          {Array.from({ length: 8 }, (_, p) => {
            const a = (p / 8) * Math.PI * 2;
            return (
              <View key={p} style={[styles.petal, {
                width: petal, height: petal, borderRadius: petal / 2, backgroundColor: color,
                left: flower / 2 - petal / 2 + Math.cos(a) * flower * 0.32,
                top: flower / 2 - petal / 2 + Math.sin(a) * flower * 0.32,
              }]} />
            );
          })}
          <View style={[styles.flowerHeart, { width: flower * 0.56, height: flower * 0.56, borderRadius: flower * 0.28 }]}>
            <Image source={LETTER_IMAGES[letter]} style={{ width: flower * 0.44, height: flower * 0.44 }} resizeMode="contain" />
          </View>
        </Animated.View>

        {/* the pot */}
        <View style={[styles.potRim, { bottom: height * 0.72, height: height * 0.24, borderRadius: height * 0.08 }]} />
        <View style={[styles.potBody, { height: height * 0.76, left: width * 0.08, right: width * 0.08, borderBottomLeftRadius: width * 0.16, borderBottomRightRadius: width * 0.16 }]}>
          <View style={[styles.tag, { width: height * 0.5, height: height * 0.42, borderRadius: height * 0.1 }]}>
            <Text style={[styles.tagLetter, { fontSize: height * 0.34, lineHeight: height * 0.4 }]}>{letter}</Text>
          </View>
        </View>
      </Pressable>
      {holding && <WateringCan width={width} top={Math.max(0, stemMax * 0.2)} />}
    </Animated.View>
  );
};

const WateringCan: React.FC<{ width: number; top: number }> = ({ width, top }) => {
  const drop = useSharedValue(0);
  useEffect(() => {
    drop.value = withRepeat(withTiming(1, { duration: 520, easing: Easing.in(Easing.quad) }), -1);
  }, [drop]);
  const drops = useAnimatedStyle(() => ({ opacity: 1 - drop.value * 0.6, transform: [{ translateY: drop.value * width * 0.7 }] }));
  const w = width * 0.62;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: width * 0.38, top, width: w, height: w }}>
      <View style={[styles.canBody, { width: w * 0.62, height: w * 0.46, borderRadius: w * 0.12, left: w * 0.3, top: w * 0.1 }]} />
      <View style={[styles.canSpout, { width: w * 0.42, height: w * 0.08, left: w * 0.0, top: w * 0.34, transform: [{ rotate: '28deg' }] }]} />
      <View style={[styles.canHandle, { width: w * 0.3, height: w * 0.26, borderRadius: w * 0.15, left: w * 0.48, top: -w * 0.08 }]} />
      <Animated.View style={[{ position: 'absolute', left: -w * 0.02, top: w * 0.46 }, drops]}>
        {[0, 1, 2].map(i => (
          <View key={i} style={[styles.drop, { left: i * w * 0.1, top: (i % 2) * w * 0.1, width: w * 0.07, height: w * 0.1, borderRadius: w * 0.05 }]} />
        ))}
      </Animated.View>
    </View>
  );
};

const Sun: React.FC = () => {
  const spin = useSharedValue(0);
  useEffect(() => {
    spin.value = withDelay(300, withRepeat(withTiming(360, { duration: 30000, easing: Easing.linear }), -1));
  }, [spin]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));
  return (
    <View pointerEvents="none" style={styles.sunWrap}>
      <Animated.View style={[StyleSheet.absoluteFill, style]}>
        {Array.from({ length: 10 }, (_, i) => (
          <View key={i} style={[styles.ray, { transform: [{ rotate: `${i * 36}deg` }, { translateY: -58 }] }]} />
        ))}
      </Animated.View>
      <View style={styles.sun} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 6, gap: 12, zIndex: 5 },
  headerSide: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ask: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFFFFF', borderRadius: 22,
    paddingHorizontal: 16, paddingVertical: isPad ? 6 : 2, borderWidth: 3, borderColor: '#BFE6A8',
  },
  askText: { fontSize: isPad ? 22 : 16, fontWeight: '900', color: '#3F8F4A' },
  askLetter: { fontSize: isPad ? 44 : 30, fontWeight: '900', color: '#2F7A3B' },
  stage: { flex: 1 },
  hill: { position: 'absolute', width: 620, height: 420, borderRadius: 310 },
  fence: { position: 'absolute', left: 0, right: 0, bottom: '22%', height: 46, flexDirection: 'row', justifyContent: 'space-around', opacity: 0.85 },
  picket: { width: 14, height: 46, backgroundColor: '#FFFFFF', borderTopLeftRadius: 7, borderTopRightRadius: 7 },
  potWrap: { position: 'absolute' },
  potRim: { position: 'absolute', left: 0, right: 0, backgroundColor: '#E07A4F', borderWidth: 3, borderColor: '#B4532E', zIndex: 2 },
  potBody: {
    position: 'absolute', bottom: 0, backgroundColor: '#F08A5D', borderWidth: 3, borderTopWidth: 0, borderColor: '#B4532E',
    alignItems: 'center', justifyContent: 'center',
  },
  tag: { backgroundColor: '#FFF8EC', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#E9C7A6', marginTop: 6 },
  tagLetter: { fontWeight: '900', color: '#3F8F4A' },
  stem: { position: 'absolute', backgroundColor: '#4FAE5A' },
  leaf: { position: 'absolute', backgroundColor: '#67C66F', borderTopRightRadius: 40, borderBottomLeftRadius: 40 },
  leafLeft: { borderTopRightRadius: 0, borderBottomLeftRadius: 0, borderTopLeftRadius: 40, borderBottomRightRadius: 40 },
  bud: { position: 'absolute', borderRadius: 40 },
  flower: { position: 'absolute', zIndex: 3 },
  petal: { position: 'absolute', borderWidth: 2, borderColor: 'rgba(255,255,255,0.7)' },
  flowerHeart: {
    position: 'absolute', alignSelf: 'center', top: '22%', backgroundColor: '#FFF6C9', alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: '#FFD54A',
  },
  holdHint: {
    position: 'absolute', alignSelf: 'center', top: 8, fontSize: isPad ? 22 : 16, fontWeight: '900', color: '#2F7A3B',
    backgroundColor: 'rgba(255,255,255,0.85)', paddingHorizontal: 14, paddingVertical: 4, borderRadius: 16, overflow: 'hidden',
  },
  canBody: { position: 'absolute', backgroundColor: '#5CB8F0', borderWidth: 3, borderColor: '#2F86C2' },
  canSpout: { position: 'absolute', backgroundColor: '#5CB8F0', borderWidth: 2, borderColor: '#2F86C2', borderRadius: 4 },
  canHandle: { position: 'absolute', borderWidth: 5, borderColor: '#2F86C2', backgroundColor: 'transparent' },
  drop: { position: 'absolute', backgroundColor: '#7CCBFF' },
  sunWrap: { position: 'absolute', top: 60, right: 70, width: 90, height: 90, alignItems: 'center', justifyContent: 'center' },
  sun: { width: 76, height: 76, borderRadius: 38, backgroundColor: '#FFD54A', borderWidth: 4, borderColor: '#FFB13D' },
  ray: { position: 'absolute', left: 41, top: 33, width: 8, height: 24, borderRadius: 4, backgroundColor: '#FFE38A' },
});
