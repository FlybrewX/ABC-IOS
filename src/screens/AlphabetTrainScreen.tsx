import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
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
  const coupler = Math.max(6, sw * 0.012);
  const carW = Math.floor(Math.min((sw * 0.9) / (cars + 1.35) - coupler, sh * 0.34, isPad ? 170 : 120));
  const carH = Math.floor(carW * 0.86);
  const engineW = Math.floor(carW * 1.35);
  const trainW = cars * (carW + coupler) + engineW;
  const trainX = (sw - trainW) / 2;
  const trackY = sh * 0.56;
  const wheel = Math.floor(carW * 0.24);
  const carTop = trackY - carH - wheel * 0.55;
  const carX = (i: number) => trainX + i * (carW + coupler);
  const block = Math.floor(Math.min(carW * 0.9, sh * 0.25, isPad ? 140 : 96));
  const choices = round?.choices ?? [];
  const blockGap = block * 0.35;
  const blocksW = choices.length * block + (choices.length - 1) * blockGap;
  const blockY = Math.min(sh - block - 8, trackY + (sh - trackY - block) / 2 + 6);
  const blockX = (i: number) => (sw - blocksW) / 2 + i * (block + blockGap);
  const gapCenter = (i: number) => ({ x: carX(i) + carW / 2, y: carTop + carH / 2 });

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
    <LinearGradient colors={['#CFEFFF', '#FFF6E2']} style={styles.container}>
      <View style={[styles.sun]} />
      <View style={[styles.hill, { left: -120, bottom: -160, backgroundColor: '#BDE8B0' }]} />
      <View style={[styles.hill, { right: -160, bottom: -190, backgroundColor: '#A9DE9C' }]} />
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
              {/* track */}
              <View style={[styles.rail, { top: trackY + wheel * 0.45, height: Math.max(5, wheel * 0.22) }]} />
              <View style={[styles.sleepers, { top: trackY + wheel * 0.45 + Math.max(5, wheel * 0.22) }]}>
                {Array.from({ length: Math.ceil(sw / 36) }, (_, i) => <View key={i} style={styles.sleeper} />)}
              </View>

              <Animated.View style={[StyleSheet.absoluteFill, trainStyle]} pointerEvents="none">
                {round.cars.map((letter, i) => {
                  const isGap = round.gaps.includes(i) && !filled.includes(i);
                  const color = CAR_COLORS[(letter.charCodeAt(0) - 65) % CAR_COLORS.length];
                  return (
                    <View key={`${roundId}-${i}`} style={{
                      position: 'absolute', left: carX(i), top: carTop, width: carW, height: carH + wheel * 0.55,
                      transform: reading === i ? [{ translateY: -carH * 0.12 }, { scale: 1.1 }] : undefined,
                    }}>
                      <View style={[styles.car, { height: carH, backgroundColor: color, borderRadius: carW * 0.14 }]}>
                        <View style={[styles.window, isGap && styles.gapWindow, isGap && hintGap === i && styles.hintWindow, { borderRadius: carW * 0.1 }]}>
                          {isGap ? (
                            <Text style={[styles.gapMark, { fontSize: carH * 0.42 }]}>?</Text>
                          ) : (
                            <Animated.Text entering={round.gaps.includes(i) ? ZoomIn.springify() : undefined} style={[styles.carLetter, { fontSize: carH * 0.5, color }]}>
                              {round.small ? letter.toLowerCase() : letter}
                            </Animated.Text>
                          )}
                        </View>
                      </View>
                      <Wheels size={wheel} width={carW} top={carH - wheel * 0.45} />
                      {i > 0 && <View style={[styles.coupler, { left: -coupler - 2, width: coupler + 4, top: carH * 0.62 }]} />}
                    </View>
                  );
                })}
                <Engine x={carX(cars)} top={trackY - carH * 1.18 - wheel * 0.55} width={engineW} height={carH * 1.18} wheel={wheel} coupler={coupler} />
              </Animated.View>

              {choices.map((letter, i) => {
                if (usedLetters.includes(letter)) return null;
                const [face, edge] = tileColors(letter);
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
                    <Animated.View entering={FadeIn.delay(900)} style={[styles.block, { backgroundColor: face, borderColor: edge, borderRadius: block * 0.22 }]}>
                      <Text style={[styles.blockText, { fontSize: block * 0.56 }]}>{round.small ? letter.toLowerCase() : letter}</Text>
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
    </LinearGradient>
  );
};

const Wheels: React.FC<{ size: number; width: number; top: number }> = ({ size, width, top }) => (
  <>
    {[0.24, 0.76].map(at => (
      <View key={at} style={[styles.wheel, { left: width * at - size / 2, top, width: size, height: size, borderRadius: size / 2 }]}>
        <View style={{ width: size * 0.36, height: size * 0.36, borderRadius: size * 0.18, backgroundColor: '#C9CED6' }} />
      </View>
    ))}
  </>
);

const Engine: React.FC<{ x: number; top: number; width: number; height: number; wheel: number; coupler: number }> = ({ x, top, width, height, wheel, coupler }) => {
  const puff = useSharedValue(0);
  useEffect(() => {
    puff.value = withRepeat(withSequence(withTiming(1, { duration: 1100 }), withDelay(100, withTiming(0, { duration: 0 }))), -1);
  }, [puff]);
  const smoke = useAnimatedStyle(() => ({
    opacity: 0.9 - puff.value * 0.9,
    transform: [{ translateY: -puff.value * height * 0.5 }, { translateX: -puff.value * width * 0.15 }, { scale: 0.6 + puff.value * 0.9 }],
  }));
  const r = width * 0.1;
  return (
    <View style={{ position: 'absolute', left: x, top, width, height: height + wheel * 0.55 }}>
      {/* cab at the back (left), boiler at the front (right) */}
      <View style={[styles.engineCab, { left: 0, top: 0, width: width * 0.46, height, borderTopLeftRadius: r, borderTopRightRadius: r, borderBottomLeftRadius: r }]}>
        <View style={[styles.cabWindow, { width: width * 0.24, height: height * 0.3, borderRadius: r * 0.6, marginTop: height * 0.14 }]} />
        <View style={[styles.cabRoof, { width: width * 0.56, height: height * 0.12, borderRadius: r * 0.6, top: -height * 0.06, left: -width * 0.05 }]} />
      </View>
      <View style={[styles.boiler, { left: width * 0.42, top: height * 0.36, width: width * 0.58, height: height * 0.64, borderTopRightRadius: height * 0.32, borderBottomRightRadius: r }]}>
        <View style={[styles.lamp, { width: height * 0.16, height: height * 0.16, borderRadius: height * 0.08 }]} />
      </View>
      <View style={[styles.chimney, { left: width * 0.72, top: height * 0.1, width: width * 0.14, height: height * 0.3, borderTopLeftRadius: 4, borderTopRightRadius: 4 }]} />
      <Animated.View style={[styles.smoke, { left: width * 0.7, top: -height * 0.05, width: width * 0.2, height: width * 0.2, borderRadius: width * 0.1 }, smoke]} />
      <Wheels size={wheel * 1.15} width={width} top={height - wheel * 0.5} />
      <View style={[styles.coupler, { left: -coupler - 2, width: coupler + 4, top: height * 0.7 }]} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  safe: { flex: 1 },
  sun: { position: 'absolute', top: 40, right: 70, width: 90, height: 90, borderRadius: 45, backgroundColor: '#FFE27A', opacity: 0.8 },
  hill: { position: 'absolute', width: 520, height: 380, borderRadius: 260 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 6, gap: 12 },
  headerSide: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  titleRow: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  title: { fontSize: isPad ? 32 : 22, fontWeight: '900', color: '#2D4B5E' },
  levelChip: { backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 2, borderColor: '#D3E9F2' },
  levelText: { fontSize: isPad ? 16 : 12, fontWeight: '900', color: '#3D86A8' },
  stage: { flex: 1 },
  rail: { position: 'absolute', left: 0, right: 0, backgroundColor: '#8A6B55', borderRadius: 3 },
  sleepers: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6 },
  sleeper: { width: 18, height: 6, borderRadius: 2, backgroundColor: '#B89474' },
  car: {
    alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderBottomWidth: 6,
    borderColor: 'rgba(0,0,0,0.18)', padding: 6,
  },
  window: { flex: 1, alignSelf: 'stretch', backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  hintWindow: { backgroundColor: '#FFF4B8', borderColor: '#FFC93D', borderStyle: 'solid', borderWidth: 4 },
  gapWindow: { backgroundColor: 'rgba(255,255,255,0.55)', borderWidth: 3, borderStyle: 'dashed', borderColor: '#FFFFFF' },
  gapMark: { fontWeight: '900', color: '#FFFFFF' },
  carLetter: { fontWeight: '900' },
  wheel: { position: 'absolute', backgroundColor: '#3E4453', borderWidth: 3, borderColor: '#262A35', alignItems: 'center', justifyContent: 'center' },
  coupler: { position: 'absolute', height: 6, borderRadius: 3, backgroundColor: '#5B5F6B' },
  engineCab: { position: 'absolute', backgroundColor: '#E8484F', alignItems: 'center', borderWidth: 3, borderColor: '#B8323A' },
  cabWindow: { backgroundColor: '#CFEFFF', borderWidth: 3, borderColor: '#FFFFFF' },
  cabRoof: { position: 'absolute', backgroundColor: '#3E4453' },
  boiler: { position: 'absolute', backgroundColor: '#3FA0E8', borderWidth: 3, borderColor: '#2A7DBF', alignItems: 'flex-end', justifyContent: 'center', paddingRight: 6 },
  lamp: { backgroundColor: '#FFE27A', borderWidth: 2, borderColor: '#E0B93A' },
  chimney: { position: 'absolute', backgroundColor: '#3E4453' },
  smoke: { position: 'absolute', backgroundColor: '#FFFFFF' },
  block: {
    flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 0, borderBottomWidth: 6,
    shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.15, shadowRadius: 4, elevation: 4,
  },
  blockText: {
    fontWeight: '900', color: '#FFFFFF',
    textShadowColor: 'rgba(0,0,0,0.25)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 3,
  },
});
