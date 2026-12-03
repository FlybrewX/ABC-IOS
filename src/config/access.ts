// Access model: three activities are free forever; the rest unlock with the one-time
// "Unlock All" purchase. Families who installed before paid unlock shipped keep everything.

// Set to false to make every activity free again (the paywall route is then removed).
export const PAID_UNLOCK_ENABLED = true;

// iOS build number (CFBundleVersion) of the first release that contains paid unlock.
// Anyone whose original App Store download is an older build keeps full access.
// app.json expo.ios.buildNumber must be at least this; tests/access.test.cjs checks it.
export const FIRST_PAID_BUILD = 25;

// Settings saved by builds before paid unlock have no settingsVersion.
export const SETTINGS_VERSION = 2;

export type ActivityId =
  | 'touch'
  | 'image'
  | 'bubble'
  | 'tracing'
  | 'peekaboo'
  | 'lanes'
  | 'dressUp'
  | 'bingo'
  | 'monster'
  | 'memory'
  | 'train'
  | 'catcher'
  | 'drums'
  | 'garden';

/** Every activity on the World Map; its length is the game count shown to parents. */
export const ALL_ACTIVITY_IDS: readonly ActivityId[] = [
  'touch', 'image', 'bubble', 'tracing', 'peekaboo', 'lanes', 'dressUp', 'bingo', 'monster', 'memory', 'train',
  'catcher', 'drums', 'garden',
];
export const TOTAL_ACTIVITIES = ALL_ACTIVITY_IDS.length;

export const FREE_ACTIVITY_IDS: readonly ActivityId[] = ['touch', 'bubble', 'tracing'];

/** What each activity is called on the World Map, for text shown to parents. */
export const ACTIVITY_NAMES: Record<ActivityId, string> = {
  touch: 'Touch & Move',
  image: 'Picture Match',
  bubble: 'Bubble Pop',
  tracing: 'Letter Tracing',
  peekaboo: 'Peekaboo',
  lanes: 'Image Lanes',
  dressUp: 'Color Closet',
  bingo: 'Alphabet Bingo',
  monster: 'Hungry Monster',
  memory: 'Memory Cards',
  train: 'Alphabet Train',
  catcher: 'Star Catcher',
  drums: 'Echo Drums',
  garden: 'Letter Garden',
};

/** The games the purchase opens, in World Map order. */
export const PAID_ACTIVITY_NAMES: readonly string[] = ALL_ACTIVITY_IDS
  .filter(id => !FREE_ACTIVITY_IDS.includes(id))
  .map(id => ACTIVITY_NAMES[id]);

export type AccessState = {
  isPaid: boolean;
  legacyFreeAccess: boolean;
};

export const hasFullAccess = (access: AccessState) =>
  !PAID_UNLOCK_ENABLED || access.isPaid || access.legacyFreeAccess;

export const isActivityFree = (id: ActivityId) => FREE_ACTIVITY_IDS.includes(id);

export const isActivityLocked = (id: ActivityId, access: AccessState) =>
  !isActivityFree(id) && !hasFullAccess(access);

// A stored settings object without settingsVersion was written by a build before paid
// unlock, so that family was already playing the free app: keep everything open for them.
export const isLegacyStoredSettings = (stored: unknown) =>
  typeof stored === 'object' &&
  stored !== null &&
  typeof (stored as { settingsVersion?: unknown }).settingsVersion !== 'number';

// Apple's AppTransaction.originalAppVersion is the CFBundleVersion (build number) of the
// first download for this Apple ID, and survives deleting and reinstalling the app.
// Sandbox and TestFlight report "1.0", so only Production transactions count.
export const isLegacyAppTransaction = (
  transaction: { environment?: string | null; originalAppVersion?: string | null } | null | undefined
) => {
  if (!transaction || transaction.environment !== 'Production') return false;
  const originalBuild = parseInt(String(transaction.originalAppVersion ?? ''), 10);
  return Number.isFinite(originalBuild) && originalBuild < FIRST_PAID_BUILD;
};
