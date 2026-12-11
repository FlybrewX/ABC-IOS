import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Linking,
  Alert,
  TextInput,
  Image,
} from 'react-native';
import Constants from 'expo-constants';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import { saveSettings, AppSettings, DifficultyLevel, DEFAULT_SETTINGS } from '../storage/settings';
import { loadAccessSettings } from '../storage/accessState';
import { useParentalGate } from '../components/ParentalGate';
import { ParentReport } from '../components/ParentReport';
import { loadProgress, resetProgress, setChildName } from '../storage/progress';
import { cleanChildName, EMPTY_PROGRESS, petStageFor, Progress, STICKERS, totalWins } from '../data/rewards';
import { playLetterSound } from '../audio/audio';
import { FREE_ACTIVITY_IDS, hasFullAccess, PAID_UNLOCK_ENABLED, TOTAL_ACTIVITIES } from '../config/access';

import { NavigationProp, BaseScreenProps } from '../navigation/types';

interface SettingsScreenProps extends BaseScreenProps<'Settings'> {}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ navigation, route }) => {
  const parentGate = useParentalGate();
  const [activeTab, setActiveTab] = useState<'game' | 'progress' | 'subs' | 'help'>(
    route?.params?.initialTab || 'game'
  );
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [progress, setProgress] = useState<Progress>(EMPTY_PROGRESS);
  const [nameDraft, setNameDraft] = useState('');

  useEffect(() => {
    if (activeTab === 'progress') loadProgress().then(setProgress);
  }, [activeTab]);

  useEffect(() => {
    loadProgress().then(p => {
      setProgress(p);
      setNameDraft(p.childName ? p.childName.charAt(0) + p.childName.slice(1).toLowerCase() : '');
    });
  }, []);

  const saveName = async () => {
    const updated = await setChildName(nameDraft);
    setProgress(updated);
  };

  const confirmResetProgress = () => {
    Alert.alert('Start a new sticker book?', "This clears stickers and the pet. The child's name stays.", [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: async () => {
        await resetProgress();
        setProgress(await loadProgress());
      } },
    ]);
  };
  const appVersion = Constants.expoConfig?.version ?? Constants.nativeAppVersion ?? '1.0.0';
  const buildNumber = Constants.nativeBuildVersion ?? Constants.expoConfig?.ios?.buildNumber ?? '';
  const versionLabel = buildNumber ? `${appVersion} (Build ${buildNumber})` : appVersion;
  const fullAccess = hasFullAccess(settings);
  const accessStatus = !PAID_UNLOCK_ENABLED
    ? 'Free'
    : settings.isPaid
      ? 'All Games Unlocked'
      : settings.legacyFreeAccess
        ? 'Unlocked (Early Family)'
        : 'Free Games';

  useEffect(() => {
    loadAccessSettings().then(setSettings);
    // Refresh after returning from the unlock screen.
    return navigation.addListener('focus', () => {
      loadAccessSettings().then(setSettings);
    });
  }, [navigation]);

  const handleSoundToggle = async (value: boolean) => {
    const newSettings = { ...settings, soundEnabled: value };
    setSettings(newSettings);
    await saveSettings(newSettings);
    if (value) {
      playLetterSound('A', true);
    }
  };

  const handleBgMusicToggle = async (value: boolean) => {
    const newSettings = { ...settings, bgMusicEnabled: value };
    setSettings(newSettings);
    await saveSettings(newSettings);
    const { playBackgroundMusic } = require('../audio/audio');
    playBackgroundMusic(value, 'home');
  };

  const handleDifficultyChange = async (value: DifficultyLevel) => {
    const newSettings = { ...settings, difficulty: value };
    setSettings(newSettings);
    await saveSettings(newSettings);
  };

  const handleTestSound = () => {
    playLetterSound('A', settings.soundEnabled);
  };

  const openPrivacyPolicy = () => {
    parentGate.ask('Please solve to open the Privacy Policy:', () => {
      Linking.openURL('https://flybrewx.github.io/ABC-IOS/privacy.html');
    });
  };

  const openTermsOfService = () => {
    parentGate.ask('Please solve to open the Terms of Use:', () => {
      Linking.openURL('https://flybrewx.github.io/ABC-IOS/terms.html');
    });
  };

  const handleContactSupport = () => {
    parentGate.ask('Please solve to contact support:', () => {
      Linking.openURL('mailto:hello@abctouchmove.com?subject=ABC Learning Support');
    });
  };

  const handleRestore = async () => {
    if (!PAID_UNLOCK_ENABLED) return;
    parentGate.ask('Please solve to restore purchases:', () => {
      navigation.navigate('Paywall', {
        initialAction: 'restore',
        parentApprovedRestore: true,
      });
    });
  };

  const handlePurchase = async () => {
    if (!PAID_UNLOCK_ENABLED) return;
    navigation.navigate('Paywall');
  };

  const handleReset = () => {
    Alert.alert(
      "Reset App?",
      "This clears saved settings and locks the paid games again. (Testing Only)",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Reset", 
          style: "destructive",
          onPress: async () => {
            const { resetSettings } = require('../storage/settings');
            await resetSettings();
            const { loadSettings } = require('../storage/settings');
            const s = await loadSettings();
            setSettings(s);
            Alert.alert("Reset Complete", "Paid games are locked again.");
          } 
        }
      ]
    );
  };

  return (
    <LinearGradient
      colors={[colors.background, colors.surface]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity 
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Ionicons name="chevron-back" size={28} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.title}>Settings</Text>
          <View style={{ width: 28 }} />
        </View>

        <View style={styles.tabBar}>
          <TouchableOpacity 
            style={[styles.tabItem, activeTab === 'game' && styles.activeTabItem]} 
            onPress={() => setActiveTab('game')}
          >
            <Ionicons name="game-controller" size={20} color={activeTab === 'game' ? colors.primary : colors.textLight} />
            <Text style={[styles.tabText, activeTab === 'game' && styles.activeTabText]}>Game</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'progress' && styles.activeTabItem]}
            onPress={() => setActiveTab('progress')}
            accessibilityRole="tab"
            testID="settings-tab-progress"
          >
            <Ionicons name="stats-chart" size={20} color={activeTab === 'progress' ? colors.primary : colors.textLight} />
            <Text style={[styles.tabText, activeTab === 'progress' && styles.activeTabText]}>Progress</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.tabItem, activeTab === 'subs' && styles.activeTabItem]} 
            onPress={() => setActiveTab('subs')}
          >
            <Ionicons name={PAID_UNLOCK_ENABLED ? 'key-outline' : 'lock-open-outline'} size={20} color={activeTab === 'subs' ? colors.primary : colors.textLight} />
            <Text style={[styles.tabText, activeTab === 'subs' && styles.activeTabText]}>Access</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.tabItem, activeTab === 'help' && styles.activeTabItem]} 
            onPress={() => setActiveTab('help')}
          >
            <Ionicons name="help-circle" size={20} color={activeTab === 'help' ? colors.primary : colors.textLight} />
            <Text style={[styles.tabText, activeTab === 'help' && styles.activeTabText]}>Help</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          {activeTab === 'progress' && <ParentReport progress={progress} childName={progress.childName} />}

          {activeTab === 'game' && (
            <>
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="happy-outline" size={22} color={colors.primary} />
                  <Text style={styles.sectionTitle}>Your Child</Text>
                </View>
                <View style={styles.settingRow}>
                  <View style={styles.settingLabel}>
                    <Text style={styles.labelText}>First Name</Text>
                    <Text style={styles.labelSubtext}>
                      Games feature these letters. Stored only on this device.
                    </Text>
                  </View>
                  <TextInput
                    value={nameDraft}
                    onChangeText={text => setNameDraft(text.replace(/[^A-Za-z]/g, '').slice(0, 10))}
                    onEndEditing={saveName}
                    onSubmitEditing={saveName}
                    placeholder="e.g. Sara"
                    autoCapitalize="words"
                    autoCorrect={false}
                    maxLength={10}
                    returnKeyType="done"
                    style={styles.nameInput}
                    accessibilityLabel="Child's first name"
                  />
                </View>
                {!!cleanChildName(nameDraft) && (
                  <Text style={styles.labelSubtext}>
                    Name letters: {cleanChildName(nameDraft).split('').join(' ')}
                  </Text>
                )}
                <View style={[styles.settingRow, { marginTop: spacing.sm }]}>
                  <View style={styles.settingLabel}>
                    <Text style={styles.labelText}>Progress</Text>
                    <Text style={styles.labelSubtext}>
                      {totalWins(progress)} games finished · {STICKERS.filter(s => s.earned(progress)).length} of {STICKERS.length} stickers · pet: {petStageFor(progress).name}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={confirmResetProgress} accessibilityRole="button">
                    <Text style={styles.resetLink}>Reset</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="volume-medium-outline" size={22} color={colors.primary} />
                  <Text style={styles.sectionTitle}>Audio</Text>
                </View>
                
                <View style={styles.settingRow}>
                  <View style={styles.settingLabel}>
                    <Text style={styles.labelText}>Sound Effects</Text>
                    <Text style={styles.labelSubtext}>Hear letter names and feedback</Text>
                  </View>
                  <Switch
                    value={settings.soundEnabled}
                    onValueChange={handleSoundToggle}
                    trackColor={{ false: '#767577', true: colors.success + '80' }}
                    thumbColor={settings.soundEnabled ? colors.success : '#f4f3f4'}
                    ios_backgroundColor="#767577"
                  />
                </View>

                <View style={styles.settingRow}>
                  <View style={styles.settingLabel}>
                    <Text style={styles.labelText}>Background Music</Text>
                    <Text style={styles.labelSubtext}>Ambient music during play</Text>
                  </View>
                  <Switch
                    value={settings.bgMusicEnabled}
                    onValueChange={handleBgMusicToggle}
                    trackColor={{ false: '#767577', true: colors.success + '80' }}
                    thumbColor={settings.bgMusicEnabled ? colors.success : '#f4f3f4'}
                    ios_backgroundColor="#767577"
                  />
                </View>

                <TouchableOpacity
                  style={styles.outlineButton}
                  onPress={handleTestSound}
                >
                  <Ionicons name="play-circle-outline" size={20} color={colors.secondary} />
                  <Text style={styles.outlineButtonText}>Test Sound (A)</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="game-controller-outline" size={22} color={colors.primary} />
                  <Text style={styles.sectionTitle}>Gameplay</Text>
                </View>

                <View style={styles.settingRowNoBorder}>
                  <View style={styles.settingLabel}>
                    <Text style={styles.labelText}>Difficulty Level</Text>
                    <Text style={styles.labelSubtext}>Choose how much help to show</Text>
                  </View>
                </View>
                
                <View style={styles.difficultyContainer}>
                  <TouchableOpacity 
                    style={[styles.difficultyButton, settings.difficulty === 'easy' && styles.difficultyButtonActive]}
                    onPress={() => handleDifficultyChange('easy')}
                  >
                    <Text style={[styles.difficultyButtonText, settings.difficulty === 'easy' && styles.difficultyButtonTextActive]}>Easy</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={[styles.difficultyButton, settings.difficulty === 'mid' && styles.difficultyButtonActive]}
                    onPress={() => handleDifficultyChange('mid')}
                  >
                    <Text style={[styles.difficultyButtonText, settings.difficulty === 'mid' && styles.difficultyButtonTextActive]}>Mid</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={[styles.difficultyButton, settings.difficulty === 'hard' && styles.difficultyButtonActive]}
                    onPress={() => handleDifficultyChange('hard')}
                  >
                    <Text style={[styles.difficultyButtonText, settings.difficulty === 'hard' && styles.difficultyButtonTextActive]}>Hard</Text>
                  </TouchableOpacity>
                </View>
                
                <Text style={styles.difficultyDescription}>
                  {settings.difficulty === 'easy' && "Normal mode: Letters auto-fill and hints are visible."}
                  {settings.difficulty === 'mid' && "Medium: Matching letters won't auto-fill. Child must place them."}
                  {settings.difficulty === 'hard' && "Expert: No auto-fill and target letters are hidden (transparent)."}
                </Text>
              </View>
            </>
          )}

          {activeTab === 'subs' && (
            <>
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="star-outline" size={22} color={colors.primary} />
                  <Text style={styles.sectionTitle}>Game Access</Text>
                </View>
                <View style={styles.aboutRow}>
                  <Text style={styles.aboutLabel}>Status</Text>
                  <Text style={[styles.aboutValue, { color: fullAccess ? colors.success : colors.textLight }]}>
                    {accessStatus}
                  </Text>
                </View>
                <Text style={styles.supportDescription}>
                  {fullAccess
                    ? `All ${TOTAL_ACTIVITIES} activities are unlocked, with unlimited play.`
                    : `${FREE_ACTIVITY_IDS.length} of ${TOTAL_ACTIVITIES} activities are free. A one-time purchase unlocks the other ${TOTAL_ACTIVITIES - FREE_ACTIVITY_IDS.length} and every future activity.`}
                </Text>
                {!fullAccess && (
                  <>
                    <TouchableOpacity
                      style={[styles.primaryActionButton, styles.unlockButton, { marginTop: spacing.md }]}
                      onPress={handlePurchase}
                    >
                      <Image source={require('../../assets/images/ui/unlock-key.png')} style={styles.unlockKey} resizeMode="contain" />
                      <Text style={styles.primaryActionButtonText}>Unlock All Games</Text>
                    </TouchableOpacity>
                    
                    <View style={styles.legalFooter}>
                      <TouchableOpacity onPress={openPrivacyPolicy}>
                        <Text style={styles.legalFooterLink}>Privacy Policy</Text>
                      </TouchableOpacity>
                      <Text style={styles.legalFooterSeparator}>|</Text>
                      <TouchableOpacity onPress={openTermsOfService}>
                        <Text style={styles.legalFooterLink}>Terms of Service</Text>
                      </TouchableOpacity>
                    </View>
                  </>
                )}
              </View>

              {PAID_UNLOCK_ENABLED && <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="refresh-circle-outline" size={22} color={colors.primary} />
                  <Text style={styles.sectionTitle}>Account Actions</Text>
                </View>
                <TouchableOpacity 
                  style={styles.menuItem} 
                  onPress={handleRestore}
                >
                  <Ionicons name="cart-outline" size={22} color={colors.text} />
                  <Text style={styles.menuItemText}>Restore Previous Purchase</Text>
                  <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
                </TouchableOpacity>
              </View>}
            </>
          )}

          {activeTab === 'help' && (
            <>
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="mail-outline" size={22} color={colors.primary} />
                  <Text style={styles.sectionTitle}>Support</Text>
                </View>
                <Text style={styles.supportDescription}>
                  Having trouble? Our team is here to help you and your little learner.
                </Text>
                <TouchableOpacity
                  style={styles.primaryActionButton}
                  onPress={handleContactSupport}
                >
                  <Text style={styles.primaryActionButtonText}>Contact Support</Text>
                </TouchableOpacity>
              </View>

              <View style={[styles.section, { marginBottom: 60 }]}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="information-circle-outline" size={22} color={colors.primary} />
                  <Text style={styles.sectionTitle}>About</Text>
                </View>
                
                <View style={styles.aboutRow}>
                  <Text style={styles.aboutLabel}>App Name</Text>
                  <Text style={styles.aboutValue}>ABC Touch & Move</Text>
                </View>
                <View style={styles.aboutRow}>
                  <Text style={styles.aboutLabel}>Version</Text>
                  <Text style={styles.aboutValue}>{versionLabel}</Text>
                </View>
                
                <View style={styles.separator} />
                
                <View style={styles.legalFooter}>
                  <TouchableOpacity onPress={openPrivacyPolicy}>
                    <Text style={styles.legalFooterLink}>Privacy Policy</Text>
                  </TouchableOpacity>
                  <Text style={styles.legalFooterSeparator}>|</Text>
                  <TouchableOpacity onPress={openTermsOfService}>
                    <Text style={styles.legalFooterLink}>Terms of Service</Text>
                  </TouchableOpacity>
                </View>
                
                <Text style={styles.copyrightText}>© 2026 ABC Touch & Move. All rights reserved.</Text>
                
                {__DEV__ && PAID_UNLOCK_ENABLED && (
                  <TouchableOpacity 
                    onPress={handleReset}
                    onLongPress={handleReset}
                    style={{
                      marginTop: 24,
                      marginBottom: 24,
                      alignSelf: 'center',
                      paddingVertical: 12,
                      paddingHorizontal: 20,
                      borderRadius: 12,
                      backgroundColor: '#FF6B6B',
                    }}
                  >
                    <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 16 }}>
                      Reset Trial (Testing)
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
      {parentGate.element}
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: 'transparent',
  },
  backButton: {
    padding: spacing.xs,
    marginLeft: -spacing.xs,
  },
  title: {
    ...typography.h2,
    color: colors.text,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    borderRadius: 12,
    padding: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: 10,
    gap: spacing.xs,
  },
  activeTabItem: {
    backgroundColor: colors.primary + '10',
  },
  tabText: {
    ...typography.body,
    color: colors.textLight,
    fontWeight: '600',
  },
  activeTabText: {
    color: colors.primary,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  nameInput: {
    minWidth: 130, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12,
    borderWidth: 1, borderColor: '#D5DCE3', fontSize: 16, color: colors.text, backgroundColor: '#FFFFFF',
  },
  unlockButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  unlockKey: { width: 28, height: 28 },
  resetLink: { color: colors.danger, fontWeight: '700', fontSize: 15, paddingHorizontal: 8, paddingVertical: 6 },
  section: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  settingRowNoBorder: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  difficultyContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  difficultyButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  difficultyButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  difficultyButtonText: {
    ...typography.body,
    color: colors.textLight,
    fontWeight: '700',
  },
  difficultyButtonTextActive: {
    color: colors.surface,
  },
  difficultyDescription: {
    ...typography.caption,
    color: colors.textLight,
    fontStyle: 'italic',
    marginBottom: spacing.sm,
    lineHeight: 18,
  },
  settingLabel: {
    flex: 1,
    paddingRight: spacing.md,
  },
  labelText: {
    ...typography.bodyLarge,
    color: colors.text,
    fontWeight: '600',
  },
  labelSubtext: {
    ...typography.caption,
    color: colors.textLight,
    marginTop: 2,
  },
  outlineButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.secondary + '40',
    borderRadius: 12,
    paddingVertical: spacing.sm,
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  outlineButtonText: {
    ...typography.body,
    color: colors.secondary,
    fontWeight: '600',
  },
  sizePreviewContainer: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sizeDisplay: {
    width: '100%',
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sizePreview: {
    fontWeight: '800',
    color: colors.primary,
  },
  sizeLabelSmall: {
    ...typography.caption,
    color: colors.textLight,
    marginTop: spacing.xs,
    textTransform: 'uppercase',
  },
  sliderWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  sizeValueText: {
    textAlign: 'center',
    ...typography.body,
    color: colors.text,
    fontWeight: '700',
    marginTop: spacing.sm,
  },
  supportDescription: {
    ...typography.body,
    color: colors.textLight,
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  primaryActionButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: spacing.md,
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryActionButtonText: {
    ...typography.bodyLarge,
    color: colors.surface,
    fontWeight: '700',
  },
  aboutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  aboutLabel: {
    ...typography.body,
    color: colors.textLight,
  },
  aboutValue: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
  },
  separator: {
    height: 1,
    backgroundColor: '#F5F5F5',
    marginVertical: spacing.md,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  menuItemText: {
    flex: 1,
    ...typography.bodyLarge,
    color: colors.text,
    fontWeight: '500',
  },
  copyrightText: {
    ...typography.caption,
    color: colors.textLight,
    textAlign: 'center',
    marginTop: spacing.xl,
    opacity: 0.6,
  },
  legalFooter: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  legalFooterLink: {
    ...typography.caption,
    color: colors.textLight,
    textDecorationLine: 'underline',
    fontWeight: '600',
  },
  legalFooterSeparator: {
    ...typography.caption,
    color: colors.textLight,
    opacity: 0.5,
  },
});
