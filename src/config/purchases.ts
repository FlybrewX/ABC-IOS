import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { PriceGroup, unlockProductIdFor } from './priceTest';

type PurchaseConfig = {
  iosFullUnlockProductId?: string;
  /** Same unlock at the test price; see priceTest.ts. */
  iosPriceTestProductId?: string;
  androidFullUnlockProductId?: string;
};

const PLACEHOLDER_PREFIX = 'SET_';

const extra = (Constants.expoConfig?.extra ?? {}) as {
  iap?: PurchaseConfig;
};

const iosProductId = extra.iap?.iosFullUnlockProductId?.trim() ?? '';
const androidProductId = extra.iap?.androidFullUnlockProductId?.trim() ?? '';
const iosTestProductIdRaw = extra.iap?.iosPriceTestProductId?.trim() ?? '';

export const isPlaceholderProductId = (productId: string) =>
  !productId || productId.startsWith(PLACEHOLDER_PREFIX);

const iosTestProductId = isPlaceholderProductId(iosTestProductIdRaw) ? '' : iosTestProductIdRaw;

/** The product to offer: the price-test product for group 'b' on iOS, else the base one. */
export const getPlatformUnlockProductId = (group?: PriceGroup) => {
  if (Platform.OS === 'ios') {
    return unlockProductIdFor(group, iosProductId, iosTestProductId);
  }

  if (Platform.OS === 'android') {
    return androidProductId;
  }

  return '';
};

/** Every product that unlocks the app: owning any one of them counts as paid. */
export const getConfiguredUnlockProductIds = () =>
  [iosProductId, iosTestProductId, androidProductId].filter(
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
