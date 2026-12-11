import { Platform } from 'react-native';
import { getAppTransactionIOS } from 'expo-iap';
import { hasFullAccess, isLegacyAppTransaction } from '../config/access';
import { AppSettings, loadSettings, saveSettings } from './settings';

let appTransactionCheck: Promise<boolean> | null = null;

// Asks StoreKit once per launch which build this Apple ID first downloaded.
const checkLegacyAppTransaction = () => {
  if (!appTransactionCheck) {
    appTransactionCheck = (async () => {
      if (Platform.OS !== 'ios') return false;
      try {
        return isLegacyAppTransaction(await getAppTransactionIOS());
      } catch (error) {
        // Expo Go, iOS < 16, or no network: settings-based detection still applies.
        console.warn('[Access] App transaction unavailable:', error);
        appTransactionCheck = null;
        return false;
      }
    })();
  }
  return appTransactionCheck;
};

/** Loads settings and, if the activities are still locked, checks for an early install. */
export const loadAccessSettings = async (): Promise<AppSettings> => {
  const settings = await loadSettings();
  if (hasFullAccess(settings)) return settings;

  if (await checkLegacyAppTransaction()) {
    const latest = await loadSettings();
    const updated = { ...latest, legacyFreeAccess: true };
    await saveSettings(updated);
    return updated;
  }
  return settings;
};
