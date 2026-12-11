import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { BingoIcon } from './BingoIcon';

type Props = {
  won: boolean;
  praise: string;
  marks: number;
  lineSize: number;
  onPlayAgain: () => void;
  onResume: () => void;
  onChangeOptions: () => void;
  onHome: () => void;
  onDismiss: () => void;
};

export const BingoRoundOverlay: React.FC<Props> = ({
  won, praise, marks, lineSize, onPlayAgain, onResume, onChangeOptions, onHome, onDismiss,
}) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const landscape = width > height;
  const availableHeight = height - insets.top - insets.bottom;
  const compact = availableHeight < 500 || width < 600;
  const padding = compact ? 10 : 20;
  const iconSize = compact ? availableHeight < 340 ? 52 : 68 : 104;
  const actionIconSize = compact ? 40 : 72;
  const scale = useSharedValue(0.96);
  const [focusedAction, setFocusedAction] = useState<string | null>(null);

  useEffect(() => {
    scale.value = withSequence(withTiming(1.02, { duration: 170 }), withTiming(1, { duration: 140 }));
    return () => cancelAnimation(scale);
  }, [scale]);
  const animation = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const actions: {
    id: string; label: string; spokenLabel: string; icon: keyof typeof Ionicons.glyphMap;
    color: string; background: string; onPress: () => void;
  }[] = [
    { id: 'again', label: won ? 'Play Again' : 'Continue', spokenLabel: won ? 'Play Again' : 'Continue',
      icon: 'play-circle', color: '#B74D60', background: '#FFE2DC', onPress: won ? onPlayAgain : onResume },
    { id: 'options', label: 'Change Options', spokenLabel: 'Change Options', icon: 'grid',
      color: '#238477', background: '#DDF5ED', onPress: onChangeOptions },
    { id: 'home', label: 'Main Menu', spokenLabel: 'Back to Main Menu', icon: 'home',
      color: '#7353A4', background: '#EDE3FF', onPress: onHome },
  ];

  return (
    <View style={[styles.backdrop, {
      paddingTop: insets.top + padding, paddingBottom: insets.bottom + padding,
      paddingLeft: insets.left + padding, paddingRight: insets.right + padding,
    }]} role="dialog" aria-modal accessibilityViewIsModal
      accessibilityLabel={won ? 'Bingo complete' : 'Game paused'}
      onAccessibilityEscape={onDismiss} testID="bingo-round-overlay">
      <View style={[styles.panel, compact && styles.panelCompact]} nativeID="bingo-toolbar-modal" testID="bingo-round-panel">
        <Animated.View style={[styles.heading, compact && styles.headingCompact, animation]}>
          <BingoIcon size={iconSize} />
          <View style={styles.headingCopy}>
            <View style={styles.titleRow}>
              <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit
                style={[styles.title, compact && styles.titleCompact]}>{won ? 'BINGO!' : 'A little break'}</Text>
              {won && <View style={styles.stars} accessible={false}>
                {[0, 1, 2].map(star => <Ionicons key={star} name="star" size={compact ? 18 : 28} color="#F2B735" />)}
              </View>}
            </View>
            <Text numberOfLines={2} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}
              style={[styles.praise, compact && styles.praiseCompact]} testID="bingo-win-praise">
              {won ? praise : 'Your board is saved.'}
            </Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.progress}>
              {won ? `${marks} letters found · ${lineSize} in a line` : 'Continue when you’re ready.'}
            </Text>
          </View>
        </Animated.View>
        <View style={[styles.actions, landscape ? styles.actionsLandscape : styles.actionsPortrait]} testID="bingo-round-actions">
          {actions.map(action => (
            <Pressable key={action.id} accessibilityRole="button" accessibilityLabel={action.spokenLabel}
              onPress={action.onPress} testID={`bingo-round-${action.id}`}
              onFocus={() => setFocusedAction(action.id)} onBlur={() => setFocusedAction(null)}
              style={({ pressed }) => [styles.action,
                !landscape && styles.actionPortrait, compact && styles.actionCompact,
                { backgroundColor: action.background, borderColor: pressed || focusedAction === action.id ? action.color : '#FFFFFF' },
                pressed && styles.actionPressed,
              ]}>
              <View style={[styles.actionIcon, { width: actionIconSize + 20, height: actionIconSize + 20, borderRadius: actionIconSize }]}>
                <Ionicons name={action.icon} size={actionIconSize} color={action.color} />
              </View>
              <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8} maxFontSizeMultiplier={1.2}
                style={[styles.actionLabel, compact && styles.actionLabelCompact,
                  !landscape && styles.actionLabelPortrait, { color: action.color }]}>{action.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, zIndex: 100, backgroundColor: '#EAE1FA', alignItems: 'center' },
  panel: { flex: 1, width: '100%', maxWidth: 1200, minHeight: 0, backgroundColor: '#FFFEF8', borderRadius: 30, borderWidth: 3, borderColor: '#FFFFFF', padding: 24, gap: 22 },
  panelCompact: { padding: 12, gap: 12, borderRadius: 24 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 22, paddingHorizontal: 10 },
  headingCompact: { gap: 12, paddingHorizontal: 4 },
  headingCopy: { flex: 1, minWidth: 0, maxWidth: 650, gap: 3 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  title: { flexShrink: 1, fontSize: 52, lineHeight: 60, fontWeight: '900', color: '#65458E' },
  titleCompact: { fontSize: 32, lineHeight: 37 },
  stars: { flexDirection: 'row', gap: 4 },
  praise: { fontSize: 30, lineHeight: 36, fontWeight: '800', color: '#8F4E72' },
  praiseCompact: { fontSize: 21, lineHeight: 26 },
  progress: { fontSize: 13, lineHeight: 18, fontWeight: '700', color: '#75668C' },
  actions: { flex: 1, minHeight: 0, gap: 16 },
  actionsLandscape: { flexDirection: 'row' },
  actionsPortrait: { flexDirection: 'column' },
  action: { flex: 1, minWidth: 0, minHeight: 0, borderRadius: 28, borderWidth: 3, alignItems: 'center', justifyContent: 'center', padding: 20, gap: 16 },
  actionCompact: { padding: 10, gap: 8, borderRadius: 22 },
  actionPortrait: { flexDirection: 'row' },
  actionPressed: { opacity: 0.8 },
  actionIcon: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFFB8' },
  actionLabel: { fontSize: 28, lineHeight: 34, fontWeight: '900', textAlign: 'center' },
  actionLabelCompact: { fontSize: 20, lineHeight: 24 },
  actionLabelPortrait: { flexShrink: 1 },
});
