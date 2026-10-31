import Constants from 'expo-constants';
import { Platform } from 'react-native';

type PurchaseConfig = {
  iosFullUnlockProductId?: string;
  androidFullUnlockProductId?: string;
};

const PLACEHOLDER_PREFIX = 'SET_';

const extra = (Constants.expoConfig?.extra ?? {}) as {
  iap?: PurchaseConfig;
};

const iosProductId = extra.iap?.iosFullUnlockProductId?.trim() ?? '';
const androidProductId = extra.iap?.androidFullUnlockProductId?.trim() ?? '';

export const isPlaceholderProductId = (productId: string) =>
  !productId || productId.startsWith(PLACEHOLDER_PREFIX);

export const getPlatformUnlockProductId = () => {
  if (Platform.OS === 'ios') {
    return iosProductId;
  }

  if (Platform.OS === 'android') {
    return androidProductId;
  }

  return '';
};

export const getConfiguredUnlockProductIds = () =>
  [iosProductId, androidProductId].filter(
    (productId, index, arr) =>
      productId.length > 0 &&
      !isPlaceholderProductId(productId) &&
      arr.indexOf(productId) === index
  );

export const isUnlockPurchaseConfigured = () =>
  !isPlaceholderProductId(getPlatformUnlockProductId());

export const getUnlockConfigurationHelp = () => {
  if (Platform.OS === 'ios') {
    return 'Set expo.extra.iap.iosFullUnlockProductId in app.json to your App Store Connect product ID.';
  }

  if (Platform.OS === 'android') {
    return 'Set expo.extra.iap.androidFullUnlockProductId in app.json to your Play Console product ID.';
  }

  return 'In-app purchases are only available on iOS and Android builds.';
};
