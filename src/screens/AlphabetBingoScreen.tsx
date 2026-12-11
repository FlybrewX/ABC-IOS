import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, BackHandler, ImageBackground, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { GuideHand, HelpButton, useGuide } from '../components/GameGuide';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import { BingoCell } from '../components/BingoCell';
import { BingoSetup } from '../components/BingoSetup';
import { BingoRoundOverlay } from '../components/BingoRoundOverlay';
import { BingoWinningLines } from '../components/BingoWinningLines';
import { PrimaryButton } from '../components/PrimaryButton';
import { createBingoAudio, type BingoSetupInstruction } from '../audio/bingoAudio';
import { playBackgroundMusic, stopAlphabetSong, stopSound } from '../audio/audio';
import {
  createBingoRound, getBingoProgress,
  getWinningBingoLines, moveBingoFocus, nextBingoSize, reduceBingoRound, suggestedBingoSize,
  type BingoAction, type BingoDirection, type BingoMode, type BingoRound, type BingoSize,
} from '../data/alphabetBingo';
import { loadSettings, saveSettings, type AppSettings } from '../storage/settings';
import type { BaseScreenProps } from '../navigation/types';
import { BINGO_CELEBRATIONS, chooseBingoCelebration, type BingoCelebration, type BingoCelebrationId } from '../data/bingoCelebration';
import { BINGO_WIN_TIMING } from '../data/bingoWin';
import { celebrateWin, loadProgress, recordLetter } from '../storage/progress';
import { nameLetters } from '../data/rewards';

export const AlphabetBingoScreen: React.FC<BaseScreenProps<'AlphabetBingo'>> = ({ navigation }) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const audio = useMemo(createBingoAudio, []);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [mode, setMode] = useState<BingoMode>('uppercase');
  const [size, setSize] = useState<BingoSize>(3);
  const [round, setRound] = useState<BingoRound | null>(null);
  const roundRef = useRef<BingoRound | null>(null);
  const [selected, setSelected] = useState(0);
  const [wrongIndex, setWrongIndex] = useState<number | null>(null);
  const [hintIndex, setHintIndex] = useState<number | null>(null);
  const missesThisCall = useRef(0);
  // A new call (or a new board) clears the hint.
  useEffect(() => { missesThisCall.current = 0; setHintIndex(null); }, [round?.callIndex, round?.cells]);
  const [audioUnavailable, setAudioUnavailable] = useState(false);
  const [celebrationReady, setCelebrationReady] = useState(false);
  const [winningLineVisible, setWinningLineVisible] = useState(false);
  const [celebration, setCelebration] = useState<BingoCelebration>(BINGO_CELEBRATIONS[0]);
  const previousCelebration = useRef<BingoCelebrationId | null>(null);
  const [boardArea, setBoardArea] = useState({ width: 0, height: 0 });
  const callTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const promptVersion = useRef(0);
  const saveQueue = useRef(Promise.resolve());
  const focusedCell = useRef(0);
  const landscape = width > height && width >= 640;
  const compact = (landscape && height < 500) || width < 500;
  const soundEnabled = settings?.soundEnabled ?? true;
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const commit = useCallback((next: BingoRound | null) => {
    roundRef.current = next;
    setRound(next);
  }, []);

  const send = useCallback((action: BingoAction) => {
    if (roundRef.current) commit(reduceBingoRound(roundRef.current, action));
  }, [commit]);

  const cancelAudio = useCallback(() => {
    promptVersion.current += 1;
    clearTimeout(callTimer.current);
    callTimer.current = undefined;
    audio.stop();
  }, [audio]);

  const announceCurrent = useCallback(async function announce(): Promise<void> {
    const current = roundRef.current;
    if (!current || current.paused || current.phase !== 'playing' || !isFocused || !settings?.soundEnabled) return;
    clearTimeout(callTimer.current);
    const request = ++promptVersion.current;
    const success = await audio.playLetter(current.callQueue[current.callIndex], true);
    if (request !== promptVersion.current) return;
    setAudioUnavailable(!success);
    // Repeat the same call gently while the child looks for it, without a toolbar.
    if (success) callTimer.current = setTimeout(() => void announce(), 5000);
  }, [audio, isFocused, settings?.soundEnabled]);

  useEffect(() => {
    if (!isFocused) { send({ type: 'pause' }); return; }
    let active = true;
    void stopSound();
    void stopAlphabetSong();
    // Spoken calls stay clear; the lobby restores its own music on return.
    void playBackgroundMusic(false, 'home');
    void playBackgroundMusic(false, 'play');
    loadSettings().then(loaded => {
      if (!active) return;
      if (!roundRef.current) void audio.playWelcome(loaded.soundEnabled);
      setSettings(loaded);
    });
    return () => { active = false; cancelAudio(); };
  }, [audio, cancelAudio, isFocused, send]);

  // This also retains a pending correct-answer transition while paused.
  useEffect(() => {
    if (!round || round.phase === 'won' || round.paused || !isFocused || !settings) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (round.phase === 'playing') {
      setWrongIndex(null);
      setAudioUnavailable(false);
      void announceCurrent();
    } else if (round.phase === 'feedback') {
      void audio.playFeedback('correct', soundEnabled).then(() => {
        if (active) timer = setTimeout(() => send({ type: 'advance' }), 400);
      });
    }
    return () => {
      active = false;
      clearTimeout(timer);
      cancelAudio();
    };
  }, [announceCurrent, audio, cancelAudio, celebration.id, isFocused, round?.callQueue, round?.callIndex, round?.phase, round?.paused, settings !== null, soundEnabled, send]);

  useEffect(() => {
    setCelebrationReady(false);
    setWinningLineVisible(false);
    if (round?.phase !== 'won' || round.paused || !isFocused || !settings) return;
    let active = true;
    let holdTimer: ReturnType<typeof setTimeout> | undefined;
    // Finish the tile flip, draw and enjoy the winning line, then show the
    // result. Await narration as well so the two girl-voice clips never overlap.
    const flipTimer = setTimeout(() => {
      setWinningLineVisible(true);
      const voice = audio.playBingoWin(soundEnabledRef.current);
      const drawing = new Promise<void>(resolve => {
        holdTimer = setTimeout(resolve, BINGO_WIN_TIMING.draw + BINGO_WIN_TIMING.hold);
      });
      void Promise.all([voice, drawing]).then(() => {
        if (!active) return;
        setCelebrationReady(true);
        void audio.playCelebration(celebration.id, soundEnabledRef.current);
      });
    }, BINGO_WIN_TIMING.flip);
    return () => {
      active = false;
      clearTimeout(flipTimer);
      clearTimeout(holdTimer);
      cancelAudio();
    };
  }, [audio, cancelAudio, celebration.id, isFocused, round?.callQueue, round?.phase, round?.paused, settings !== null]);

  useEffect(() => {
    if (wrongIndex === null) return;
    const timer = setTimeout(() => setWrongIndex(null), 650);
    return () => clearTimeout(timer);
  }, [wrongIndex]);

  useEffect(() => {
    const pause = () => { cancelAudio(); send({ type: 'pause' }); };
    const subscription = AppState.addEventListener('change', state => { if (state !== 'active') pause(); });
    const visibility = () => { if (document.hidden) pause(); };
    if (Platform.OS === 'web') document.addEventListener('visibilitychange', visibility);
    return () => {
      subscription.remove();
      if (Platform.OS === 'web') document.removeEventListener('visibilitychange', visibility);
    };
  }, [cancelAudio, send]);

  // Name mode: the child's name letters are always on the board.
  const childName = useRef('');
  const [bingoWins, setBingoWins] = useState(0);
  // Wins in a row on the current board; two of them grow the board on "Play again".
  const winsAtSize = useRef(0);
  useEffect(() => {
    loadProgress().then(progress => {
      childName.current = progress.childName;
      setBingoWins(progress.wins.bingo ?? 0);
    });
  }, []);

  const startRound = useCallback((nextSize: BingoSize, nextMode: BingoMode) => {
    cancelAudio();
    if (nextSize !== size) winsAtSize.current = 0;
    setSize(nextSize);
    setMode(nextMode);
    setWrongIndex(null);
    setAudioUnavailable(false);
    focusedCell.current = 0;
    setSelected(0);
    commit(createBingoRound(nextSize, nextMode, Math.random, nameLetters(childName.current)));
  }, [cancelAudio, commit, size]);

  const start = useCallback(() => startRound(nextBingoSize(size, winsAtSize.current), mode), [mode, size, startRound]);

  const playSetupPrompt = useCallback((instruction: BingoSetupInstruction) => {
    if (isFocused) void audio.playInstruction(instruction, soundEnabled);
  }, [audio, isFocused, soundEnabled]);

  const choose = useCallback((index: number) => {
    const current = roundRef.current;
    if (!current || current.paused || current.phase !== 'playing' || !isFocused) return;
    const cell = current.cells[index];
    if (!cell || cell.marked) return;
    focusedCell.current = index;
    setSelected(index);
    const next = reduceBingoRound(current, { type: 'select', index });
    cancelAudio();
    if (next === current) {
      setWrongIndex(index);
      // After two misses on the same call, make the right square glow as a hint.
      missesThisCall.current += 1;
      if (missesThisCall.current >= 2) {
        const called = current.callQueue[current.callIndex];
        const target = current.cells.findIndex(c => c.letter === called && !c.marked);
        if (target >= 0) setHintIndex(target);
      }
      const request = promptVersion.current;
      void audio.playFeedback('wrong', soundEnabled).then(() => {
        if (request === promptVersion.current && roundRef.current === current) void announceCurrent();
      });
    } else {
      setWrongIndex(null);
      missesThisCall.current = 0;
      setHintIndex(null);
      recordLetter(cell.letter);
      if (next.phase === 'won') {
        celebrateWin('bingo');
        winsAtSize.current += 1;
        setBingoWins(w => w + 1);
        const phrase = chooseBingoCelebration(previousCelebration.current);
        previousCelebration.current = phrase.id;
        setCelebration(phrase);
      }
      commit(next);
    }
  }, [announceCurrent, audio, cancelAudio, commit, isFocused, soundEnabled]);

  const move = useCallback((direction: BingoDirection) => {
    const current = roundRef.current;
    if (!current || current.paused || current.phase !== 'playing') return;
    const next = moveBingoFocus(focusedCell.current, current.size, direction);
    focusedCell.current = next;
    setSelected(next);
    if (Platform.OS === 'web') {
      const cell = document.querySelector<HTMLElement>(`[data-testid="bingo-cell-${next}"]`);
      cell?.focus();
      if (document.activeElement !== cell) document.getElementById('bingo-board-focus')?.focus();
    }
  }, []);

  const swipe = Gesture.Pan().minDistance(24).onEnd(event => {
    const direction = Math.abs(event.translationX) > Math.abs(event.translationY)
      ? event.translationX > 0 ? 'right' : 'left'
      : event.translationY > 0 ? 'down' : 'up';
    runOnJS(move)(direction);
  });

  useEffect(() => {
    if (Platform.OS !== 'web' || !isFocused) return;
    const onKey = (event: KeyboardEvent) => {
      const current = roundRef.current;
      if (!current) return;
      const directions: Record<string, BingoDirection> = {
        ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right',
        ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down',
      };
      const direction = directions[event.key] ?? directions[event.key.toLowerCase()];
      if (!current.paused && current.phase === 'playing') {
        if (direction) { event.preventDefault(); move(direction); }
        else if (event.key === 'Enter' || event.key === ' ') {
          // Preserve normal activation when Tab has focused a toolbar button.
          const element = event.target as HTMLElement | null;
          if (element?.closest('[id^="bingo-toolbar-"]')) return;
          event.preventDefault();
          event.stopPropagation();
          if (!event.repeat) choose(focusedCell.current);
        }
      }
    };
    // Capture before a focused Pressable can activate its former cell.
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [choose, isFocused, move]);

  const toggleSound = () => {
    if (!settings) return;
    const enabled = !settings.soundEnabled;
    cancelAudio();
    setSettings({ ...settings, soundEnabled: enabled });
    // Preserve all other settings and the order of quick successive toggles.
    saveQueue.current = saveQueue.current.then(async () => {
      const latest = await loadSettings();
      await saveSettings({ ...latest, soundEnabled: enabled });
    });
  };

  const back = useCallback(() => { cancelAudio(); navigation.popTo('Home'); }, [cancelAudio, navigation]);
  const changeOptions = useCallback(() => { cancelAudio(); commit(null); }, [cancelAudio, commit]);
  const dismissOverlay = useCallback(() => {
    if (roundRef.current?.paused) send({ type: 'resume' });
    else if (roundRef.current?.phase === 'won') changeOptions();
  }, [changeOptions, send]);
  const overlayVisible = !!round && isFocused && (round.paused || (round.phase === 'won' && celebrationReady));

  useEffect(() => {
    if (!overlayVisible) return;
    const backSubscription = BackHandler.addEventListener('hardwareBackPress', () => {
      dismissOverlay();
      return true;
    });
    if (Platform.OS !== 'web') return () => backSubscription.remove();
    const previousFocus = document.activeElement;
    const dialog = document.getElementById('bingo-toolbar-modal');
    const buttons = () => Array.from(dialog?.querySelectorAll<HTMLElement>('[role="button"]:not([aria-disabled="true"])') ?? []);
    buttons()[0]?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        dismissOverlay();
      } else if (event.key === 'Tab') {
        const choices = buttons();
        const first = choices[0];
        const last = choices[choices.length - 1];
        if (!dialog?.contains(document.activeElement) || (event.shiftKey && document.activeElement === first) || (!event.shiftKey && document.activeElement === last)) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => {
      backSubscription.remove();
      window.removeEventListener('keydown', handleKey, true);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, [dismissOverlay, overlayVisible]);
  const target = round?.callQueue[round.callIndex];
  const targetCell = round?.cells.find(cell => cell.letter === target);
  const progress = round ? getBingoProgress(round) : 0;
  const marks = round?.cells.filter(cell => cell.marked).length ?? 0;
  const winningLines = useMemo(() => round ? getWinningBingoLines(round) : [], [round?.cells, round?.size]);
  const winningCells = new Set(winningLines.flat());
  const disabled = round?.paused || round?.phase !== 'playing';
  // The guide taps the square for the letter being called.
  const guide = useGuide(`${marks}-${wrongIndex}`);
  const targetIndex = round && targetCell ? round.cells.indexOf(targetCell) : -1;
  const showWrittenClue = (!soundEnabled || audioUnavailable) && round?.phase === 'playing';
  const boardSize = round?.size ?? size;
  const gap = compact ? 5 : 8;
  const areaWidth = boardArea.width || width - insets.left - insets.right;
  const areaHeight = boardArea.height || height - insets.top - insets.bottom - 52;
  const cellWidth = Math.max(44, (areaWidth - 16 - 18 - gap * (boardSize - 1)) / boardSize);
  const cellHeight = Math.max(44, (areaHeight - 16 - 18 - gap * (boardSize - 1)) / boardSize);
  const boardWidth = cellWidth * boardSize + gap * (boardSize - 1) + 18;
  const boardHeight = cellHeight * boardSize + gap * (boardSize - 1) + 18;

  return (
    <ImageBackground source={require('../../assets/images/background.png')} style={styles.background} resizeMode="cover" imageStyle={{ width: '100%', height: '100%' }}>
      <View style={styles.tint} />
      <SafeAreaView style={styles.safe}>
        <View style={styles.content} collapsable={false} pointerEvents={overlayVisible ? 'none' : 'auto'}
          accessibilityElementsHidden={overlayVisible} aria-hidden={overlayVisible}
          importantForAccessibility={overlayVisible ? 'no-hide-descendants' : 'auto'}>
        <View style={[styles.header, compact && styles.headerCompact, !!round && styles.gameHeader]} nativeID="bingo-toolbar-header">
          {round ? (
            <View style={styles.headerSide}>
              <Pressable accessibilityRole="button" accessibilityLabel="Back to Main Menu" onPress={back} style={styles.exitButton} testID="bingo-exit">
                <Ionicons name="home-outline" size={24} color="#655091" />
              </Pressable>
              <HelpButton compact onPress={() => { void announceCurrent(); guide.replay(); }} />
            </View>
          ) : <PrimaryButton label="Main Menu" onPress={back} variant="secondary" size="small" style={styles.toolbarButton} />}
          {round ? (
            <View style={styles.gameStatus}>
              {winningLineVisible ? (
                <Text accessibilityLiveRegion="polite" style={styles.clue} testID="bingo-win-callout">Yay, Bingo!</Text>
              ) : showWrittenClue ? (
                <Text accessibilityLiveRegion="polite" style={styles.clue} testID="bingo-written-clue">
                  {`Find ${targetCell?.display}`}
                </Text>
              ) : (
                <View style={styles.dots}>{Array.from({ length: round.size }, (_, i) => <View key={i} style={[styles.dot, i < progress && styles.dotFilled]} />)}</View>
              )}
              <Text style={styles.smallText} accessibilityLabel={`Best line: ${progress} of ${round.size}. ${marks} letters marked.`} testID="bingo-progress">{progress}/{round.size}</Text>
            </View>
          ) : <Text accessibilityRole="header" style={[styles.title, compact && styles.titleCompact]}>Alphabet Bingo</Text>}
          <Pressable accessibilityRole="button" accessibilityLabel={soundEnabled ? 'Sound On. Turn sound off' : 'Sound Off. Turn sound on'}
            disabled={!settings} onPress={toggleSound} style={styles.soundButton} testID="bingo-sound">
            <Ionicons name={soundEnabled ? 'volume-high' : 'volume-mute'} size={22} color="#655091" />
            {!compact && !round && <Text style={styles.smallText}>{soundEnabled ? 'Sound On' : 'Sound Off'}</Text>}
          </Pressable>
        </View>
        {!round ? (
          <BingoSetup ready={!!settings} onStart={startRound} onPrompt={playSetupPrompt} suggestedSize={suggestedBingoSize(bingoWins)} />
        ) : (
          <View style={styles.gameArea} onLayout={({ nativeEvent: { layout } }) => {
            setBoardArea(previous => previous.width === layout.width && previous.height === layout.height ? previous : { width: layout.width, height: layout.height });
          }}>
            <ScrollView contentContainerStyle={styles.boardScroll} showsVerticalScrollIndicator={false}>
              <GestureDetector gesture={swipe}>
                <View style={[styles.board, { width: boardWidth, height: boardHeight }]} nativeID="bingo-board-focus" tabIndex={-1} testID="bingo-board">
                  <View style={{ gap }} testID="bingo-grid">
                    {Array.from({ length: round.size }, (_, row) => (
                      <View key={row} style={[styles.boardRow, { gap }]}>
                        {round.cells.slice(row * round.size, (row + 1) * round.size).map((cell, col) => {
                          const index = row * round.size + col;
                          return <BingoCell key={cell.letter} cell={cell} index={index} width={cellWidth} height={cellHeight} selected={index === selected}
                            wrong={index === wrongIndex} winning={winningCells.has(index) || index === hintIndex} disabled={disabled}
                            onPress={() => choose(index)} onFocus={() => { focusedCell.current = index; setSelected(index); }} />;
                        })}
                      </View>
                    ))}
                    {targetIndex >= 0 && targetCell && !targetCell.marked && (
                      <GuideHand
                        from={{
                          x: (targetIndex % round.size) * (cellWidth + gap) + cellWidth / 2,
                          y: Math.floor(targetIndex / round.size) * (cellHeight + gap) + cellHeight * 0.6,
                        }}
                        visible={guide.show && !disabled && !winningLineVisible}
                      />
                    )}
                    {winningLineVisible && (
                      <BingoWinningLines lines={winningLines} size={round.size} cellWidth={cellWidth} cellHeight={cellHeight} gap={gap} />
                    )}
                  </View>
                </View>
              </GestureDetector>
            </ScrollView>
          </View>
        )}
        </View>
        {overlayVisible && round && (
          <BingoRoundOverlay won={round.phase === 'won' && !round.paused} praise={celebration.text} marks={marks} lineSize={round.size}
            onPlayAgain={start} onResume={() => send({ type: 'resume' })} onChangeOptions={changeOptions}
            onHome={back} onDismiss={dismissOverlay} />
        )}
      </SafeAreaView>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  background: { flex: 1 }, tint: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(244, 233, 252, 0.88)' }, safe: { flex: 1 }, content: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  headerCompact: { paddingVertical: 4 }, title: { fontSize: 28, fontWeight: '900', color: '#59417C', textAlign: 'center', flexShrink: 1 },
  gameHeader: { paddingHorizontal: 8, paddingVertical: 4, minHeight: 52 },
  headerSide: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  exitButton: { width: 48, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF9E9', borderRadius: 16 },
  gameStatus: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  titleCompact: { fontSize: 21 }, toolbarButton: { minHeight: 44, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 16 },
  soundButton: { minHeight: 44, minWidth: 48, paddingHorizontal: 10, backgroundColor: '#FFF9E9', borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  smallText: { fontSize: 12, fontWeight: '700', color: '#65577B', textAlign: 'center' },
  gameArea: { flex: 1, minHeight: 0, minWidth: 0 },
  boardScroll: { flexGrow: 1, padding: 8, alignItems: 'center', justifyContent: 'center' },
  clue: { flexShrink: 1, color: '#59417C', fontWeight: '900', fontSize: 22, lineHeight: 26, textAlign: 'center' },
  dots: { flexDirection: 'row', gap: 6 }, dot: { width: 17, height: 10, borderRadius: 6, backgroundColor: '#E5DEF0' }, dotFilled: { backgroundColor: '#48BEA7' },
  board: { padding: 6, borderWidth: 3, borderColor: '#FFF', backgroundColor: '#DCD1EB', borderRadius: 26, alignSelf: 'center', shadowColor: '#59417C', shadowOffset: { width: 0, height: 7 }, shadowOpacity: 0.12, shadowRadius: 15, elevation: 4 },
  boardRow: { flexDirection: 'row' },
});
