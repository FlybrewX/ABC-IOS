import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BingoIcon } from './BingoIcon';
import { PrimaryButton } from './PrimaryButton';
import { ICONS } from '../data/iconImages';
import { BINGO_DIFFICULTIES, BINGO_MODES, type BingoMode, type BingoSize } from '../data/alphabetBingo';
import type { BingoSetupInstruction } from '../audio/bingoAudio';

const CHOICES: Record<BingoMode, { label: string; background: string; color: string }> = {
  uppercase: { label: 'Big letters', background: '#FFE9DD', color: '#BE5272' },
  lowercase: { label: 'Small letters', background: '#DDF5ED', color: '#238477' },
};
const BOARD_COLORS = ['#DDF5ED', '#FFF0BC', '#ECE2FD'];

const BoardPreview: React.FC<{ size: BingoSize; side: number }> = ({ size, side }) => {
  const gap = 3;
  const tile = (side - (size - 1) * gap) / size;
  return (
    <View accessible={false} style={{ gap }}>
      {Array.from({ length: size }, (_, row) => (
        <View key={row} style={[styles.previewRow, { gap }]}>
          {Array.from({ length: size }, (_, col) => (
            <View key={col} style={[styles.previewTile, { width: tile, height: tile, backgroundColor: ['#F9B1BF', '#80D8C5', '#FFD876'][(row + col) % 3] }]}>
              <Text style={[styles.previewLetter, { fontSize: tile * 0.65 }]}>{String.fromCharCode(65 + row * size + col)}</Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
};

export const BingoSetup: React.FC<{
  ready: boolean;
  onStart: (size: BingoSize, mode: BingoMode) => void;
  onPrompt: (instruction: BingoSetupInstruction) => void;
  /** The board that suits this child right now; it gets a "Just right!" badge. */
  suggestedSize?: BingoSize;
}> = ({ ready, onStart, onPrompt, suggestedSize }) => {
  const { width, height } = useWindowDimensions();
  const [selectedMode, setSelectedMode] = useState<BingoMode | null>(null);
  const [focusedChoice, setFocusedChoice] = useState<string | null>(null);
  const [letterGrid, setLetterGrid] = useState({ width: 0, height: 0 });
  const starting = useRef(false);
  const compact = height < 500;
  const narrow = width < 600;
  const boardStep = selectedMode !== null;
  const choiceWidth = ((letterGrid.width || width - 80) - 12) / 2;
  const choiceHeight = letterGrid.height || height - 200;
  const shortChoices = choiceHeight < 84;
  const exampleSize = Math.max(24, Math.min(88, choiceHeight * 0.34, choiceWidth * 0.28));
  const labelSize = Math.max(14, Math.min(24, choiceHeight * 0.18, choiceWidth * 0.16));
  const choicePadding = Math.max(4, Math.min(16, choiceHeight * 0.06, choiceWidth * 0.06));

  useEffect(() => {
    if (ready) onPrompt(boardStep ? 'board' : 'letters');
  }, [boardStep, onPrompt, ready]);

  const pickBoard = (size: BingoSize) => {
    if (!ready || !selectedMode || starting.current) return;
    starting.current = true;
    // Pass the tapped size and chosen mode directly; do not wait for state updates.
    onStart(size, selectedMode);
  };

  if (!boardStep) {
    return (
      <View style={[styles.letterPage, compact && styles.letterPageCompact]} testID="bingo-setup-letters">
        <View style={[styles.card, styles.letterPageCard, compact && styles.cardCompact]}>
          <View style={[styles.headingRow, compact && styles.headingRowCompact]}>
            <BingoIcon size={compact ? 44 : 64} />
            <Text accessibilityRole="header" accessibilityLiveRegion="polite" numberOfLines={1}
              adjustsFontSizeToFit minimumFontScale={0.8}
              style={[styles.letterPageTitle, { fontSize: narrow ? 24 : compact ? 26 : 32 }]}>Pick your letters</Text>
          </View>
          <View style={styles.letterChoices} onLayout={({ nativeEvent: { layout } }) => {
            setLetterGrid(previous => previous.width === layout.width && previous.height === layout.height ? previous : { width: layout.width, height: layout.height });
          }} testID="bingo-letter-choices">
              <View style={styles.letterRow}>
                {BINGO_MODES.map(option => (
                  <Pressable key={option.id} accessibilityRole="button" accessibilityLabel={`${option.title}. ${CHOICES[option.id].label}`}
                    accessibilityHint="Choose these letters and go to the board choices."
                    onPress={() => { setFocusedChoice(null); setSelectedMode(option.id); }} testID={`bingo-mode-${option.id}`}
                    onFocus={() => setFocusedChoice(option.id)} onBlur={() => setFocusedChoice(null)}
                    style={({ pressed }) => [
                      styles.letterChoice, shortChoices && styles.letterChoiceShort,
                      { backgroundColor: CHOICES[option.id].background, padding: choicePadding },
                      (pressed || focusedChoice === option.id) && styles.activeChoice,
                    ]}>
                    <View style={styles.exampleRow}>
                      <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}
                        style={[styles.example, { fontSize: exampleSize, lineHeight: exampleSize * 1.15, color: CHOICES[option.id].color }]}>{option.example}</Text>
                    </View>
                    <Text numberOfLines={2} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}
                      style={[styles.choiceLabel, shortChoices && styles.shortChoiceLabel, { fontSize: labelSize, lineHeight: labelSize * 1.2 }]}>{CHOICES[option.id].label}</Text>
                  </Pressable>
                ))}
              </View>
          </View>
        </View>
      </View>
    );
  }

  return (
    <ScrollView key={selectedMode} contentContainerStyle={[styles.scroll, compact && styles.scrollCompact]}>
      <View style={[styles.card, compact && styles.cardCompact]} testID="bingo-setup-board">
        <View style={[styles.headingRow, compact && styles.headingRowCompact]}>
          <BingoIcon size={compact ? 54 : 76} />
          <View style={styles.headingCopy}>
            <Text style={styles.step}>STEP 2 OF 2</Text>
            <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[styles.title, compact && styles.titleCompact]}>
              Pick your board
            </Text>
            <Text style={styles.subtitle}>Tap a board and let’s play!</Text>
          </View>
        </View>
            {!compact && <View style={styles.pickedLetters}>
              <Text style={[styles.pickedExample, { color: CHOICES[selectedMode].color }]}>{BINGO_MODES.find(option => option.id === selectedMode)?.example}</Text>
              <Text style={styles.pickedLabel}>{CHOICES[selectedMode].label}</Text>
              <Ionicons name="checkmark-circle" color="#238477" size={22} />
            </View>}
            <View style={[styles.boardChoices, narrow && styles.boardChoicesNarrow]}>
              {BINGO_DIFFICULTIES.map((option, index) => (
                <Pressable key={option.size} accessibilityRole="button"
                  accessibilityLabel={`${option.title}, ${option.size} by ${option.size} board. Start game.`}
                  accessibilityState={{ disabled: !ready }} aria-disabled={!ready} disabled={!ready}
                  onPress={() => pickBoard(option.size)} testID={`bingo-size-${option.size}`}
                  onFocus={() => setFocusedChoice(`board-${option.size}`)} onBlur={() => setFocusedChoice(null)}
                  style={({ pressed }) => [
                    styles.boardChoice, narrow && styles.boardChoiceNarrow, compact && styles.boardChoiceCompact,
                    { backgroundColor: BOARD_COLORS[index] },
                    (pressed || focusedChoice === `board-${option.size}`) && styles.activeChoice,
                  ]}>
                  {option.size === suggestedSize && (
                    <View style={styles.suggested} testID="bingo-suggested-size">
                      <Image source={ICONS.goalStarOn} style={styles.suggestedStar} resizeMode="contain" accessible={false} />
                      <Text style={styles.suggestedText}>Just right!</Text>
                    </View>
                  )}
                  <BoardPreview size={option.size} side={compact ? 78 : narrow ? width < 360 ? 68 : 88 : 116} />
                  <View style={[styles.boardCopy, narrow && styles.boardCopyNarrow]}>
                    <Text style={styles.choiceLabel}>{option.title}</Text>
                    <Text style={styles.boardDimensions}>{option.size} {'\u00d7'} {option.size}</Text>
                  </View>
                  {narrow && <Ionicons name="play-circle" color="#655091" size={34} />}
                </Pressable>
              ))}
            </View>
            {!ready && <View style={styles.loading}><ActivityIndicator color="#7954B0" /><Text style={styles.subtitle}>Getting ready…</Text></View>}
            <PrimaryButton label="Back to letters" onPress={() => { setFocusedChoice(null); setSelectedMode(null); }} variant="secondary" size="small" style={[styles.backButton, compact && styles.backButtonCompact]} />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  scrollCompact: { padding: 8 },
  card: { width: '100%', maxWidth: 900, backgroundColor: '#FFFEF8', padding: 22, borderRadius: 30, borderWidth: 3, borderColor: '#FFF' },
  cardCompact: { padding: 12 },
  letterPage: { flex: 1, minHeight: 0, padding: 16 },
  letterPageCompact: { padding: 8 },
  letterPageCard: { flex: 1, minHeight: 0, maxWidth: '100%' },
  letterPageTitle: { flex: 1, color: '#59417C', fontWeight: '900' },
  headingRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 18 },
  headingRowCompact: { marginBottom: 10 },
  headingCopy: { flex: 1 }, step: { color: '#8B76A3', fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  title: { color: '#59417C', fontSize: 30, fontWeight: '900', marginTop: 2 }, titleCompact: { fontSize: 26 },
  subtitle: { color: '#65577B', fontSize: 15, lineHeight: 21, marginTop: 3 },
  letterChoices: { flex: 1, minHeight: 0, gap: 12 },
  letterRow: { flex: 1, minHeight: 0, flexDirection: 'row', gap: 12 },
  letterChoice: { flex: 1, minWidth: 0, minHeight: 0, borderRadius: 24, borderWidth: 3, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center', gap: 6 },
  letterChoiceShort: { flexDirection: 'row', gap: 12 },
  shortChoiceLabel: { flexShrink: 1 },
  activeChoice: { borderColor: '#7354B8', transform: [{ scale: 0.98 }] },
  exampleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  example: { fontWeight: '900', letterSpacing: 2 },
  choiceLabel: { color: '#59417C', fontSize: 22, fontWeight: '900', textAlign: 'center' },
  pickedLetters: { flexDirection: 'row', alignSelf: 'center', alignItems: 'center', gap: 10, marginBottom: 14 },
  pickedExample: { fontSize: 24, fontWeight: '900' }, pickedLabel: { color: '#65577B', fontSize: 16, fontWeight: '700' },
  boardChoices: { flexDirection: 'row', gap: 12 }, boardChoicesNarrow: { flexDirection: 'column' },
  suggested: {
    position: 'absolute', top: -12, alignSelf: 'center', zIndex: 2, backgroundColor: '#FFF4C2',
    borderColor: '#FFC93D', borderWidth: 2, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 2,
    flexDirection: 'row', alignItems: 'center', gap: 3,
  },
  suggestedStar: { width: 15, height: 15 },
  suggestedText: { fontSize: 13, fontWeight: '900', color: '#A0610A' },
  boardChoice: { flex: 1, padding: 18, borderRadius: 24, borderWidth: 3, borderColor: 'transparent', minHeight: 220, alignItems: 'center', justifyContent: 'center', gap: 12 },
  boardChoiceNarrow: { flex: 0, flexDirection: 'row', minHeight: 122, padding: 12, justifyContent: 'space-between' },
  boardChoiceCompact: { minHeight: 148, padding: 10, gap: 5 }, boardCopy: { gap: 3 }, boardCopyNarrow: { flex: 1 },
  boardDimensions: { fontSize: 16, fontWeight: '700', color: '#65577B', textAlign: 'center' },
  previewRow: { flexDirection: 'row' }, previewTile: { borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  previewLetter: { fontWeight: '900', color: '#59417C' },
  backButton: { alignSelf: 'center', marginTop: 16, minHeight: 48, borderRadius: 16 },
  backButtonCompact: { marginTop: 8, minHeight: 44, paddingVertical: 8 },
  loading: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 12 },
});
