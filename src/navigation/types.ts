import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';

export type RootStackParamList = {
  Home: undefined;
  Play: { letter?: string };
  ImageMode: { letter?: string };
  WorldMap: undefined;
  BubblePop: undefined;
  Settings: { initialTab?: 'game' | 'progress' | 'subs' | 'help' };
  LetterTracing: { letter?: string };
  CleanLetter: { letter?: string };
  MusicTiles: { letter?: string };
  LetterPeekaboo: { letter?: string };
  LetterImageLanes: { letter?: string };
  ColorDressUp: undefined;
  AlphabetBingo: undefined;
  StickerBook: undefined;
  HungryMonster: undefined;
  MemoryCards: undefined;
  AlphabetTrain: undefined;
  StarCatcher: undefined;
  EchoDrums: undefined;
  LetterGarden: undefined;
  Paywall: { initialAction?: string; parentApprovedRestore?: boolean; lockedActivity?: string } | undefined;
};

export type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export type BaseScreenProps<T extends keyof RootStackParamList> = {
  navigation: NavigationProp;
  route: RouteProp<RootStackParamList, T>;
};
