import AsyncStorage from '@react-native-async-storage/async-storage';
import { isLegacyStoredSettings, SETTINGS_VERSION } from '../config/access';

export type DifficultyLevel = 'easy' | 'mid' | 'hard';

export interface AppSettings {
  soundEnabled: boolean;
  bgMusicEnabled: boolean;
  letterSize: number;
  gamesPlayed: number;
  isPaid: boolean;
  /** Installed before paid unlock shipped: every activity stays open. */
  legacyFreeAccess: boolean;
  settingsVersion: number;
  difficulty: DifficultyLevel;
}

const SETTINGS_KEY = '@abc_touch_move_settings';

export const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  bgMusicEnabled: true,
  letterSize: 150,
  gamesPlayed: 0,
  isPaid: false,
  legacyFreeAccess: false,
  settingsVersion: SETTINGS_VERSION,
  difficulty: 'easy',
};

export const loadSettings = async (): Promise<AppSettings> => {
  try {
    const stored = await AsyncStorage.getItem(SETTINGS_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (isLegacyStoredSettings(parsed)) {
        const migrated: AppSettings = {
          ...DEFAULT_SETTINGS,
          ...parsed,
          legacyFreeAccess: true,
          settingsVersion: SETTINGS_VERSION,
        };
        await saveSettings(migrated);
        return migrated;
      }
      // Ensure all keys from DEFAULT_SETTINGS exist (e.g. when adding new settings)
      return { ...DEFAULT_SETTINGS, ...parsed };
    }
    return DEFAULT_SETTINGS;
  } catch (error) {
    console.error('Error loading settings:', error);
    return DEFAULT_SETTINGS;
  }
};

export const saveSettings = async (settings: AppSettings) => {
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.error('Error saving settings:', error);
  }
};

export const resetSettings = async () => {
  try {
    await AsyncStorage.removeItem(SETTINGS_KEY);
  } catch (error) {
    console.error('Error resetting settings:', error);
  }
};
