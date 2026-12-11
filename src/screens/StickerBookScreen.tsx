import React, { useEffect, useState } from 'react';
import { Image, ImageSourcePropType, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { PET_IMAGES } from '../data/iconImages';
import { STICKER_BOOK_BACKGROUND, STICKER_IMAGES, STICKER_SLOT_IMAGE } from '../data/stickerImages';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getStickerBookLayout } from '../utils/stickerBookLayout';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { BaseScreenProps } from '../navigation/types';
import { loadProgress } from '../storage/progress';
import { loadAccessSettings } from '../storage/accessState';
import { EMPTY_PROGRESS, petGrowth, petStageFor, PET_STAGES, Progress, STICKERS } from '../data/rewards';
import { isActivityLocked } from '../config/access';
import * as Haptics from 'expo-haptics';
import { GameBackButton, ScoreBadge } from '../components/GameChrome';

export const StickerBookScreen: React.FC<BaseScreenProps<'StickerBook'>> = ({ navigation }) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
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

  // Leave a gutter on the left for the back button; the book is centred in the rest.
  const gutter = 64;
  const layout = getStickerBookLayout(
    width - insets.left - insets.right - gutter * 2,
    height - insets.top - insets.bottom - 12,
  );
  const { page, slot, gap, labelHeight } = layout;
  const small = page.height < 300;
  // On an iPad the pages are large: grow the left page's text and pet with them.
  const grow = page.height > 420 ? Math.min(1.9, page.height / 360) : 1;
  const big = (size: number) => ({ fontSize: Math.round(size * grow) });
  const earnedCount = STICKERS.filter(s => s.earned(progress)).length;
  const stage = petStageFor(progress);
  const nextStage = PET_STAGES[stage.level + 1];
  const selected = STICKERS.find(s => s.id === picked);

  return (
    <View style={styles.container}>
      <GameBackButton onPress={() => navigation.goBack()} style={[styles.back, { top: insets.top + 10, left: insets.left + 12 }]} />

      <View style={{ width: layout.bookWidth, height: layout.bookHeight }}>
        <Image source={STICKER_BOOK_BACKGROUND} style={{ position: 'absolute', left: 0, top: 0, width: layout.bookWidth, height: layout.bookHeight }} resizeMode="stretch" accessible={false} />

        {/* Left page: title and pet */}
        <View style={[styles.page, styles.leftPage, { left: page.leftX, top: page.top, width: page.width, height: page.height }]}>
          <Text style={[styles.title, small && styles.titleSmall, grow > 1 && big(24)]} numberOfLines={1} adjustsFontSizeToFit>
            My Sticker Book
          </Text>
          <Text style={[styles.count, small && styles.countSmall, grow > 1 && big(14)]}>{earnedCount} / {STICKERS.length} stickers</Text>
          <Pet image={PET_IMAGES[stage.level]} size={Math.min(page.height * 0.3, 90 * grow)} />
          <Text style={[styles.petName, small && styles.petNameSmall, grow > 1 && big(18)]} numberOfLines={1} adjustsFontSizeToFit>
            {progress.childName ? `${titleCase(progress.childName)}'s ${stage.name}` : stage.name}
          </Text>
          <Text style={[styles.petLine, small && styles.petLineSmall, grow > 1 && big(13)]} numberOfLines={2}>
            {selected && !selected.earned(progress)
              ? `To get this sticker: ${selected.hint}`
              : selected && labelHeight === 0 ? `${selected.emoji} ${selected.label}` : stage.line}
          </Text>
          {nextStage && (
            <View style={styles.growBar} accessibilityLabel={`Pet growth ${Math.round(petGrowth(progress) * 100)} percent`}>
              <View style={[styles.growFill, { width: `${Math.round(petGrowth(progress) * 100)}%` }]} />
            </View>
          )}
        </View>

        {/* Right page: the sticker grid (5 × 4, or 4 × 5 on the smallest phones) */}
        <View style={[styles.page, styles.grid, { left: page.rightX, top: page.top, width: page.width, height: page.height, rowGap: gap, columnGap: gap }]}>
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
                style={{ width: slot, alignItems: 'center' }}
                accessibilityRole="button"
                accessibilityLabel={earned ? `${sticker.label} sticker` : `Empty sticker. ${sticker.hint}`}
              >
                {earned ? (
                  <Bouncy active={picked === sticker.id}>
                    {STICKER_IMAGES[sticker.id] ? (
                      <Image source={STICKER_IMAGES[sticker.id]} style={{ width: slot, height: slot }} resizeMode="contain" />
                    ) : (
                      <View style={[styles.emojiSticker, { width: slot, height: slot, borderRadius: slot / 2 }]}>
                        <Text style={{ fontSize: slot * 0.58 }}>{sticker.emoji}</Text>
                      </View>
                    )}
                  </Bouncy>
                ) : (
                  <Image source={STICKER_SLOT_IMAGE} style={{ width: slot, height: slot, opacity: locked ? 0.4 : 0.85 }} resizeMode="contain" />
                )}
                {labelHeight > 0 && (
                  <Text style={[styles.slotLabel, { height: labelHeight, fontSize: small ? 9 : grow > 1 ? 13 : 11 }]} numberOfLines={1}>
                    {earned ? sticker.label : ''}
                  </Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );
};

const titleCase = (name: string) => name.charAt(0) + name.slice(1).toLowerCase();

const Pet: React.FC<{ image: ImageSourcePropType; size: number }> = ({ image, size }) => {
  const bob = useSharedValue(0);
  useEffect(() => {
    bob.value = withRepeat(withSequence(withTiming(-8, { duration: 700 }), withTiming(0, { duration: 700 })), -1);
  }, [bob]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: bob.value }] }));
  return <Animated.Image source={image} style={[{ width: size * 1.2, height: size * 1.2 }, style]} resizeMode="contain" accessibilityLabel="Your pet" />;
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
  container: { flex: 1, backgroundColor: '#9EEFCC', alignItems: 'center', justifyContent: 'center' },
  back: { position: 'absolute', zIndex: 2 },
  emojiSticker: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 3, borderColor: '#FFE08A' },
  page: { position: 'absolute' },
  leftPage: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  title: { fontSize: 24, fontWeight: '900', color: '#59417C', textAlign: 'center' },
  titleSmall: { fontSize: 17 },
  count: { fontSize: 14, fontWeight: '800', color: '#B07A00', textAlign: 'center', marginBottom: 4 },
  countSmall: { fontSize: 11, marginBottom: 0 },
  petName: { fontSize: 18, fontWeight: '900', color: '#59417C', textAlign: 'center' },
  petNameSmall: { fontSize: 14 },
  petLine: { fontSize: 13, color: '#6B5B7B', textAlign: 'center', marginTop: 2 },
  petLineSmall: { fontSize: 10 },
  growBar: { alignSelf: 'stretch', height: 10, borderRadius: 5, backgroundColor: '#EADCF7', overflow: 'hidden', marginTop: 6 },
  growFill: { height: '100%', backgroundColor: '#8BD17C', borderRadius: 5 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', alignContent: 'center', justifyContent: 'center' },
  slotLabel: { fontWeight: '700', color: '#59417C', textAlign: 'center' },
});
