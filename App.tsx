import React, { useEffect } from 'react';
import * as ScreenOrientation from 'expo-screen-orientation';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { initAudio, unloadAllSounds } from './src/audio/audio';
import { HomeScreen } from './src/screens/HomeScreen';
import { PlayScreen } from './src/screens/PlayScreen';
import { ImageModeScreen } from './src/screens/ImageModeScreen';
import { WorldMapScreen } from './src/screens/ModeMapScreen';
import { BubblePopScreen } from './src/screens/BubblePopScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { PaywallScreen } from './src/screens/PaywallScreen';
import { LetterTracingScreen } from './src/screens/LetterTracingScreen';
import { LetterPeekabooScreen } from './src/screens/LetterPeekabooScreen';
import { LetterImageLanesScreen } from './src/screens/LetterImageLanesScreen';
import { ColorDressUpScreen } from './src/screens/ColorDressUpScreen';
import { AlphabetBingoScreen } from './src/screens/AlphabetBingoScreen';
import { StickerBookScreen } from './src/screens/StickerBookScreen';
import { HungryMonsterScreen } from './src/screens/HungryMonsterScreen';
import { MemoryCardsScreen } from './src/screens/MemoryCardsScreen';
import { AlphabetTrainScreen } from './src/screens/AlphabetTrainScreen';
import { StarCatcherScreen } from './src/screens/StarCatcherScreen';
import { EchoDrumsScreen } from './src/screens/EchoDrumsScreen';
import { LetterGardenScreen } from './src/screens/LetterGardenScreen';
import { RewardOverlay } from './src/components/RewardOverlay';
import { RootStackParamList } from './src/navigation/types';
import { PAID_UNLOCK_ENABLED } from './src/config/access';
import { colors } from './src/theme/colors';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  useEffect(() => {
    const setupApp = async () => {
      try {
        console.log('[App] Initializing audio...');
        await initAudio();
        // Lock to landscape globally
        await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
      } catch (error) {
        console.error('[App] Failed to initialize audio or lock orientation:', error);
      }
    };
    setupApp();

    return () => {
      unloadAllSounds();
    };
  }, []);

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <NavigationContainer>
          <Stack.Navigator
            screenOptions={{
              headerShown: false,
              // Kids drag letters near the screen edge. iOS treats that as "swipe back"
              // and drops them out of the game, so leaving is only by the on-screen back button.
              gestureEnabled: false,
              fullScreenGestureEnabled: false,
            }}
          >
            <Stack.Screen
              name="Home"
              component={HomeScreen}
            />
            <Stack.Screen
              name="Play"
              component={PlayScreen}
            />
            <Stack.Screen
              name="ImageMode"
              component={ImageModeScreen}
            />
            <Stack.Screen
              name="WorldMap"
              component={WorldMapScreen}
            />
            <Stack.Screen
              name="BubblePop"
              component={BubblePopScreen}
            />
            <Stack.Screen
              name="Settings"
              component={SettingsScreen}
            />
            <Stack.Screen
              name="LetterTracing"
              component={LetterTracingScreen}
            />
            <Stack.Screen
              name="LetterPeekaboo"
              component={LetterPeekabooScreen}
            />
            <Stack.Screen
              name="LetterImageLanes"
              component={LetterImageLanesScreen}
            />
            <Stack.Screen
              name="ColorDressUp"
              component={ColorDressUpScreen}
            />
            <Stack.Screen
              name="AlphabetBingo"
              component={AlphabetBingoScreen}
            />
            <Stack.Screen name="StickerBook" component={StickerBookScreen} />
            <Stack.Screen name="HungryMonster" component={HungryMonsterScreen} />
            <Stack.Screen name="MemoryCards" component={MemoryCardsScreen} />
            <Stack.Screen name="AlphabetTrain" component={AlphabetTrainScreen} />
            <Stack.Screen name="StarCatcher" component={StarCatcherScreen} />
            <Stack.Screen name="EchoDrums" component={EchoDrumsScreen} />
            <Stack.Screen name="LetterGarden" component={LetterGardenScreen} />
            {PAID_UNLOCK_ENABLED && (
              <Stack.Screen
                name="Paywall"
                component={PaywallScreen}
                options={{ presentation: 'fullScreenModal' }}
              />
            )}
          </Stack.Navigator>
        </NavigationContainer>
        <RewardOverlay />
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}
