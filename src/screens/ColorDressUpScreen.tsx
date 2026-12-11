import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, runOnJS, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { DressUpCharacter, DressUpItemArt } from '../components/DressUpArt';
import { DressUpSetup } from '../components/DressUpSetup';
import { createDressUpRounds, getDressUpItems, DressUpCharacterId, DressUpColor, DressUpItem, DressUpOutfit } from '../data/dressUpColors';
import { playBackgroundMusic, playFeedbackSound, playSparkleSound, stopAlphabetSong, stopSound } from '../audio/audio';
import { getDressUpPraise, playDressUpCompletion, playDressUpPraise, playDressUpPrompt, playDressUpSelection, stopDressUpPrompt } from '../audio/dressUpVoice';
import { AppSettings, loadSettings } from '../storage/settings';
import { BaseScreenProps } from '../navigation/types';
import { startDressUpCelebration } from '../utils/dressUpCelebration';
import { celebrateWin } from '../storage/progress';
import { GameBackButton, ScoreBadge } from '../components/GameChrome';
import { GuideHand, HelpButton, useGuide } from '../components/GameGuide';

const CLOSET_ROOM = require('../../assets/images/dressup/closet-room.jpg');
const CLOSET_WALLPAPER = require('../../assets/images/dressup/closet-wallpaper.jpg');

type Phase = 'choosing' | 'dressed' | 'complete';

type DraggableClothingProps = {
  item: DressUpItem;
  character: DressUpCharacterId;
  color: DressUpColor;
  size: number;
  disabled: boolean;
  isWorn: boolean;
  isWrong: boolean;
  onDragStart: () => void;
  onDragFinish: () => void;
  onDrop: (color: DressUpColor, x: number, y: number) => void;
  onAccessibleChoose: (color: DressUpColor) => void;
  /** The guide's finger drags this piece toward the friend, in this direction. */
  hand?: { dx: number; dy: number } | null;
};

const DraggableClothing = React.memo<DraggableClothingProps>(({
  item, character, color, size, disabled, isWorn, isWrong, onDragStart, onDragFinish, onDrop, onAccessibleChoose, hand,
}) => {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const dragging = useSharedValue(false);

  // Drag hints redraw the parent. Keep the active gesture attached throughout
  // those renders so a move cannot lose its release/finalize events.
  const pan = React.useMemo(() => Gesture.Pan()
    .enabled(!disabled)
    .minDistance(5)
    .onStart(() => {
      dragging.value = true;
      runOnJS(onDragStart)();
    })
    .onUpdate(event => {
      x.value = event.translationX;
      y.value = event.translationY;
    })
    .onEnd(event => runOnJS(onDrop)(color, event.absoluteX, event.absoluteY))
    .onFinalize(() => {
      x.value = withSpring(0, { damping: 18, stiffness: 180, mass: 1, overshootClamping: true });
      y.value = withSpring(0, { damping: 18, stiffness: 180, mass: 1, overshootClamping: true });
      dragging.value = false;
      runOnJS(onDragFinish)();
    }), [color, disabled, dragging, onDragFinish, onDragStart, onDrop, x, y]);

  const clothingStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: dragging.value ? 1.12 : 1 }],
  }));
  const cardStyle = useAnimatedStyle(() => ({ zIndex: dragging.value ? 100 : 1 }));

  return (
    <Animated.View style={[styles.clothingCard, size < 80 && styles.clothingCardSmall, isWrong && styles.wrongCard, cardStyle]}>
      <GestureDetector gesture={pan}>
        <Animated.View collapsable={false} style={[{ width: size, height: size, opacity: isWorn ? 0 : 1 }, clothingStyle]}>
        {/* Keep the accessible button inside the drag surface. On web, gesture
            handlers do not capture pointers when their surface is a button. */}
        <View
          accessible
          accessibilityRole="button"
          accessibilityLabel={`${color.name} ${item.name.toLowerCase()}`}
          accessibilityHint="Drag onto your friend. With a screen reader, activate to choose."
          accessibilityState={{ disabled, selected: isWorn }}
          accessibilityActions={[{ name: 'activate', label: `Wear the ${color.name.toLowerCase()} ${item.name.toLowerCase()}` }]}
          onAccessibilityTap={() => !disabled && onAccessibleChoose(color)}
          onAccessibilityAction={event => {
            if (event.nativeEvent.actionName === 'activate' && !disabled) onAccessibleChoose(color);
          }}
          testID={`clothing-${item.id}-${color.id}`}
          style={{ width: size, height: size }}
        >
          <DressUpItemArt item={item.id} character={character} color={color.hex} size={size} />
        </View>
        </Animated.View>
      </GestureDetector>
      <Text style={styles.colorName}>{isWorn ? 'Wearing it!' : color.name}</Text>
      <GuideHand
        from={{ x: size / 2 + 2, y: size * 0.6 }}
        to={hand ? { x: size / 2 + 2 + hand.dx, y: size * 0.6 + hand.dy } : null}
        visible={!!hand}
      />
    </Animated.View>
  );
});

export const ColorDressUpScreen: React.FC<BaseScreenProps<'ColorDressUp'>> = ({ navigation }) => {
  const [character, setCharacter] = useState<DressUpCharacterId | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const isFocused = useIsFocused();
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      setForeground(state === 'active');
      if (state !== 'active') stopDressUpPrompt();
    });
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    if (!isFocused) return;
    let active = true;
    void stopSound();
    void stopAlphabetSong();
    void playBackgroundMusic(false, 'home');
    void playBackgroundMusic(false, 'play');
    stopDressUpPrompt();
    loadSettings().then(loaded => { if (active) setSettings(loaded); });
    return () => { active = false; stopDressUpPrompt(); };
  }, [isFocused]);
  useEffect(() => {
    if (character || !isFocused || !foreground || !settings?.soundEnabled) return;
    void playDressUpSelection(true);
    return () => stopDressUpPrompt();
  }, [character, foreground, isFocused, settings?.soundEnabled]);
  return character ? (
    <ColorDressUpGame key={character} navigation={navigation} character={character} onChooseFriend={() => setCharacter(null)} />
  ) : (
    <DressUpSetup onStart={setCharacter} onBack={() => navigation.popTo('WorldMap')} />
  );
};

const ColorDressUpGame: React.FC<Pick<BaseScreenProps<'ColorDressUp'>, 'navigation'> & {
  character: DressUpCharacterId;
  onChooseFriend: () => void;
}> = ({ navigation, character, onChooseFriend }) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const [rounds] = useState(() => createDressUpRounds(character));
  const [roundIndex, setRoundIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('choosing');
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [dragging, setDragging] = useState(false);
  const [wrongColor, setWrongColor] = useState<string | null>(null);
  const [voiceUnavailable, setVoiceUnavailable] = useState(false);
  const [stageHeight, setStageHeight] = useState(0);
  const guide = useGuide(`${roundIndex}-${wrongColor}-${dragging}`);
  const characterRef = useRef<React.ComponentRef<typeof View>>(null);
  const locked = useRef(false);
  const retryPrompt = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (retryPrompt.current) clearTimeout(retryPrompt.current); }, []);
  const promptRequest = useRef(0);
  const bounce = useSharedValue(1);
  const roundVisibility = useSharedValue(1);
  const items = getDressUpItems(character);

  const landscape = width > height;
  const compact = landscape && height < 500;
  const safeHeight = height - insets.top - insets.bottom;
  const shortLayout = landscape && safeHeight < 350;
  const contentHeight = Math.max(180, safeHeight - (compact ? 92 : 128));
  const characterHeight = Math.max(100, Math.min(stageHeight ? stageHeight - 24 : landscape ? contentHeight - 24 : contentHeight * 0.45, 480));
  const clothingSize = Math.max(60, Math.min(landscape ? (width - insets.left - insets.right) * 0.132 : (width - 80) / 3, shortLayout ? 72 : compact ? 110 : 154));
  const availableWidth = width - insets.left - insets.right;
  const progressWidth = landscape
    ? (availableWidth - (compact ? 36 : 48) - (compact ? 16 : 22)) * (1.12 / 2.12)
    : availableWidth - 32;
  const stepIconSize = Math.max(14, Math.min(compact || width < 600 ? 22 : 28,
    (progressWidth - 4 * (items.length - 1)) / items.length - 9));
  const showStepLabels = landscape && width >= 1400;
  const round = rounds[roundIndex];
  const itemName = round.item.name === 'T-shirt' ? 'T-shirt' : round.item.name.toLowerCase();
  const soundEnabled = settings?.soundEnabled ?? true;
  const showWrittenPrompt = !soundEnabled || voiceUnavailable;
  const completedCount = roundIndex + (phase === 'choosing' ? 0 : 1);
  const outfit: DressUpOutfit = {};
  for (const completed of rounds.slice(0, completedCount)) {
    outfit[completed.item.id] = completed.target.hex;
  }

  const playPrompt = useCallback(async () => {
    const request = ++promptRequest.current;
    if (!isFocused || !foreground || !settings?.soundEnabled || locked.current) return;
    setVoiceUnavailable(false);
    try {
      stopDressUpPrompt();
      if (request !== promptRequest.current || locked.current) return;
      await playDressUpPrompt(round.item.id, round.target.id, true, () => {
        if (request === promptRequest.current) setVoiceUnavailable(true);
      });
    } catch {
      if (request === promptRequest.current) setVoiceUnavailable(true);
    }
  }, [foreground, isFocused, round.item.id, round.target.id, settings?.soundEnabled]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      setForeground(state === 'active');
      if (state !== 'active') {
        promptRequest.current += 1;
        stopDressUpPrompt();
      }
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!isFocused) return;
    let active = true;
    // Keep the listening activity quiet so the color prompt is easy to hear.
    void stopSound();
    void stopAlphabetSong();
    void playBackgroundMusic(false, 'home');
    void playBackgroundMusic(false, 'play');
    loadSettings().then(loaded => { if (active) setSettings(loaded); });
    return () => { active = false; };
  }, [isFocused]);

  useEffect(() => {
    // The celebration effect owns praise and its playback-completion callback.
    if (phase === 'dressed') return;
    if (phase === 'choosing') void playPrompt();
    else if (isFocused && foreground) {
      if (phase === 'complete') void playDressUpCompletion(soundEnabled);
    }
    return () => {
      promptRequest.current += 1;
      stopDressUpPrompt();
    };
  }, [foreground, isFocused, phase, playPrompt, roundIndex, soundEnabled]);

  useEffect(() => {
    if (!isFocused || !foreground) {
      roundVisibility.value = 1;
      return;
    }
    if (phase !== 'dressed') {
      roundVisibility.value = withTiming(1, { duration: 260 });
      return () => cancelAnimation(roundVisibility);
    }

    let active = true;
    const advanceRound = () => {
      if (!active) return;
      if (roundIndex === rounds.length - 1) {
        setPhase('complete');
        celebrateWin('dressUp');
        return;
      }
      locked.current = false;
      setWrongColor(null);
      setRoundIndex(index => index + 1);
      setPhase('choosing');
    };

    const cancelCelebration = startDressUpCelebration(
      onFinished => { void playDressUpPraise(roundIndex, soundEnabled, onFinished); },
      () => {
        roundVisibility.value = withTiming(0, { duration: 220 }, finished => {
          if (finished) runOnJS(advanceRound)();
        });
      },
    );

    return () => {
      active = false;
      cancelCelebration();
      stopDressUpPrompt();
      cancelAnimation(roundVisibility);
    };
  }, [foreground, isFocused, phase, roundIndex, rounds.length, roundVisibility, soundEnabled]);

  const chooseClothing = useCallback((color: DressUpColor) => {
    if (!isFocused || !foreground || !settings || locked.current || phase !== 'choosing') return;
    if (color.id !== round.target.id) {
      setWrongColor(color.id);
      void playFeedbackSound('wrong', soundEnabled);
      // Let the "wrong" sound finish before asking again, so the two don't talk over each other.
      if (retryPrompt.current) clearTimeout(retryPrompt.current);
      retryPrompt.current = setTimeout(() => { void playPrompt(); }, 600);
      return;
    }
    if (retryPrompt.current) clearTimeout(retryPrompt.current);
    locked.current = true;
    promptRequest.current += 1;
    stopDressUpPrompt();
    setWrongColor(null);
    setPhase('dressed');
    bounce.value = withSequence(withTiming(1.08, { duration: 160 }), withTiming(0.97, { duration: 120 }), withSpring(1, { damping: 8 }));
    playSparkleSound(soundEnabled);
  }, [bounce, foreground, isFocused, phase, round.target.id, settings, soundEnabled, playPrompt]);

  const handleDrop = useCallback((color: DressUpColor, x: number, y: number) => {
    // Measure at release: coordinates stay correct after resizing or safe-area changes.
    characterRef.current?.measureInWindow((left, top, targetWidth, targetHeight) => {
      if (targetWidth > 0 && targetHeight > 0 && x >= left - 16 && x <= left + targetWidth + 16 && y >= top - 16 && y <= top + targetHeight + 16) {
        chooseClothing(color);
      } else if (phase === 'choosing') {
        // Missed the friend: remind the child what we're looking for.
        void playPrompt();
      }
    });
  }, [chooseClothing, phase, playPrompt]);

  const handleDragStart = useCallback(() => {
    setDragging(true);
    setWrongColor(null);
  }, []);
  const handleDragFinish = useCallback(() => setDragging(false), []);

  const characterStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bounce.value }],
  }));
  const wardrobeStyle = useAnimatedStyle(() => ({
    opacity: roundVisibility.value,
    transform: [{ translateY: (1 - roundVisibility.value) * 16 }],
  }));

  return (
    <View style={styles.background}>
      <Image source={CLOSET_WALLPAPER} resizeMode="cover" style={styles.fillImage} />
      <SafeAreaView style={styles.safeArea}>
        <View style={[styles.header, compact && styles.headerCompact, shortLayout && styles.headerShort]}>
          <View style={styles.headerSide}>
            <GameBackButton onPress={() => navigation.popTo('WorldMap')} label="Back to World Map" compact={compact} />
            <HelpButton compact={compact} onPress={() => { if (phase === 'choosing') void playPrompt(); guide.replay(); }} />
          </View>
          <View style={styles.heading}>
            {!compact && <Text style={styles.eyebrow}>LET'S GET DRESSED</Text>}
            <Text style={[styles.title, compact && styles.titleCompact]}>Color Closet</Text>
          </View>
          <ScoreBadge value={completedCount} total={rounds.length} compact={compact} label="clothing items completed" />
        </View>

        <View style={[styles.playArea, landscape ? styles.landscape : styles.portrait, compact && styles.playAreaCompact]}>
          <View onLayout={event => setStageHeight(event.nativeEvent.layout.height)} style={[styles.characterStage, !landscape && styles.characterStagePortrait]}>
            <Image source={CLOSET_ROOM} resizeMode="cover" style={styles.fillImage} />
            <Animated.View ref={characterRef} collapsable={false} testID="dress-up-character"
              accessible accessibilityLabel={`${character === 'girl' ? 'Girl' : 'Boy'} dress-up character`} style={[styles.character, characterStyle]}>
              <DressUpCharacter height={characterHeight} character={character} outfit={outfit} activeItem={round.item.id} isHappy={phase !== 'choosing'} showDropHint={dragging} />
            </Animated.View>
          </View>

          <Animated.View testID="dress-up-round" style={[styles.wardrobe, compact && styles.wardrobeCompact, shortLayout && styles.wardrobeShort, wardrobeStyle]}>
            {phase === 'complete' ? (
              <View style={styles.completion} accessibilityLiveRegion="polite">
                <Ionicons name="trophy" size={compact ? 44 : 64} color="#DCAA35" />
                <Text style={[styles.promptTitle, compact && styles.promptTitleCompact]}>Your outfit is ready!</Text>
                <Text style={styles.message}>You did it! All {rounds.length} items, one great outfit!</Text>
                <Pressable accessibilityRole="button" onPress={onChooseFriend} style={styles.nextButton}><Text style={styles.nextText}>Play again</Text><Ionicons name="refresh" size={20} color="#FFFFFF" /></Pressable>
                <Pressable accessibilityRole="button" onPress={() => navigation.popTo('WorldMap')} style={styles.mapButton}><Text style={styles.mapButtonText}>Back to World Map</Text></Pressable>
              </View>
            ) : (
              <>
                <View style={[styles.promptArea, shortLayout && styles.promptAreaShort]}>
                  <Text style={[styles.eyebrow, compact && styles.stepCompact]}>STEP {roundIndex + 1} OF {rounds.length} · {round.item.name.toUpperCase()}</Text>
                  <Text accessibilityLiveRegion="polite" numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8}
                    style={[styles.promptTitle, compact && styles.promptTitleCompact, shortLayout && styles.promptTitleShort]}>
                    {phase === 'dressed' ? `You found the ${round.target.name.toLowerCase()} ${itemName}!` : showWrittenPrompt ? `Find the ${round.target.name.toLowerCase()} ${itemName}!` : 'Listen and choose!'}
                  </Text>
                  {phase === 'choosing' ? (
                    <Pressable accessibilityRole="button" accessibilityLabel="Hear the color and item again" onPress={() => void playPrompt()} disabled={!soundEnabled || !settings} style={[styles.listenButton, !soundEnabled && styles.mutedButton]}>
                      <Ionicons name={soundEnabled ? 'volume-high' : 'volume-mute'} size={compact ? 21 : 26} color="#27776F" />
                      <Text style={styles.listenText}>{soundEnabled ? 'Hear it again' : 'Sound is off'}</Text>
                    </Pressable>
                  ) : (
                    <View style={styles.successBadge}><Ionicons name="checkmark-circle" size={22} color="#31877A" /><Text style={styles.successText}>{getDressUpPraise(roundIndex)}</Text></View>
                  )}
                </View>

                <View style={[styles.choicesArea, shortLayout && styles.choicesAreaShort]}>
                  <Text style={[styles.instructions, compact && styles.instructionsCompact, shortLayout && styles.instructionsShort]} accessibilityLiveRegion="polite">
                    {wrongColor ? 'Try another color. Listen again!' : phase === 'dressed' ? (roundIndex === rounds.length - 1 ? 'All dressed! Time to celebrate!' : 'Great job! Here comes the next item...') : round.item.instruction}
                  </Text>
                  <View style={styles.clothingRow}>
                    {round.choices.map(color => (
                      <DraggableClothing key={`${roundIndex}-${color.id}`} item={round.item} character={character} color={color} size={clothingSize}
                        disabled={!settings || !isFocused || phase !== 'choosing'} isWorn={phase !== 'choosing' && color.id === round.target.id} isWrong={wrongColor === color.id}
                        onDragStart={handleDragStart} onDragFinish={handleDragFinish} onDrop={handleDrop} onAccessibleChoose={chooseClothing}
                        hand={guide.show && phase === 'choosing' && !dragging && color.id === round.target.id
                          ? (landscape ? { dx: -clothingSize * 1.3, dy: 0 } : { dx: 0, dy: -clothingSize * 1.3 })
                          : null} />
                    ))}
                  </View>
                </View>

                <View style={[styles.bottomArea, shortLayout && styles.bottomAreaShort]}>
                  <View style={styles.outfitSteps} accessible={false} testID="dress-up-progress">
                    {items.map((item, index) => (
                      <View key={item.id} testID={`dress-up-step-${item.id}`} style={[styles.outfitStep, phase === 'choosing' && index === roundIndex && styles.currentStep, index < completedCount && styles.completedStep]}>
                        <DressUpItemArt item={item.id} character={character} color={outfit[item.id] ?? '#BDB5AE'} size={stepIconSize} />
                        {showStepLabels && <Text style={styles.stepLabel}>{item.name}</Text>}
                      </View>
                    ))}
                  </View>
                </View>
              </>
            )}
          </Animated.View>
        </View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  background: { flex: 1, backgroundColor: '#FFF8EC' },
  fillImage: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 18 },
  headerCompact: { paddingTop: 4, paddingBottom: 8, paddingHorizontal: 18 },
  headerShort: { paddingBottom: 4 },
  backButton: { width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E9E1D6' },
  heading: { flex: 1 },
  eyebrow: { color: '#92765D', fontSize: 11, letterSpacing: 2, fontWeight: '800', marginBottom: 5 },
  stepCompact: { fontSize: 10, letterSpacing: 1.2, marginBottom: 0 },
  title: { fontSize: 32, fontWeight: '900', color: '#34495C' },
  titleCompact: { fontSize: 24 },
  progressBadge: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#FFF0CB', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  progressText: { color: '#7C602D', fontSize: 16, fontWeight: '800' },
  playArea: { flex: 1, gap: 22, paddingHorizontal: 24, paddingBottom: 22 },
  playAreaCompact: { gap: 16, paddingHorizontal: 18, paddingBottom: 12 },
  landscape: { flexDirection: 'row' },
  portrait: { flexDirection: 'column', gap: 14, paddingHorizontal: 16, paddingBottom: 12 },
  characterStage: { flex: 1, borderRadius: 30, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 2, borderColor: '#FFFFFF' },
  characterStagePortrait: { flex: 1.15 },
  character: { alignItems: 'center', justifyContent: 'center' },
  wardrobe: { flex: 1.12, zIndex: 10, justifyContent: 'space-between', paddingVertical: 20 },
  wardrobeCompact: { paddingVertical: 4 },
  wardrobeShort: { paddingVertical: 0 },
  promptArea: { alignItems: 'center', gap: 10 },
  promptAreaShort: { gap: 4 },
  promptTitle: { color: '#34495C', fontSize: 29, lineHeight: 36, fontWeight: '900', textAlign: 'center' },
  promptTitleCompact: { fontSize: 21, lineHeight: 26 },
  promptTitleShort: { fontSize: 18, lineHeight: 22 },
  listenButton: { flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: '#E0F1EB', paddingHorizontal: 18, paddingVertical: 11, borderRadius: 20, minHeight: 44 },
  mutedButton: { opacity: 0.7 },
  listenText: { fontSize: 15, fontWeight: '800', color: '#27776F' },
  choicesArea: { alignItems: 'center', gap: 12, zIndex: 20 },
  choicesAreaShort: { gap: 6 },
  instructions: { color: '#85796E', fontSize: 16, textAlign: 'center', paddingHorizontal: 4 },
  instructionsCompact: { fontSize: 13 },
  instructionsShort: { fontSize: 12, lineHeight: 16 },
  clothingRow: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', overflow: 'visible' },
  headerSide: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  clothingCard: { backgroundColor: '#FFFFFF', borderRadius: 20, borderWidth: 2, borderColor: '#EEE5D9', padding: 2, alignItems: 'center', paddingBottom: 9, overflow: 'visible' },
  clothingCardSmall: { paddingBottom: 5 },
  wrongCard: { borderColor: '#E9A375', backgroundColor: '#FFF1E7' },
  colorName: { color: '#6D6570', fontSize: 13, fontWeight: '700' },
  bottomArea: { alignItems: 'center', minHeight: 48, justifyContent: 'center', paddingTop: 8 },
  bottomAreaShort: { minHeight: 30, paddingTop: 2 },
  nextButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: '#398C7E', borderRadius: 18, paddingHorizontal: 26, paddingVertical: 12, minHeight: 46 },
  nextText: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  successBadge: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44 },
  successText: { color: '#31877A', fontSize: 16, fontWeight: '700' },
  outfitSteps: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', maxWidth: '100%', gap: 4 },
  outfitStep: { alignItems: 'center', padding: 3, borderRadius: 11, borderWidth: 1.5, borderColor: 'transparent', opacity: 0.5 },
  currentStep: { backgroundColor: '#E0F1EB', borderColor: '#679DA3', opacity: 1 },
  completedStep: { backgroundColor: '#FFF0CB', opacity: 1 },
  stepLabel: { color: '#6D6570', fontSize: 10, fontWeight: '700' },
  completion: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  message: { textAlign: 'center', color: '#85796E', fontSize: 16, lineHeight: 23 },
  mapButton: { padding: 12, minHeight: 44, justifyContent: 'center' },
  mapButtonText: { color: '#66738A', fontSize: 15, fontWeight: '700' },
});


