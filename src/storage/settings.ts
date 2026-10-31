import AsyncStorage from '@react-native-async-storage/async-storage';

export type DifficultyLevel = 'easy' | 'mid' | 'hard';

export const FREE_GAMES_LIMIT = 5;

export interface AppSettings {
  soundEnabled: boolean;
  bgMusicEnabled: boolean;
  letterSize: number;
  gamesPlayed: number;
  isPaid: boolean;
  difficulty: DifficultyLevel;
}

const SETTINGS_KEY = '@abc_touch_move_settings';

const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  bgMusicEnabled: true,
  letterSize: 150,
  gamesPlayed: 0,
  isPaid: false,
  difficulty: 'easy',
};

export const loadSettings = async (): Promise<AppSettings> => {
  try {
    const stored = await AsyncStorage.getItem(SETTINGS_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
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
