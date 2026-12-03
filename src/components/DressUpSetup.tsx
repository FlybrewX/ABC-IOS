import React from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { DressUpCharacter } from './DressUpArt';
import { DressUpCharacterId } from '../data/dressUpColors';

const FRIENDS = [
  { id: 'boy', label: 'Boy', description: 'T-shirt, pants & sneakers', colors: ['#E9F3FB', '#DBE9F5'] },
  { id: 'girl', label: 'Girl', description: 'Skirt, flower hat & pretty shoes', colors: ['#F7ECF7', '#EDE4F4'] },
] as const;

export const DressUpSetup: React.FC<{
  onStart: (character: DressUpCharacterId) => void;
  onBack: () => void;
}> = ({ onStart, onBack }) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const safeHeight = height - insets.top - insets.bottom;
  const compact = safeHeight < 500 || (width < 500 && safeHeight < 620);
  const tiny = safeHeight < 350;
  const cardWidth = Math.min(340, (Math.min(compact ? 530 : 740, width - insets.left - insets.right - 36) - (compact ? 12 : 18)) / 2) - 6;
  const previewHeight = Math.max(80, Math.min(safeHeight - (tiny ? 194 : compact ? 235 : 285), cardWidth * 1.5, width < 500 ? 260 : 370));

  return (
    <LinearGradient colors={['#FFF9EE', '#FFF4E9']} style={styles.background}>
      <SafeAreaView style={styles.safeArea}>
        <View style={[styles.header, compact && styles.headerCompact]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back to World Map" onPress={onBack} style={styles.backButton}>
            <Ionicons name="arrow-back" size={22} color="#34495C" />
          </Pressable>
          <Text style={[styles.title, compact && styles.titleCompact]}>Color Closet</Text>
        </View>
        <View style={[styles.content, compact && styles.contentCompact]}>
          <View style={styles.intro}>
            <Text style={[styles.heading, compact && styles.headingCompact]}>Choose a boy or girl</Text>
            {!tiny && <Text style={styles.subtitle}>Tap a friend to start dressing!</Text>}
          </View>
          <View style={[styles.cards, compact && styles.cardsCompact]}>
            {FRIENDS.map(friend => (
              <Pressable key={friend.id} accessibilityRole="button"
                accessibilityLabel={friend.label} accessibilityHint="Start dressing this friend" testID={`dress-up-select-${friend.id}`}
                onPress={() => onStart(friend.id)} style={({ pressed }) => [styles.card, pressed && styles.pressedCard]}>
                <LinearGradient colors={friend.colors} style={[styles.preview, compact && styles.previewCompact]}>
                  <View style={styles.startMark}>
                    <Ionicons name="arrow-forward-circle" size={24} color="#27776F" />
                  </View>
                  <DressUpCharacter height={previewHeight} character={friend.id} outfit={{}} activeItem="tshirt" />
                </LinearGradient>
                <View style={[styles.cardCaption, compact && styles.cardCaptionCompact]}>
                  <Text style={[styles.friendName, compact && styles.friendNameCompact]}>{friend.label}</Text>
                  {!compact && <Text style={styles.description}>{friend.description}</Text>}
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  background: { flex: 1 },
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 10 },
  headerCompact: { paddingTop: 4, paddingBottom: 2, paddingHorizontal: 18 },
  backButton: { width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E9E1D6' },
  title: { color: '#34495C', fontSize: 30, fontWeight: '900' },
  titleCompact: { fontSize: 24 },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, paddingBottom: 16, gap: 18 },
  contentCompact: { gap: 8, paddingBottom: 8 },
  intro: { alignItems: 'center', gap: 6 },
  heading: { color: '#34495C', fontSize: 30, fontWeight: '900', textAlign: 'center' },
  headingCompact: { fontSize: 22 },
  subtitle: { color: '#85796E', fontSize: 15, textAlign: 'center' },
  cards: { flexDirection: 'row', justifyContent: 'center', gap: 18, maxWidth: 740, width: '100%' },
  cardsCompact: { gap: 12, maxWidth: 530 },
  card: { flex: 1, maxWidth: 340, borderWidth: 3, borderColor: '#FFFFFF', borderRadius: 26, backgroundColor: '#FFFFFF', overflow: 'hidden' },
  pressedCard: { borderColor: '#398C7E' },
  preview: { alignItems: 'center', justifyContent: 'center', paddingTop: 14, paddingBottom: 8 },
  previewCompact: { paddingTop: 4, paddingBottom: 0 },
  startMark: { position: 'absolute', top: 10, right: 10, zIndex: 1 },
  cardCaption: { paddingVertical: 12, paddingHorizontal: 6, alignItems: 'center', gap: 4 },
  cardCaptionCompact: { paddingVertical: 4 },
  friendName: { color: '#34495C', fontSize: 23, fontWeight: '900' },
  friendNameCompact: { fontSize: 17 },
  description: { color: '#85796E', fontSize: 12, textAlign: 'center' },
});
