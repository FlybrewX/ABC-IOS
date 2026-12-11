import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ImageBackground,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  ErrorCode,
  endConnection,
  fetchProducts,
  finishTransaction,
  getAvailablePurchases,
  initConnection,
  purchaseErrorListener,
  purchaseUpdatedListener,
  requestPurchase,
  restorePurchases,
  type Product,
  type ProductSubscription,
  type Purchase,
} from 'expo-iap';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { PrimaryButton } from '../components/PrimaryButton';
import { loadSettings, saveSettings } from '../storage/settings';
import { hasFullAccess, PAID_ACTIVITY_NAMES, TOTAL_ACTIVITIES } from '../config/access';
import { useParentalGate } from '../components/ParentalGate';

const PAYWALL_HERO = require('../../assets/images/ui/paywall-hero-14.png');
const UNLOCKED_CELEBRATION = require('../../assets/images/ui/unlocked-celebration.png');
import {
  getConfiguredUnlockProductIds,
  getPlatformUnlockProductId,
  getUnlockConfigurationHelp,
  isUnlockPurchaseConfigured,
} from '../config/purchases';
import { loadPriceGroup } from '../storage/priceGroup';

import { NavigationProp, BaseScreenProps } from '../navigation/types';

type UnlockProductKind = 'in-app' | 'subs';
type UnlockProduct = (Product | ProductSubscription) & { platform?: string };

interface PaywallScreenProps extends BaseScreenProps<'Paywall'> {}

export const PaywallScreen: React.FC<PaywallScreenProps> = ({
  navigation,
  route,
}) => {
  const [isPaid, setIsPaid] = useState(false);
  const [product, setProduct] = useState<UnlockProduct | null>(null);
  const [productType, setProductType] = useState<UnlockProductKind>('in-app');
  const [isStoreReady, setIsStoreReady] = useState(false);
  const [isLoadingStore, setIsLoadingStore] = useState(true);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [storeMessage, setStoreMessage] = useState('');

  const configuredProductIds = getConfiguredUnlockProductIds();
  // Starts as the base product; the store load swaps in this family's price-test product.
  const [platformProductId, setPlatformProductId] = useState(() => getPlatformUnlockProductId());
  const isPurchaseConfigured = isUnlockPurchaseConfigured();
  const didAutoRestore = useRef(false);
  const lockedActivity = route?.params?.lockedActivity;
  const { width, height } = useWindowDimensions();
  // The hero is 2:1; keep it short on landscape phones so the price stays near the top.
  const heroWidth = Math.min(600, width - 48, height * 0.42 * 2);
  const processedTransactions = useRef(new Set<string>());
  const purchaseReady =
    isPurchaseConfigured &&
    isStoreReady &&
    !!platformProductId &&
    !!product &&
    !isLoadingStore;

  useEffect(() => {
    loadSettings().then((settings) => setIsPaid(hasFullAccess(settings)));
  }, []);

  const getUnlockProductKind = (
    unlockProduct: UnlockProduct | null
  ): UnlockProductKind => (unlockProduct?.type === 'subs' ? 'subs' : 'in-app');

  const getAndroidSubscriptionOfferToken = (
    unlockProduct: UnlockProduct | null
  ) => {
    if (
      !unlockProduct ||
      unlockProduct.type !== 'subs' ||
      unlockProduct.platform !== 'android'
    ) {
      return null;
    }

    return unlockProduct.subscriptionOfferDetailsAndroid?.[0]?.offerToken ?? null;
  };

  const getPriceLabel = () => {
    if (!product?.displayPrice) {
      return productType === 'subs' ? 'Subscription' : 'One-time purchase';
    }

    return productType === 'subs'
      ? `Subscription price ${product.displayPrice}`
      : `One-time purchase: ${product.displayPrice}`;
  };

  const parentGate = useParentalGate();
  const showParentalGate = (message: string, onSuccess: () => void) => {
    parentGate.ask(message, onSuccess);
  };

  const openPrivacyPolicy = () => {
    showParentalGate('Please solve to open Privacy Policy:', () => {
      Linking.openURL('https://flybrewx.github.io/ABC-IOS/privacy.html');
    });
  };

  const openTermsOfService = () => {
    showParentalGate('Please solve to open Terms of Service:', () => {
      Linking.openURL('https://flybrewx.github.io/ABC-IOS/terms.html');
    });
  };

  const matchesUnlockProduct = (productId?: string | null) =>
    !!productId && configuredProductIds.includes(productId);

  const persistPaidStatus = async () => {
    const settings = await loadSettings();
    if (!settings.isPaid) {
      await saveSettings({ ...settings, isPaid: true });
    }

    setIsPaid(true);
  };

  const finalizeUnlockPurchase = async (purchase: Purchase) => {
    const transactionKey =
      purchase.transactionId || purchase.purchaseToken || purchase.id;

    if (!processedTransactions.current.has(transactionKey)) {
      processedTransactions.current.add(transactionKey);
      try {
        await finishTransaction({ purchase, isConsumable: false });
      } catch (error) {
        console.warn('[Paywall] Failed to finish transaction:', error);
      }
    }

    await persistPaidStatus();
  };

  const syncOwnedPurchases = async () => {
    const purchases = await getAvailablePurchases();
    const ownedPurchase = purchases.find((purchase) =>
      matchesUnlockProduct(purchase.productId)
    );

    if (!ownedPurchase) {
      return false;
    }

    await finalizeUnlockPurchase(ownedPurchase);
    return true;
  };

  const hydrateStore = async () => {
    setIsLoadingStore(true);

    if (!isPurchaseConfigured) {
      setProduct(null);
      setProductType('in-app');
      setStoreMessage(getUnlockConfigurationHelp());
      setIsStoreReady(false);
      setIsLoadingStore(false);
      return;
    }

    try {
      await initConnection();
      setIsStoreReady(true);

      const products = ((await fetchProducts({
        skus: configuredProductIds,
        type: 'all',
      })) ?? []) as UnlockProduct[];

      // Offer this family's price-test product; if the store doesn't return it
      // (not approved yet, or test switched off), fall back to the base product.
      const offeredProductId = getPlatformUnlockProductId(await loadPriceGroup());
      const baseProductId = getPlatformUnlockProductId();
      const unlockProduct =
        products.find((item) => item.id === offeredProductId) ??
        products.find((item) => item.id === baseProductId) ??
        null;
      setPlatformProductId(unlockProduct?.id ?? offeredProductId);
      const resolvedProductType = getUnlockProductKind(unlockProduct);

      setProduct(unlockProduct);
      setProductType(resolvedProductType);

      if (!unlockProduct) {
        setStoreMessage(
          'The App Store product is not available yet. Confirm the product ID in app.json matches App Store Connect and that the product is approved for this build.'
        );
      } else {
        setStoreMessage('');
      }

      await syncOwnedPurchases();
    } catch (error: any) {
      const message = String(error?.message ?? '');
      const nativeMissing = message.includes("Cannot find native module 'ExpoIap'");
      if (nativeMissing) {
        console.warn('[Paywall] expo-iap native module missing (Expo Go does not include native IAP). Use a development/TestFlight build to test purchases.');
      } else {
        console.warn('[Paywall] Store setup failed:', error);
      }
      setIsStoreReady(false);
      setStoreMessage(
        nativeMissing
          ? 'In-App Purchases are unavailable in this build (Expo Go does not include native IAP). Run a development or TestFlight build to test purchases.'
          : 'The App Store is not ready right now. Try again from a development build, TestFlight, or the App Store review build.'
      );
    } finally {
      setIsLoadingStore(false);
    }
  };

  useEffect(() => {
    let purchaseUpdateSubscription: { remove: () => void } | null = null;
    let purchaseErrorSubscription: { remove: () => void } | null = null;

    try {
      purchaseUpdateSubscription = purchaseUpdatedListener(
        async (purchase: Purchase) => {
          if (!matchesUnlockProduct(purchase.productId)) {
            return;
          }

          setIsPurchasing(false);
          await finalizeUnlockPurchase(purchase);
          Alert.alert('Thank You!', `All ${TOTAL_ACTIVITIES} games are now unlocked!`, [
            { text: 'OK', onPress: () => navigation.goBack() },
          ]);
        }
      );

      purchaseErrorSubscription = purchaseErrorListener(
        (error) => {
          setIsPurchasing(false);

          if (error.code === ErrorCode.UserCancelled) {
            return;
          }

          Alert.alert(
            'Purchase Unavailable',
            error.message || 'The App Store purchase could not be completed.'
          );
        }
      );

      hydrateStore();
    } catch (error) {
      console.warn('[Paywall] In-App Purchases unavailable (expo-iap native module missing). Run a development build to enable purchases.', error);
      setIsStoreReady(false);
      setIsLoadingStore(false);
      setStoreMessage(
        'In-App Purchases are unavailable in this build (Expo Go does not include native IAP). Use a development build or TestFlight build to test purchases.'
      );
    }

    return () => {
      purchaseUpdateSubscription?.remove();
      purchaseErrorSubscription?.remove();
      try {
        endConnection().catch(() => undefined);
      } catch (e) {
        // ignore — native module unavailable
      }
    };
  }, []);

  useEffect(() => {
    if (
      route?.params?.initialAction !== 'restore' ||
      !route.params.parentApprovedRestore ||
      !isStoreReady ||
      didAutoRestore.current
    ) {
      return;
    }

    didAutoRestore.current = true;
    void handleRestorePurchase(true);
  }, [isStoreReady, route?.params?.initialAction, route?.params?.parentApprovedRestore]);

  const beginPurchase = async () => {
    if (!isPurchaseConfigured) {
      Alert.alert('Purchase Setup Needed', getUnlockConfigurationHelp());
      return;
    }

    if (!platformProductId || !product) {
      Alert.alert(
        'Product Not Ready',
        'The App Store product is not available yet. Please confirm the product ID in app.json matches App Store Connect and try again.'
      );
      return;
    }

    if (!isStoreReady) {
      Alert.alert(
        'Store Unavailable',
        'The App Store is still connecting. Please try again in a moment.'
      );
      return;
    }

    setIsPurchasing(true);

    try {
      const androidSubscriptionOfferToken =
        productType === 'subs' ? getAndroidSubscriptionOfferToken(product) : null;

      await requestPurchase({
        request:
          Platform.OS === 'ios'
            ? {
                apple: {
                  sku: platformProductId,
                },
              }
            : {
                google: {
                  skus: [platformProductId],
                  ...(productType === 'subs' && androidSubscriptionOfferToken
                    ? {
                        subscriptionOffers: [
                          {
                            sku: platformProductId,
                            offerToken: androidSubscriptionOfferToken,
                          },
                        ],
                      }
                    : {}),
                },
              },
        type: productType,
      });
    } catch (error) {
      setIsPurchasing(false);
      Alert.alert(
        'Purchase Unavailable',
        error instanceof Error
          ? error.message
          : 'The App Store purchase could not be started.'
      );
    }
  };

  const handlePurchase = async () => {
    showParentalGate(
      `${
        productType === 'subs' ? 'Subscription price is' : 'Unlocking all games costs'
      } ${product?.displayPrice ?? 'the price shown'}. To continue, please solve:`,
      () => {
        void beginPurchase();
      }
    );
  };

  const handleRestorePurchase = async (skipGate = false) => {
    const runRestore = async () => {
      if (!isPurchaseConfigured) {
        Alert.alert('Restore Setup Needed', getUnlockConfigurationHelp());
        return;
      }

      setIsRestoring(true);

      try {
        await restorePurchases();
        const restored = await syncOwnedPurchases();

        if (restored) {
          Alert.alert('Restored', 'Your previous purchase has been restored!', [
            { text: 'OK', onPress: () => navigation.goBack() },
          ]);
          return;
        }

        Alert.alert(
          'Not Found',
          'No previous App Store purchase was found for this Apple ID.'
        );
      } catch (error) {
        Alert.alert(
          'Restore Unavailable',
          error instanceof Error
            ? error.message
            : 'The App Store restore request could not be completed.'
        );
      } finally {
        setIsRestoring(false);
      }
    };

    if (skipGate) {
      await runRestore();
      return;
    }

    showParentalGate('Please solve to restore purchases:', () => {
      void runRestore();
    });
  };

  return (
    <ImageBackground
      source={require('../../assets/images/background.png')}
      style={styles.container}
      resizeMode="cover"
      imageStyle={{ width: '100%', height: '100%' }}
    >
      <View style={styles.overlay} />
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeButton}>
            <Ionicons name="close-circle" size={40} color={colors.textLight} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            {!isPaid && (
              <Image source={PAYWALL_HERO} style={{ width: heroWidth, height: heroWidth / 2 }}
                resizeMode="contain" accessibilityIgnoresInvertColors accessible={false} />
            )}
            <Text style={styles.emoji}>Grown-Ups Only</Text>
            <Text style={styles.title}>Unlock All {TOTAL_ACTIVITIES} Games</Text>
            <Text style={styles.subtitle}>
              {lockedActivity
                ? `${lockedActivity} is part of the full version. One purchase opens every activity for your little learner.`
                : 'One purchase opens every activity in ABC Touch & Move for your little learner.'}
            </Text>

            <View style={styles.benefitsCard}>
              <View style={styles.benefitItem}>
                <Ionicons name="checkmark-circle" size={22} color={colors.success} />
                <Text style={styles.benefitText}>
                  {`${PAID_ACTIVITY_NAMES.length} more games: ${PAID_ACTIVITY_NAMES.slice(0, -1).join(', ')} and ${PAID_ACTIVITY_NAMES[PAID_ACTIVITY_NAMES.length - 1]}`}
                </Text>
              </View>
              <View style={styles.benefitItem}>
                <Ionicons name="checkmark-circle" size={22} color={colors.success} />
                <Text style={styles.benefitText}>Pay once: no subscription and no ads, ever</Text>
              </View>
              <View style={styles.benefitItem}>
                <Ionicons name="checkmark-circle" size={22} color={colors.success} />
                <Text style={styles.benefitText}>Every new game we add is included</Text>
              </View>
            </View>

            <View style={styles.purchaseContainer}>
              {isPaid ? (
                <View style={styles.alreadyUnlocked}>
                  <Image source={UNLOCKED_CELEBRATION} style={styles.celebrationImage}
                    resizeMode="contain" accessible={false} />
                  <Text style={styles.alreadyUnlockedText}>Everything is unlocked!</Text>
                  <Text style={styles.alreadyUnlockedSubtext}>
                    Enjoy the full learning experience.
                  </Text>
                </View>
              ) : (
                <>
                  <Text style={styles.priceText}>
                    {getPriceLabel()}
                  </Text>
                  <PrimaryButton
                    label={isPurchasing ? 'CONTACTING APP STORE...' : 'UNLOCK ALL GAMES'}
                    onPress={handlePurchase}
                    disabled={!purchaseReady || isRestoring}
                    glow={true}
                    style={styles.buyButton}
                  />

                  <TouchableOpacity
                    onPress={() => {
                      void handleRestorePurchase();
                    }}
                    style={styles.restoreButton}
                  >
                    <Text style={styles.restoreText}>
                      {isRestoring ? 'Restoring Purchase...' : 'Restore Previous Purchase'}
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>

            {(isLoadingStore || storeMessage) && (
              <View style={styles.statusCard}>
                {isLoadingStore ? (
                  <View style={styles.loadingRow}>
                    <ActivityIndicator color={colors.primary} />
                    <Text style={styles.statusText}>Connecting to the App Store...</Text>
                  </View>
                ) : (
                  <>
                    <Text style={styles.statusText}>{storeMessage}</Text>
                    {!isPaid && (
                      <TouchableOpacity
                        onPress={() => {
                          void hydrateStore();
                        }}
                        style={styles.retryButton}
                      >
                        <Text style={styles.retryText}>Try App Store Again</Text>
                      </TouchableOpacity>
                    )}
                  </>
                )}
              </View>
            )}

            {!isLoadingStore && isStoreReady && !storeMessage && !isPaid && (
              <Text style={styles.storeReadyText}>
                Purchase is handled securely by Apple through the App Store.
              </Text>
            )}

            <View style={styles.footer}>
              <TouchableOpacity onPress={openPrivacyPolicy}>
                <Text style={styles.footerLink}>Privacy Policy</Text>
              </TouchableOpacity>
              <Text style={styles.footerSeparator}>|</Text>
              <TouchableOpacity onPress={openTermsOfService}>
                <Text style={styles.footerLink}>Terms of Service</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
      {parentGate.element}
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
  },
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.lg,
    alignItems: 'flex-end',
  },
  closeButton: {
    padding: spacing.sm,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  emoji: {
    fontSize: 20,
    marginBottom: spacing.xs,
    fontWeight: '700',
    color: colors.textLight,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.primary,
    textAlign: 'center',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textLight,
    textAlign: 'center',
    marginBottom: spacing.md,
    paddingHorizontal: spacing.lg,
    lineHeight: 18,
  },
  benefitsCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: spacing.md,
    width: '100%',
    maxWidth: 500,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
    marginBottom: spacing.md,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
    gap: spacing.xs,
  },
  benefitText: {
    flexShrink: 1,
    fontSize: 14,
    color: colors.text,
    fontWeight: '600',
  },
  purchaseContainer: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 400,
  },
  priceText: {
    fontSize: 18,
    color: colors.accent,
    marginBottom: spacing.sm,
    fontWeight: '800',
  },
  buyButton: {
    width: '100%',
    height: 50,
    borderRadius: 25,
  },
  restoreButton: {
    marginTop: spacing.md,
    padding: spacing.xs,
  },
  restoreText: {
    fontSize: 12,
    color: colors.textLight,
    textDecorationLine: 'underline',
  },
  retryButton: {
    alignSelf: 'center',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 999,
    backgroundColor: colors.primary + '10',
  },
  retryText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '700',
  },
  statusCard: {
    marginTop: spacing.md,
    maxWidth: 520,
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.primary + '25',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  statusText: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.textLight,
    textAlign: 'center',
  },
  storeReadyText: {
    marginTop: spacing.md,
    fontSize: 12,
    color: colors.textLight,
    textAlign: 'center',
    opacity: 0.85,
  },
  footer: {
    flexDirection: 'row',
    marginTop: spacing.lg,
    gap: spacing.sm,
    opacity: 0.6,
  },
  footerLink: {
    fontSize: 11,
    color: colors.textLight,
    textDecorationLine: 'underline',
  },
  footerSeparator: {
    fontSize: 11,
    color: colors.textLight,
  },
  celebrationImage: { width: 140, height: 140 },
  alreadyUnlocked: {
    backgroundColor: colors.primary + '10',
    borderRadius: 16,
    padding: spacing.lg,
    alignItems: 'center',
    width: '100%',
    borderWidth: 2,
    borderColor: colors.primary + '30',
    borderStyle: 'dashed',
  },
  alreadyUnlockedText: {
    fontSize: 18,
    color: colors.primary,
    marginTop: spacing.sm,
    fontWeight: '800',
  },
  alreadyUnlockedSubtext: {
    fontSize: 13,
    color: colors.textLight,
    marginTop: 4,
    textAlign: 'center',
  },
});
