import AsyncStorage from '@react-native-async-storage/async-storage';
import { drawPriceGroup, isPriceGroup, PriceGroup } from '../config/priceTest';

// Own key, so screens that save the whole settings object can never overwrite it.
const PRICE_GROUP_KEY = '@abc_touch_move_price_group';

/** This family's price-test group, drawn on the first paywall visit and then kept. */
export const loadPriceGroup = async (): Promise<PriceGroup> => {
  try {
    const stored = await AsyncStorage.getItem(PRICE_GROUP_KEY);
    if (isPriceGroup(stored)) return stored;
    const group = drawPriceGroup();
    await AsyncStorage.setItem(PRICE_GROUP_KEY, group);
    return group;
  } catch (error) {
    console.warn('[PriceTest] Could not load price group:', error);
    return 'a';
  }
};
