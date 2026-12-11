// Price test: each family is randomly shown one of two Unlock All products, once and for good.
//   group 'a' -> base product   (com.flybrewx.abc.fullunlock,   $4.99)
//   group 'b' -> test product   (com.flybrewx.abc.fullunlock.b, $6.99)
// Prices live in App Store Connect. Read the result there: Sales and Trends, units and
// proceeds per product. With a 50/50 split, the product with more proceeds wins.
// No analytics: nothing leaves the device.

// Set to false to end the test: everyone then sees the base product. Families who
// already bought either product keep their unlock.
export const PRICE_TEST_ENABLED = true;

export type PriceGroup = 'a' | 'b';

export const isPriceGroup = (value: unknown): value is PriceGroup => value === 'a' || value === 'b';

/** Picks a group with a 50/50 chance; random is injectable for tests. */
export const drawPriceGroup = (random: () => number = Math.random): PriceGroup =>
  random() < 0.5 ? 'a' : 'b';

/** The product this family should be offered. Falls back to the base product. */
export const unlockProductIdFor = (
  group: PriceGroup | undefined,
  baseProductId: string,
  testProductId: string,
  testEnabled: boolean = PRICE_TEST_ENABLED
) => (testEnabled && group === 'b' && testProductId ? testProductId : baseProductId);
