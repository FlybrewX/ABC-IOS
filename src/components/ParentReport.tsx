import React from 'react';
import { Image, ImageSourcePropType, StyleSheet, Text, View } from 'react-native';
import { PET_IMAGES } from '../data/iconImages';
import { Ionicons } from '@expo/vector-icons';
import { ACTIVITY_NAMES } from '../config/access';
import {
  ALPHABET_LETTERS,
  favouriteGames,
  letterLevel,
  letterSummary,
  lettersToPractice,
  petStageFor,
  playStreak,
  Progress,
  recentDays,
  STICKERS,
  STRONG_LETTER_COUNT,
  totalWins,
} from '../data/rewards';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';


const LEVEL_STYLE = {
  new: { backgroundColor: '#F1F3F6', borderColor: '#E1E6EC', color: '#A0AAB6' },
  practicing: { backgroundColor: '#FFF3D6', borderColor: '#F7D48A', color: '#9A6A00' },
  strong: { backgroundColor: '#DDF5E6', borderColor: '#8ED3A9', color: '#1F7A45' },
} as const;

// Parent-facing summary of what the child has been doing. Everything comes from data
// stored on this device; nothing is sent anywhere.
export const ParentReport: React.FC<{ progress: Progress; childName?: string }> = ({ progress, childName }) => {
  const name = childName ? childName.charAt(0) + childName.slice(1).toLowerCase() : 'Your child';
  const summary = letterSummary(progress);
  const days = recentDays(progress, new Date(), 7);
  const daysThisWeek = days.filter(d => d.played).length;
  const games = favouriteGames(progress);
  const topWins = games[0]?.wins ?? 1;
  const stickers = STICKERS.filter(s => s.earned(progress)).length;
  const streak = playStreak(progress, new Date());
  const practised = ALPHABET_LETTERS.some(l => (progress.letters[l] ?? 0) > 0);

  return (
    <View>
      <View style={styles.tiles}>
        <Tile icon="trophy-outline" value={String(totalWins(progress))} label="games finished" />
        <Tile icon="calendar-outline" value={`${daysThisWeek} / 7`} label="days this week" />
        <Tile icon="flame-outline" value={String(streak)} label={streak === 1 ? 'day in a row' : 'days in a row'} />
        <Tile icon="star-outline" value={`${stickers} / ${STICKERS.length}`} label="stickers" />
        <Tile icon="heart-outline" value={petStageFor(progress).emoji} image={PET_IMAGES[petStageFor(progress).level]} label={petStageFor(progress).name} />
      </View>

      <Section icon="text-outline" title="Letters">
        <Text style={styles.lead}>
          {practised
            ? `${name} knows ${summary.strong} letter${summary.strong === 1 ? '' : 's'} well and is practicing ${summary.practicing} more.`
            : `${name} hasn't answered any letters yet. Play a letter game to fill this in.`}
        </Text>
        <View style={styles.letterGrid}>
          {ALPHABET_LETTERS.map(letter => {
            const count = progress.letters[letter] ?? 0;
            const level = LEVEL_STYLE[letterLevel(count)];
            return (
              <View
                key={letter}
                style={[styles.letterCell, { backgroundColor: level.backgroundColor, borderColor: level.borderColor }]}
                accessibilityLabel={`${letter}: ${count} correct`}
              >
                <Text style={[styles.letterText, { color: level.color }]}>{letter}</Text>
              </View>
            );
          })}
        </View>
        <View style={styles.legend}>
          <Legend level="strong" text={`Knows it (${STRONG_LETTER_COUNT}+ right)`} />
          <Legend level="practicing" text="Practicing" />
          <Legend level="new" text="Not yet" />
        </View>
        {practised && (
          <Text style={styles.tip}>
            Practice next: <Text style={styles.tipLetters}>{lettersToPractice(progress, 3).join('  ')}</Text>
          </Text>
        )}
      </Section>

      <Section icon="calendar-outline" title="This week">
        <View style={styles.week}>
          {days.map(day => (
            <View key={day.key} style={styles.dayCol}>
              <View style={[styles.dayDot, day.played && styles.dayDotPlayed]}>
                {day.played && <Ionicons name="checkmark" size={16} color="#FFFFFF" />}
              </View>
              <Text style={styles.dayLabel}>{day.weekday}</Text>
            </View>
          ))}
        </View>
      </Section>

      <Section icon="game-controller-outline" title="Favorite games">
        {games.length === 0 ? (
          <Text style={styles.lead}>No games finished yet.</Text>
        ) : (
          games.map(game => (
            <View key={game.id} style={styles.gameRow}>
              <Text style={styles.gameName} numberOfLines={1}>{ACTIVITY_NAMES[game.id]}</Text>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { width: `${Math.max(8, Math.round((game.wins / topWins) * 100))}%` }]} />
              </View>
              <Text style={styles.gameWins}>{game.wins}</Text>
            </View>
          ))
        )}
      </Section>

      <Text style={styles.privacy}>Stored only on this device. Nothing is sent anywhere.</Text>
    </View>
  );
};

const Tile: React.FC<{ icon: keyof typeof Ionicons.glyphMap; value: string; image?: ImageSourcePropType; label: string }> = ({ icon, value, image, label }) => (
  <View style={styles.tile}>
    <Ionicons name={icon} size={20} color={colors.primary} />
    {image
      ? <Image source={image} style={styles.tileImage} resizeMode="contain" accessibilityLabel={label} />
      : <Text style={styles.tileValue}>{value}</Text>}
    <Text style={styles.tileLabel} numberOfLines={1}>{label}</Text>
  </View>
);

const Section: React.FC<{ icon: keyof typeof Ionicons.glyphMap; title: string; children: React.ReactNode }> = ({ icon, title, children }) => (
  <View style={styles.section}>
    <View style={styles.sectionHeader}>
      <Ionicons name={icon} size={22} color={colors.primary} />
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
    {children}
  </View>
);

const Legend: React.FC<{ level: keyof typeof LEVEL_STYLE; text: string }> = ({ level, text }) => (
  <View style={styles.legendItem}>
    <View style={[styles.legendSwatch, { backgroundColor: LEVEL_STYLE[level].backgroundColor, borderColor: LEVEL_STYLE[level].borderColor }]} />
    <Text style={styles.legendText}>{text}</Text>
  </View>
);

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  tile: {
    flexGrow: 1, flexBasis: 120, alignItems: 'center', paddingVertical: spacing.md, paddingHorizontal: spacing.sm,
    backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1, borderColor: '#EEE7DD',
  },
  tileValue: { fontSize: 22, fontWeight: '900', color: colors.text, marginTop: 4 },
  tileImage: { width: 34, height: 34, marginTop: 2 },
  tileLabel: { fontSize: 12, fontWeight: '700', color: colors.textLight },
  section: {
    backgroundColor: '#FFFFFF', borderRadius: 20, padding: spacing.lg, marginBottom: spacing.md,
    borderWidth: 1, borderColor: '#EEE7DD',
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  lead: { fontSize: 15, color: colors.text, marginBottom: spacing.sm },
  letterGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, maxWidth: 13 * 38 + 12 * 6 },
  letterCell: { width: 38, height: 38, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  letterText: { fontSize: 18, fontWeight: '900' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: spacing.sm },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendSwatch: { width: 14, height: 14, borderRadius: 4, borderWidth: 2 },
  legendText: { fontSize: 12, color: colors.textLight, fontWeight: '600' },
  tip: { marginTop: spacing.sm, fontSize: 14, color: colors.text },
  tipLetters: { fontWeight: '900', color: colors.primary, letterSpacing: 1 },
  week: { flexDirection: 'row', justifyContent: 'space-between', maxWidth: 420 },
  dayCol: { alignItems: 'center', gap: 4 },
  dayDot: {
    width: 30, height: 30, borderRadius: 15, backgroundColor: '#F1F3F6', borderWidth: 2, borderColor: '#E1E6EC',
    alignItems: 'center', justifyContent: 'center',
  },
  dayDotPlayed: { backgroundColor: '#4CB782', borderColor: '#3A9E6C' },
  dayLabel: { fontSize: 12, fontWeight: '700', color: colors.textLight },
  gameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: 8 },
  gameName: { width: 120, fontSize: 14, fontWeight: '700', color: colors.text },
  barTrack: { flex: 1, height: 12, borderRadius: 6, backgroundColor: '#F1F3F6', overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 6, backgroundColor: colors.primary },
  gameWins: { width: 28, textAlign: 'right', fontSize: 14, fontWeight: '800', color: colors.text },
  privacy: { textAlign: 'center', fontSize: 12, color: colors.textLight, marginBottom: spacing.lg },
});
