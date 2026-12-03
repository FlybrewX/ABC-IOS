import React, { useEffect, useState } from 'react';
import { Image, ImageBackground, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { STICKER_BOOK_BACKGROUND, STICKER_IMAGES, STICKER_SLOT_IMAGE } from '../data/stickerImages';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { BaseScreenProps } from '../navigation/types';
import { loadProgress } from '../storage/progress';
import { loadAccessSettings } from '../storage/accessState';
import { EMPTY_PROGRESS, petGrowth, petStageFor, PET_STAGES, Progress, STICKERS } from '../data/rewards';
import { isActivityLocked } from '../config/access';
import * as Haptics from 'expo-haptics';

export const StickerBookScreen: React.FC<BaseScreenProps<'StickerBook'>> = ({ navigation }) => {
  const { width, height } = useWindowDimensions();
  const [progress, setProgress] = useState<Progress>(EMPTY_PROGRESS);
  const [access, setAccess] = useState({ isPaid: true, legacyFreeAccess: true });
  const [picked, setPicked] = useState<string | null>(null);

  useEffect(() => {
    const refresh = () => {
      loadProgress().then(setProgress);
      loadAccessSettings().then(s => setAccess({ isPaid: s.isPaid, legacyFreeAccess: s.legacyFreeAccess }));
    };
    refresh();
    return navigation.addListener('focus', refresh);
  }, [navigation]);

  const landscape = width > height;
  const petWidth = landscape ? Math.min(260, width * 0.3) : width - 32;
  const gridWidth = landscape ? width - petWidth - 72 : width - 32;
  const columns = landscape ? 4 : 3;
  const slot = Math.min(110, (gridWidth - (columns - 1) * 10) / columns, landscape ? (height - 110) / 3 - 10 : 999);
  const earnedCount = STICKERS.filter(s => s.earned(progress)).length;
  const stage = petStageFor(progress);
  const nextStage = PET_STAGES[stage.level + 1];

  return (
    <ImageBackground source={STICKER_BOOK_BACKGROUND} style={styles.container} resizeMode="cover">
      <SafeAreaView style={styles.safe} edges={['left', 'right', 'bottom', 'top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}
            accessibilityRole="button" accessibilityLabel="Back">
            <Ionicons name="arrow-back" size={26} color="#59417C" />
          </TouchableOpacity>
          <Text style={styles.title}>My Sticker Book</Text>
          <Text style={styles.count}>{earnedCount} / {STICKERS.length}</Text>
        </View>
        <ScrollView contentContainerStyle={[styles.body, landscape && styles.bodyLandscape]}>
          <View style={[styles.petCard, { width: petWidth }]}>
            <Pet emoji={stage.emoji} />
            <Text style={styles.petName}>{progress.childName ? `${titleCase(progress.childName)}'s ${stage.name}` : stage.name}</Text>
            <Text style={styles.petLine}>{stage.line}</Text>
            {nextStage && (
              <>
                <View style={styles.growBar}>
                  <View style={[styles.growFill, { width: `${Math.round(petGrowth(progress) * 100)}%` }]} />
                </View>
                <Text style={styles.growHint}>Finish games to help me grow {nextStage.emoji}</Text>
              </>
            )}
          </View>
          <View style={[styles.grid, { width: gridWidth }]}>
            {STICKERS.map(sticker => {
              const earned = sticker.earned(progress);
              const locked = !earned && !!sticker.activity && isActivityLocked(sticker.activity, access);
              return (
                <TouchableOpacity
                  key={sticker.id}
                  activeOpacity={0.8}
                  onPress={() => {
                    setPicked(sticker.id);
                    if (earned) Haptics.selectionAsync().catch(() => undefined);
                  }}
                  style={[styles.slot, { width: slot, height: slot }, earned ? styles.slotEarned : styles.slotEmpty]}
                  accessibilityRole="button"
                  accessibilityLabel={earned ? `${sticker.label} sticker` : `Empty sticker. ${sticker.hint}`}
                >
                  {earned ? (
                    <Bouncy active={picked === sticker.id}>
                      <Image source={STICKER_IMAGES[sticker.id]} style={{ width: slot * 0.72, height: slot * 0.72 }} resizeMode="contain" />
                    </Bouncy>
                  ) : (
                    <Image source={STICKER_SLOT_IMAGE} style={{ width: slot * 0.72, height: slot * 0.72, opacity: locked ? 0.45 : 1 }} resizeMode="contain" />
                  )}
                  <Text style={styles.slotLabel} numberOfLines={2}>
                    {earned ? sticker.label : picked === sticker.id ? sticker.hint : ''}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      </SafeAreaView>
    </ImageBackground>
  );
};

const titleCase = (name: string) => name.charAt(0) + name.slice(1).toLowerCase();

const Pet: React.FC<{ emoji: string }> = ({ emoji }) => {
  const bob = useSharedValue(0);
  useEffect(() => {
    bob.value = withRepeat(withSequence(withTiming(-8, { duration: 700 }), withTiming(0, { duration: 700 })), -1);
  }, [bob]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: bob.value }] }));
  return <Animated.Text style={[styles.pet, style]} accessibilityLabel="Your pet">{emoji}</Animated.Text>;
};

const Bouncy: React.FC<{ active: boolean; children: React.ReactNode }> = ({ active, children }) => {
  const scale = useSharedValue(1);
  useEffect(() => {
    if (active) scale.value = withSequence(withTiming(1.3, { duration: 140 }), withTiming(1, { duration: 200 }));
  }, [active, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, height: 56, gap: 12 },
  back: { width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFFAA' },
  title: { flex: 1, fontSize: 26, fontWeight: '900', color: '#59417C' },
  count: { fontSize: 18, fontWeight: '800', color: '#59417C' },
  body: { padding: 16, gap: 16, alignItems: 'center' },
  bodyLandscape: { flexDirection: 'row', alignItems: 'flex-start', paddingTop: 4 },
  petCard: { backgroundColor: '#FFFFFF', borderRadius: 28, padding: 16, alignItems: 'center', gap: 6, borderWidth: 3, borderColor: '#FFD34D' },
  pet: { fontSize: 84 },
  petName: { fontSize: 20, fontWeight: '900', color: '#59417C', textAlign: 'center' },
  petLine: { fontSize: 14, color: '#7F8C8D', textAlign: 'center' },
  growBar: { width: '100%', height: 14, borderRadius: 7, backgroundColor: '#F0E6FA', overflow: 'hidden', marginTop: 6 },
  growFill: { height: '100%', backgroundColor: '#8BD17C', borderRadius: 7 },
  growHint: { fontSize: 12, color: '#7F8C8D', textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  slot: { borderRadius: 22, alignItems: 'center', justifyContent: 'center', padding: 4 },
  slotEarned: { backgroundColor: '#FFFFFF', borderWidth: 4, borderColor: '#FFFFFF', shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 4 },
  slotEmpty: { backgroundColor: '#FFFFFF55' },
  slotLabel: { fontSize: 11, fontWeight: '700', color: '#59417C', textAlign: 'center' },
});
