import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, ImageSourcePropType, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { BaseScreenProps } from '../navigation/types';
import { playCheer } from '../audio/praise';
import { TodayLetterBadge, todaysLetter } from '../components/TodayLetterBadge';
import { GameBackButton, ScoreBadge } from '../components/GameChrome';
import { GuideHand, HelpButton, useGuide } from '../components/GameGuide';
import { WinCelebration } from '../components/WinCelebration';
import { DragTile } from '../components/DragTile';
import { tileColors } from '../components/DraggableLetter';
import { levelFromWins, TRAIN_MAX_LEVEL, trainRound, TrainRound, TRAINS_PER_ROUND } from '../data/funModes';
import { playLetterSound, playSparkleSound } from '../audio/audio';
import { celebrateWin, recordLetter } from '../storage/progress';
import { useGameSession } from '../utils/useGameSession';
import { isPad } from '../utils/device';

const CAR_COLORS = ['#FF6B7F', '#4FA8FF', '#FFB13D', '#3FCB8E', '#A07CFF', '#FF8A4C'];
// Painted cars in the same order as CAR_COLORS (the colour is used for the letter).
const CAR_SPRITES: ImageSourcePropType[] = [
  require('../../assets/images/train/train-car-red.png'),
  require('../../assets/images/train/train-car-blue.png'),
  require('../../assets/images/train/train-car-orange.png'),
  require('../../assets/images/train/train-car-green.png'),
  require('../../assets/images/train/train-car-purple.png'),
  require('../../assets/images/train/train-car-coral.png'),
];
const COUNTRY = require('../../assets/images/train/train-country.jpg');
const ENGINE = require('../../assets/images/train/train-engine.png');
const SMOKE = require('../../assets/images/train/train-smoke.png');
const TRACK = require('../../assets/images/train/train-track.png');
const BLOCK = require('../../assets/images/train/train-block.png');
// Sprite geometry, as fractions of each image (measured from the art).
const CAR_STEP = 0.97; // cars overlap a little so the coupling hooks meet
const ENGINE_W = 1.25; // engine canvas is 1280 wide where a car is 1024
const ENGINE_ASPECT = 1088 / 1280;
const WHEEL_BOTTOM = 0.97;
const WINDOW = { left: 0.15, top: 0.12, width: 0.64, height: 0.54 };
const TRACK_ASPECT = 1024 / 160;
const RAIL_TOP = 0.25;

export const AlphabetTrainScreen: React.FC<BaseScreenProps<'AlphabetTrain'>> = ({ navigation }) => {
  const { soundEnabled, wins, ready, isFocused, playIntro } = useGameSession('train', 'train');
  const guide = useGuide();
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const [level, setLevel] = useState(1);
  const [done, setDone] = useState(0);
  const [round, setRound] = useState<TrainRound | null>(null);
  const [roundId, setRoundId] = useState(0);
  const [filled, setFilled] = useState<number[]>([]);
  const [flying, setFlying] = useState<{ letter: string; to: { x: number; y: number } } | null>(null);
  const [shakes, setShakes] = useState<Record<string, number>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const drive = useSharedValue(0);
  const busy = useRef(false);
  const [reading, setReading] = useState<number | null>(null);
  const [hintGap, setHintGap] = useState<number | null>(null);
  const filledRef = useRef<number[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };

  const { width: sw, height: sh } = stage;

  const newTrain = useCallback((lvl: number, enterFrom: number, feature?: string) => {
    busy.current = false;
    filledRef.current = [];
    setFilled([]);
    setFlying(null);
    setShakes({});
    setReading(null);
    setHintGap(null);
    setRound(trainRound(lvl, Math.random, feature));
    setRoundId(id => id + 1);
    drive.value = -enterFrom;
    drive.value = withTiming(0, { duration: 1200, easing: Easing.out(Easing.cubic) });
  }, [drive]);

  useEffect(() => {
    if (!ready || !isFocused || sw === 0) return;
    const start = levelFromWins(wins, TRAIN_MAX_LEVEL);
    setLevel(start);
    setDone(0);
    newTrain(start, sw, todaysLetter());
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  // Start once the stage is measured; later size changes only re-lay out.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFocused, newTrain, ready, wins, sw > 0]);

  // ---- layout ----
  const cars = round?.cars.length ?? 4;
  // carW is the size of one square car sprite; trackY is the top of the rail.
  const carW = Math.floor(Math.min((sw * 0.94) / (cars * CAR_STEP + ENGINE_W), sh * 0.44, isPad ? 210 : 140));
  const carH = carW * (WINDOW.top + WINDOW.height);
  const trainW = cars * carW * CAR_STEP + carW * ENGINE_W;
  const trainX = (sw - trainW) / 2;
  const trackY = Math.round(sh * 0.52);
  const trackH = Math.max(22, Math.round(carW * 0.3));
  const carTop = trackY - carW * WHEEL_BOTTOM;
  const carX = (i: number) => trainX + i * carW * CAR_STEP;
  const block = Math.floor(Math.min(carW * 0.85, sh * 0.27, isPad ? 140 : 96));
  const choices = round?.choices ?? [];
  const blockGap = block * 0.35;
  const blocksW = choices.length * block + (choices.length - 1) * blockGap;
  const trackBottom = trackY + trackH * (0.8 - RAIL_TOP);
  const blockY = Math.min(sh - block - 6, trackBottom + (sh - trackBottom - block) / 2);
  const blockX = (i: number) => (sw - blocksW) / 2 + i * (block + blockGap);
  const gapCenter = (i: number) => ({
    x: carX(i) + carW * (WINDOW.left + WINDOW.width / 2),
    y: carTop + carW * (WINDOW.top + WINDOW.height / 2),
  });

  const usedLetters = round ? filled.map(i => round.cars[i]) : [];
  const openGaps = round ? round.gaps.filter(g => !filled.includes(g)) : [];

  const finishTrain = useCallback(() => {
    if (!round) return;
    busy.current = true;
    playSparkleSound(soundEnabled);
    // Read the whole train aloud, then it drives away.
    round.cars.forEach((letter, i) => later(() => {
      setReading(i);
      playLetterSound(letter, soundEnabled);
    }, 400 + i * 560));
    const readTime = 400 + round.cars.length * 560;
    later(() => {
      setReading(null);
      drive.value = withTiming(sw * 1.2, { duration: 1300, easing: Easing.in(Easing.cubic) });
      playCheer(soundEnabled, 150);
    }, readTime);
    const nextDone = done + 1;
    later(() => {
      setDone(nextDone);
      if (nextDone >= TRAINS_PER_ROUND) {
        celebrateWin('train');
        const nextLevel = Math.min(level + 1, TRAIN_MAX_LEVEL);
        playSparkleSound(soundEnabled);
        setBanner(nextLevel > level ? `Level ${nextLevel}!` : 'Choo choo! Great job!');
        later(() => {
          setBanner(null);
          setLevel(nextLevel);
          setDone(0);
          newTrain(nextLevel, sw);
        }, 2200);
      } else {
        newTrain(level, sw);
      }
    }, readTime + 1300);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, drive, level, newTrain, round, soundEnabled, sw]);

  const fill = useCallback((gapIndex: number) => {
    if (!round) return;
    const letter = round.cars[gapIndex];
    recordLetter(letter);
    playLetterSound(letter, soundEnabled);
    setFlying(null);
    const next = [...filledRef.current, gapIndex];
    filledRef.current = next;
    setFilled(next);
    if (next.length === round.gaps.length) {
      busy.current = true;
      later(finishTrain, 600);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finishTrain, round, soundEnabled]);

  const refuse = (letter: string, gap?: number) => {
    setShakes(s => ({ ...s, [letter]: (s[letter] ?? 0) + 1 }));
    playLetterSound('wrong', soundEnabled);
    if (!round) return;
    const target = gap ?? openGaps[0];
    if (target === undefined) return;
    setHintGap(target);
    // Hint: say the letter just before the gap (or just after, for the first car).
    const neighbour = target > 0 ? round.cars[target - 1] : round.cars[target + 1];
    if (neighbour && !openGaps.includes(target > 0 ? target - 1 : target + 1)) later(() => playLetterSound(neighbour, soundEnabled), 650);
    later(() => setHintGap(h => (h === target ? null : h)), 1800);
  };

  const gapFor = (letter: string) => openGaps.find(g => round?.cars[g] === letter);

  const handleDrop = (letter: string) => (cx: number, cy: number) => {
    guide.poke();
    if (busy.current || !round) return false;
    const target = openGaps.find(g => Math.abs(cx - gapCenter(g).x) < carW * 0.75 && Math.abs(cy - gapCenter(g).y) < carH * 0.9);
    if (target === undefined) return false;
    if (round.cars[target] === letter) {
      fill(target);
      return true;
    }
    refuse(letter, target);
    return false;
  };
  const handleTap = (letter: string) => () => {
    guide.poke();
    if (busy.current || flying) return;
    const target = gapFor(letter);
    if (target === undefined) {
      refuse(letter);
      return;
    }
    setFlying({ letter, to: gapCenter(target) });
    later(() => fill(target), 380);
  };

  // The guide drags the block for the first empty car into its gap.
  const guideGap = openGaps[0];
  const guideBlock = guideGap === undefined || !round ? -1 : choices.indexOf(round.cars[guideGap]);
  const handFrom = guideBlock >= 0 ? { x: blockX(guideBlock) + block / 2, y: blockY + block / 2 } : null;
  const handTo = guideGap === undefined ? null : gapCenter(guideGap);
  const help = () => { playIntro(); guide.replay(); };

  const trainStyle = useAnimatedStyle(() => ({ transform: [{ translateX: drive.value }] }));

  return (
    <View style={styles.container}>
      <Image source={COUNTRY} resizeMode="cover" style={styles.fill} />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
        <View style={styles.header}>
          <View style={styles.headerSide}>
            <GameBackButton onPress={() => navigation.goBack()} compact={!isPad} />
            <HelpButton onPress={help} compact={!isPad} />
          </View>
          <View style={styles.titleRow}>
            <Text style={styles.title}>Alphabet Train</Text>
            <View style={styles.levelChip}><Text style={styles.levelText}>Level {level}</Text></View>
          </View>
          <ScoreBadge value={done} total={TRAINS_PER_ROUND} compact={!isPad} label="trains finished" />
        </View>

        <View style={styles.stage} onLayout={e => setStage({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
          {sw > 0 && round && (
            <>
              {/* track: one seamless tile repeated across the screen */}
              <View pointerEvents="none" style={[styles.track, { top: trackY - trackH * RAIL_TOP, height: trackH }]}>
                {Array.from({ length: Math.ceil(sw / (trackH * TRACK_ASPECT)) + 1 }, (_, i) => (
                  <Image key={i} source={TRACK} style={{ width: trackH * TRACK_ASPECT, height: trackH }} resizeMode="stretch" fadeDuration={0} />
                ))}
              </View>

              <Animated.View style={[StyleSheet.absoluteFill, trainStyle]} pointerEvents="none">
                {round.cars.map((letter, i) => {
                  const isGap = round.gaps.includes(i) && !filled.includes(i);
                  const color = CAR_COLORS[(letter.charCodeAt(0) - 65) % CAR_COLORS.length];
                  return (
                    <View key={`${roundId}-${i}`} style={{
                      position: 'absolute', left: carX(i), top: carTop, width: carW, height: carW,
                      transform: reading === i ? [{ translateY: -carW * 0.1 }, { scale: 1.08 }] : undefined,
                    }}>
                      <Image source={CAR_SPRITES[CAR_COLORS.indexOf(color)]} style={styles.fill} resizeMode="contain" fadeDuration={0} />
                      <View style={[styles.window, isGap && styles.gapWindow, isGap && hintGap === i && styles.hintWindow, {
                        left: carW * WINDOW.left, top: carW * WINDOW.top, width: carW * WINDOW.width, height: carW * WINDOW.height,
                        borderRadius: carW * 0.08, borderColor: isGap && hintGap !== i ? color : undefined,
                      }]}>
                        {isGap ? (
                          <Text style={[styles.gapMark, { fontSize: carW * 0.3, color }]}>?</Text>
                        ) : (
                          <Animated.Text entering={round.gaps.includes(i) ? ZoomIn.springify() : undefined} style={[styles.carLetter, { fontSize: carW * 0.36, color }]}>
                            {round.small ? letter.toLowerCase() : letter}
                          </Animated.Text>
                        )}
                      </View>
                    </View>
                  );
                })}
                <Engine x={carX(cars) - carW * 0.02} bottom={trackY} width={carW * ENGINE_W} />
              </Animated.View>

              {choices.map((letter, i) => {
                if (usedLetters.includes(letter)) return null;
                const [, edge] = tileColors(letter);
                return (
                  <DragTile
                    key={`${roundId}-${letter}`}
                    x={blockX(i)}
                    y={blockY}
                    width={block}
                    height={block}
                    onDrop={handleDrop(letter)}
                    onTap={handleTap(letter)}
                    flyTo={flying?.letter === letter ? flying.to : null}
                    shake={shakes[letter]}
                    disabled={!!banner}
                    accessibilityLabel={round.small ? `Small letter ${letter.toLowerCase()}` : `Letter ${letter}`}
                    testID={`train-block-${letter}`}
                  >
                    <Animated.View entering={FadeIn.delay(900)} style={styles.block}>
                      <Image source={BLOCK} style={styles.fill} resizeMode="contain" fadeDuration={0} />
                      <Text style={[styles.blockText, { fontSize: block * 0.56, color: edge, textShadowColor: 'rgba(255,255,255,0.85)' }]}>{round.small ? letter.toLowerCase() : letter}</Text>
                    </Animated.View>
                  </DragTile>
                );
              })}
              <GuideHand from={handFrom} to={handTo} visible={guide.show && !flying && !banner && reading === null && openGaps.length > 0} />
            </>
          )}
        </View>
      </SafeAreaView>
      <TodayLetterBadge letter={round && round.gaps.some(g => round.cars[g] === todaysLetter()) ? todaysLetter() : null} />
      <WinCelebration title={banner} subtitle="All aboard!" color={'#E2553F'} />
    </View>
  );
};

// The painted engine, standing with its wheels on the rail at y = bottom, puffing smoke.
const Engine: React.FC<{ x: number; bottom: number; width: number }> = ({ x, bottom, width }) => {
  const puff = useSharedValue(0);
  useEffect(() => {
    puff.value = withRepeat(withSequence(withTiming(1, { duration: 1300, easing: Easing.out(Easing.quad) }), withDelay(150, withTiming(0, { duration: 0 }))), -1);
  }, [puff]);
  const height = width * ENGINE_ASPECT;
  const smokeSize = width * 0.26;
  const smoke = useAnimatedStyle(() => ({
    opacity: 0.95 - puff.value * 0.95,
    transform: [{ translateY: -puff.value * height * 0.45 }, { translateX: -puff.value * width * 0.18 }, { scale: 0.45 + puff.value * 0.8 }],
  }));
  return (
    <View style={{ position: 'absolute', left: x, top: bottom - height * WHEEL_BOTTOM, width, height }}>
      {/* the chimney top is at about x 68%, y 16% of the engine image */}
      <Animated.Image
        source={SMOKE}
        style={[{ position: 'absolute', left: width * 0.68 - smokeSize / 2, top: height * 0.16 - smokeSize * 0.75, width: smokeSize, height: smokeSize }, smoke]}
        resizeMode="contain"
      />
      <Image source={ENGINE} style={styles.fill} resizeMode="contain" fadeDuration={0} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#BFE6FF' },
  fill: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 6, gap: 12 },
  headerSide: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  titleRow: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  title: {
    fontSize: isPad ? 32 : 22, fontWeight: '900', color: '#2D4B5E',
    textShadowColor: 'rgba(255,255,255,0.9)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 8,
  },
  levelChip: { backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 2, borderColor: '#D3E9F2' },
  levelText: { fontSize: isPad ? 16 : 12, fontWeight: '900', color: '#3D86A8' },
  stage: { flex: 1 },
  track: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', overflow: 'hidden' },
  window: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  gapWindow: { borderWidth: 3, borderStyle: 'dashed', backgroundColor: 'rgba(255,255,255,0.35)' },
  hintWindow: { backgroundColor: '#FFF4B8', borderColor: '#FFC93D', borderStyle: 'solid', borderWidth: 4 },
  gapMark: { fontWeight: '900', opacity: 0.75 },
  carLetter: { fontWeight: '900' },
  block: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  blockText: { fontWeight: '900', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 1 },
});
