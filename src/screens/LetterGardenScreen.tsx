import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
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
// Painted blooms in the same order as PETALS (the colour is used for the bud).
const FLOWERS = [
  require('../../assets/images/garden/garden-flower-pink.png'),
  require('../../assets/images/garden/garden-flower-orange.png'),
  require('../../assets/images/garden/garden-flower-purple.png'),
  require('../../assets/images/garden/garden-flower-red.png'),
  require('../../assets/images/garden/garden-flower-blue.png'),
];
const YARD = require('../../assets/images/garden/garden-yard.jpg');
const POT = require('../../assets/images/garden/garden-pot.png');
const CAN = require('../../assets/images/garden/garden-can.png');
// Art geometry, as fractions of each square image.
const POT_SOIL_Y = 0.14; // the stem grows up from the soil at (50%, 14%)
const POT_TAG = { cx: 0.5, cy: 0.62, w: 0.4, h: 0.3 };
const FLOWER_HEART = 0.56; // blank centre circle, for the picture
const CAN_SPOUT = { x: 0.08, y: 0.62 };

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
  const potH = potW; // the pot art is square
  const stemMax = Math.floor(Math.min(sh * 0.4, potW * 1.45));
  const rowW = count * potW + (count - 1) * gap;
  const potX = (i: number) => (sw - rowW) / 2 + i * (potW + gap);
  const potTop = sh - potH - Math.max(6, sh * 0.04);
  const targetIndex = garden && target ? garden.pots.indexOf(target) : -1;
  const help = () => { playIntro(); guide.replay(); };

  return (
    <View style={styles.container}>
      <Image source={YARD} resizeMode="cover" style={styles.fill} />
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
              from={{ x: potX(targetIndex) + potW * POT_TAG.cx, y: potTop + potH * POT_TAG.cy }}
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
    </View>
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

  // Everything in this box is measured from its top: the bloom's centre, then the stem,
  // then the soil, then the pot image.
  const flower = Math.round(width * 0.95);
  const bloomY = flower / 2;
  const soilY = bloomY + stemMax;
  const potY = soilY - height * POT_SOIL_Y;
  const boxH = potY + height;

  const potStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${wobble.value}deg` }] }));
  const stemStyle = useAnimatedStyle(() => ({ height: growth.value * stemMax }));
  const leafStyle = useAnimatedStyle(() => ({ opacity: interpolate(growth.value, [0.25, 0.45], [0, 1], 'clamp') }));
  const budStyle = useAnimatedStyle(() => ({
    opacity: interpolate(growth.value, [0.6, 0.8], [0, 1], 'clamp') * (1 - bloom.value),
    transform: [{ scale: interpolate(growth.value, [0.6, 1], [0.4, 1], 'clamp') }],
  }));
  const flowerStyle = useAnimatedStyle(() => ({ opacity: bloom.value, transform: [{ scale: 0.3 + bloom.value * 0.7 }] }));

  const color = PETALS[index % PETALS.length];
  const stemW = Math.max(6, Math.round(width * 0.07));
  const tag = { left: width * (POT_TAG.cx - POT_TAG.w / 2), top: potY + height * (POT_TAG.cy - POT_TAG.h / 2), width: width * POT_TAG.w, height: height * POT_TAG.h };
  const heart = flower * FLOWER_HEART;

  return (
    <Animated.View style={[styles.potWrap, { left: x, top: top - potY, width, height: boxH }, potStyle]}>
      <Pressable
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        disabled={bloomed}
        accessibilityRole="button"
        accessibilityLabel={bloomed ? `${letter} flower, all grown` : `Pot ${letter}. Press and hold to water`}
        testID={`garden-pot-${letter}`}
        style={styles.fill}
      >
        {/* stem grows up from the soil */}
        <Animated.View style={[styles.stem, { width: stemW, left: width / 2 - stemW / 2, bottom: boxH - soilY, borderRadius: stemW / 2 }, stemStyle]}>
          <Animated.View style={[styles.leaf, { left: stemW, top: '45%', width: width * 0.26, height: width * 0.13 }, leafStyle]} />
          <Animated.View style={[styles.leaf, styles.leafLeft, { right: stemW, top: '62%', width: width * 0.26, height: width * 0.13 }, leafStyle]} />
          <Animated.View style={[styles.bud, { width: width * 0.28, height: width * 0.32, left: stemW / 2 - width * 0.14, top: -width * 0.26, backgroundColor: color }, budStyle]} />
        </Animated.View>

        {/* the pot, its label, then the bloom on top */}
        <Image source={POT} style={{ position: 'absolute', left: 0, top: potY, width, height }} resizeMode="contain" fadeDuration={0} />
        <View pointerEvents="none" style={[styles.tag, tag]}>
          <Text style={[styles.tagLetter, { fontSize: tag.height * 0.72, lineHeight: tag.height * 0.9 }]}>{letter}</Text>
        </View>
        <Animated.View pointerEvents="none" style={[styles.flower, { width: flower, height: flower, left: (width - flower) / 2, top: bloomY - flower / 2 }, flowerStyle]}>
          <Image source={FLOWERS[index % FLOWERS.length]} style={styles.fill} resizeMode="contain" fadeDuration={0} />
          <Image source={LETTER_IMAGES[letter]} style={{ width: heart * 0.8, height: heart * 0.8 }} resizeMode="contain" />
        </Animated.View>
      </Pressable>
      {holding && <WateringCan size={width * 0.8} spoutX={width * 0.56} spoutY={soilY - stemMax * 0.55} fall={stemMax * 0.5} />}
    </Animated.View>
  );
};

// The painted can, placed so its spout tip sits at (spoutX, spoutY); drops fall from the tip.
const WateringCan: React.FC<{ size: number; spoutX: number; spoutY: number; fall: number }> = ({ size, spoutX, spoutY, fall }) => {
  const drop = useSharedValue(0);
  const tilt = useSharedValue(0);
  useEffect(() => {
    drop.value = withRepeat(withTiming(1, { duration: 520, easing: Easing.in(Easing.quad) }), -1);
    tilt.value = withRepeat(withSequence(withTiming(-4, { duration: 500 }), withTiming(2, { duration: 500 })), -1, true);
  }, [drop, tilt]);
  const drops = useAnimatedStyle(() => ({ opacity: 1 - drop.value * 0.7, transform: [{ translateY: drop.value * fall }] }));
  const canStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${tilt.value}deg` }] }));
  const d = Math.max(5, size * 0.06);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[{ position: 'absolute', left: spoutX - d, top: spoutY }, drops]}>
        {[0, 1, 2].map(i => (
          <View key={i} style={[styles.drop, { left: i * d * 0.9, top: (i % 2) * d * 1.2, width: d, height: d * 1.4, borderRadius: d / 2 }]} />
        ))}
      </Animated.View>
      <Animated.Image
        source={CAN}
        style={[{ position: 'absolute', left: spoutX - size * CAN_SPOUT.x, top: spoutY - size * CAN_SPOUT.y, width: size, height: size }, canStyle]}
        resizeMode="contain"
        entering={ZoomIn.duration(200)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#CDEFFF' },
  fill: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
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
  potWrap: { position: 'absolute' },

  tag: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  tagLetter: { fontWeight: '900', color: '#3F8F4A' },
  flower: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  stem: { position: 'absolute', backgroundColor: '#4FAE5A' },
  leaf: { position: 'absolute', backgroundColor: '#67C66F', borderTopRightRadius: 40, borderBottomLeftRadius: 40 },
  leafLeft: { borderTopRightRadius: 0, borderBottomLeftRadius: 0, borderTopLeftRadius: 40, borderBottomRightRadius: 40 },
  bud: { position: 'absolute', borderRadius: 40 },

  holdHint: {
    position: 'absolute', alignSelf: 'center', top: 8, fontSize: isPad ? 22 : 16, fontWeight: '900', color: '#2F7A3B',
    backgroundColor: 'rgba(255,255,255,0.85)', paddingHorizontal: 14, paddingVertical: 4, borderRadius: 16, overflow: 'hidden',
  },
  drop: { position: 'absolute', backgroundColor: '#7CCBFF' },
});
