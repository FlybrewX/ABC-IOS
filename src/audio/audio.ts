import { createAudioPlayer, setAudioModeAsync, AudioPlayer } from 'expo-audio';
import { cancelCheer } from './praise';

let currentSound: AudioPlayer | null = null;
let homeBgPlayer: AudioPlayer | null = null;
let playBgPlayer: AudioPlayer | null = null;
let alphabetSongPlayer: AudioPlayer | null = null;
let sparklePlayer: AudioPlayer | null = null;
let feedbackPlayer: AudioPlayer | null = null;
const feedbackPlayers: { [key: string]: AudioPlayer } = {};
let soundCache: { [key: string]: AudioPlayer } = {};
let introStatusSubscription: { remove: () => void } | null = null;
let introFinishCallback: (() => void) | null = null;

let isAudioInitialized = false;

export const initAudio = async () => {
  if (isAudioInitialized) return;
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'mixWithOthers',
    });
    isAudioInitialized = true;
  } catch (error) {
    console.error('Error initializing audio:', error);
  }
};

export const playBackgroundMusic = async (enabled: boolean, type: 'home' | 'play' = 'home', restart: boolean = false) => {
  console.log(`[Audio] playBackgroundMusic: enabled=${enabled}, type=${type}, restart=${restart}`);
  
  if (!isAudioInitialized) {
    console.log('[Audio] Initializing audio session...');
    await initAudio();
  }

  if (!enabled) {
    console.log(`[Audio] Pausing ${type} bg music`);
    if (type === 'home') {
      homeBgPlayer?.pause();
    } else {
      playBgPlayer?.pause();
    }
    return;
  }

  try {
    if (type === 'home') {
      console.log('[Audio] Starting home background music');
      if (playBgPlayer) {
        try { playBgPlayer.pause(); } catch(e) {}
      }
      if (!homeBgPlayer) {
        console.log('[Audio] Creating homeBgPlayer');
        const musicSource = require('../../assets/sounds/home_bg_music.mp3');
        try {
          homeBgPlayer = createAudioPlayer(musicSource);
          if (homeBgPlayer) homeBgPlayer.loop = true;
        } catch (e) {
          console.error('[Audio] Failed to create homeBgPlayer:', e);
        }
      }
      if (homeBgPlayer) {
        homeBgPlayer.volume = 0.4;
        if (restart) {
          console.log('[Audio] Restarting homeBgPlayer');
          try {
            if (homeBgPlayer.isLoaded) homeBgPlayer.seekTo(0);
          } catch (e) {
            console.warn('[Audio] Failed to seek homeBgPlayer:', e);
          }
        }
        try { 
          // Always check if it's already playing to avoid redundant calls
          if (!homeBgPlayer.playing) homeBgPlayer.play(); 
        } catch(e) { console.error("Play error (home):", e); }
      }
    } else {
      console.log('[Audio] Starting play background music');
      if (homeBgPlayer) {
        try { homeBgPlayer.pause(); } catch(e) {}
      }
      if (!playBgPlayer) {
        console.log('[Audio] Creating playBgPlayer');
        const musicSource = require('../../assets/sounds/bg_music.mp3');
        try {
          playBgPlayer = createAudioPlayer(musicSource);
          if (playBgPlayer) playBgPlayer.loop = true;
        } catch (e) {
          console.error('[Audio] Failed to create playBgPlayer:', e);
        }
      }
      if (playBgPlayer) {
        playBgPlayer.volume = 0.4;
        if (restart) {
          console.log('[Audio] Restarting playBgPlayer');
          try {
            if (playBgPlayer.isLoaded) playBgPlayer.seekTo(0);
          } catch (e) {
            console.warn('[Audio] Failed to seek playBgPlayer:', e);
          }
        }
        try { 
          if (!playBgPlayer.playing) playBgPlayer.play(); 
        } catch(e) { console.error("Play error (play):", e); }
      }
    }
  } catch (error) {
    console.warn(`[Audio] Error playing background music for ${type}:`, error);
  }
};

const LETTER_SOUNDS: { [key: string]: any } = {
  'a': require('../../assets/sounds/a.wav'),
  'b': require('../../assets/sounds/b.wav'),
  'c': require('../../assets/sounds/c.wav'),
  'd': require('../../assets/sounds/d.wav'),
  'e': require('../../assets/sounds/e.wav'),
  'f': require('../../assets/sounds/f.wav'),
  'g': require('../../assets/sounds/g.wav'),
  'h': require('../../assets/sounds/h.wav'),
  'i': require('../../assets/sounds/i.wav'),
  'j': require('../../assets/sounds/j.wav'),
  'k': require('../../assets/sounds/k.wav'),
  'l': require('../../assets/sounds/l.wav'),
  'm': require('../../assets/sounds/m.wav'),
  'n': require('../../assets/sounds/n.wav'),
  'o': require('../../assets/sounds/o.wav'),
  'p': require('../../assets/sounds/p.wav'),
  'q': require('../../assets/sounds/q.wav'),
  'r': require('../../assets/sounds/r.wav'),
  's': require('../../assets/sounds/s.wav'),
  't': require('../../assets/sounds/t.wav'),
  'u': require('../../assets/sounds/u.wav'),
  'v': require('../../assets/sounds/v.wav'),
  'w': require('../../assets/sounds/w.wav'),
  'x': require('../../assets/sounds/x.wav'),
  'y': require('../../assets/sounds/y.wav'),
  'z': require('../../assets/sounds/z.wav'),
  'alphabet-song': require('../../assets/sounds/alphabet-song.mp3'),
  'correct': require('../../assets/sounds/correct.mp3'),
  'success': require('../../assets/sounds/correct.mp3'),
  'wrong': require('../../assets/sounds/wrong.mp3'),
  'sparkle': require('../../assets/sounds/sparkle.mp3'),
};

const WORD_SOUNDS: { [key: string]: any } = {
  'a': require('../../assets/sounds/apple.wav'),
  'b': require('../../assets/sounds/ball.wav'),
  'c': require('../../assets/sounds/cat.wav'),
  'd': require('../../assets/sounds/doll.wav'),
  'e': require('../../assets/sounds/egg.wav'),
  'f': require('../../assets/sounds/fish.wav'),
  'g': require('../../assets/sounds/goat.wav'),
  'h': require('../../assets/sounds/hat.wav'),
  'i': require('../../assets/sounds/icecream.wav'),
  'j': require('../../assets/sounds/jump.wav'),
  'k': require('../../assets/sounds/kite.wav'),
  'l': require('../../assets/sounds/lamb.wav'),
  'm': require('../../assets/sounds/moon.wav'),
  'n': require('../../assets/sounds/net.wav'),
  'o': require('../../assets/sounds/owl.wav'),
  'p': require('../../assets/sounds/pet.wav'),
  'q': require('../../assets/sounds/queen.wav'),
  'r': require('../../assets/sounds/rain.wav'),
  's': require('../../assets/sounds/sun.wav'),
  't': require('../../assets/sounds/train.wav'),
  'u': require('../../assets/sounds/umbrella.wav'),
  'v': require('../../assets/sounds/van.wav'),
  'w': require('../../assets/sounds/whale.wav'),
  'x': require('../../assets/sounds/xylophone.wav'),
  'y': require('../../assets/sounds/yoyo.wav'),
  'z': require('../../assets/sounds/zebra.wav'),
};

export type ScreenIntroId =
  | 'play'
  | 'imageMode'
  | 'bubblePop'
  | 'letterTracing'
  | 'cleanLetter'
  | 'musicTiles'
  | 'peekaboo'
  | 'imageLanes'
  | 'monster'
  | 'memory'
  | 'train'
  | 'catcher'
  | 'drums'
  | 'garden';

const SCREEN_INTRO_SOUNDS: Record<ScreenIntroId, any> = {
  play: require('../../assets/sounds/intro_play.mp3'),
  imageMode: require('../../assets/sounds/intro_imageMode.mp3'),
  bubblePop: require('../../assets/sounds/intro_bubblePop.mp3'),
  letterTracing: require('../../assets/sounds/intro_letterTracing.mp3'),
  cleanLetter: require('../../assets/sounds/intro_cleanLetter.mp3'),
  musicTiles: require('../../assets/sounds/intro_musicTiles.mp3'),
  peekaboo: require('../../assets/sounds/intro_peekaboo.mp3'),
  imageLanes: require('../../assets/sounds/intro_imageLanes.mp3'),
  monster: require('../../assets/sounds/intro_monster.wav'),
  memory: require('../../assets/sounds/intro_memory.wav'),
  train: require('../../assets/sounds/intro_train.wav'),
  catcher: require('../../assets/sounds/intro_catcher.wav'),
  drums: require('../../assets/sounds/intro_drums.wav'),
  garden: require('../../assets/sounds/intro_garden.wav'),
};

const clearIntroStatusSubscription = () => {
  if (introStatusSubscription) {
    try {
      introStatusSubscription.remove();
    } catch (error) {
      console.warn('[Audio] Failed to remove intro subscription:', error);
    }
    introStatusSubscription = null;
  }
};

const clearPendingScreenIntro = () => {
  clearIntroStatusSubscription();
  introFinishCallback = null;
};

const finishPendingScreenIntro = () => {
  const callback = introFinishCallback;
  clearIntroStatusSubscription();
  introFinishCallback = null;
  callback?.();
};

export const getSoundFile = (letter: string) => {
  return LETTER_SOUNDS[letter.toLowerCase()] || null;
};

const getWordSoundFile = (letter: string) => {
  return WORD_SOUNDS[letter.toLowerCase()] || null;
};

export const playWordSound = async (letter: string, enabled: boolean = true, interruptIntro: boolean = true) => {
  if (!enabled) return;

  try {
    const l = `word_${letter.toLowerCase()}`;
    if (interruptIntro) finishPendingScreenIntro();
    
    // Stop current sound if any
    if (currentSound) {
      try {
        currentSound.pause();
        if (currentSound.isLoaded) currentSound.seekTo(0);
      } catch (e) {
        // Silently ignore
      }
    }

    // Reuse cached player if exists
    if (soundCache[l]) {
      currentSound = soundCache[l];
      try {
        if (currentSound.isLoaded) currentSound.seekTo(0);
        if (!currentSound.playing) currentSound.play();
      } catch (e) {
        console.warn(`[Audio] Failed to play cached word sound for ${l}:`, e);
      }
      return;
    }

    const soundSource = getWordSoundFile(letter);
    if (!soundSource) {
      console.warn(`No word sound file found for letter: ${letter}`);
      return;
    }

    try {
      const sound = createAudioPlayer(soundSource);
      if (sound) {
        soundCache[l] = sound;
        currentSound = sound;
        sound.play();
      }
    } catch (createError) {
      console.error(`[Audio] Failed to create sound player for ${letter}:`, createError);
    }
  } catch (error) {
    console.error(`Error playing word sound for letter ${letter}:`, error);
  }
};

const FEEDBACK_KEYS = new Set(['correct', 'success', 'wrong']);

export const playLetterSound = async (letter: string, enabled: boolean = true, interruptIntro: boolean = true) => {
  if (!enabled) return;
  // Chimes get their own players, so a letter or word spoken right after doesn't cut them off.
  if (FEEDBACK_KEYS.has(letter.toLowerCase())) return playFeedbackSound(letter.toLowerCase(), enabled);

  try {
    const l = letter.toLowerCase();
    if (interruptIntro) finishPendingScreenIntro();
    
    // Stop current letter sound if any
    if (currentSound) {
      try {
        currentSound.pause();
        if (currentSound.isLoaded) currentSound.seekTo(0);
      } catch (e) {
        // Silently ignore if pause/seek fails
      }
    }

    // Reuse cached player if exists
    if (soundCache[l]) {
      currentSound = soundCache[l];
      try {
        if (currentSound.isLoaded) currentSound.seekTo(0);
        if (!currentSound.playing) currentSound.play();
      } catch (e) {
        console.warn(`[Audio] Failed to play cached sound for ${l}:`, e);
      }
      return;
    }

    const soundSource = getSoundFile(letter);
    if (!soundSource) {
      console.warn(`No sound file found for letter: ${letter}`);
      return;
    }

    try {
      const sound = createAudioPlayer(soundSource);
      if (sound) {
        soundCache[l] = sound;
        currentSound = sound;
        sound.play();
      }
    } catch (createError) {
      console.error(`[Audio] Failed to create sound player for ${letter}:`, createError);
    }
  } catch (error) {
    console.error(`Error playing sound for letter ${letter}:`, error);
  }
};

export const playScreenIntro = async (
  introId: ScreenIntroId,
  enabled: boolean = true,
  onFinish?: () => void
) => {
  if (!enabled) {
    onFinish?.();
    return;
  }

  try {
    if (!isAudioInitialized) {
      await initAudio();
    }

    clearPendingScreenIntro();

    if (currentSound) {
      try {
        currentSound.pause();
        if (currentSound.isLoaded) currentSound.seekTo(0);
      } catch (error) {
        console.warn('[Audio] Failed to stop current sound before intro:', error);
      }
    }

    const cacheKey = `intro_${introId}`;
    const soundSource = SCREEN_INTRO_SOUNDS[introId];

    if (!soundCache[cacheKey]) {
      soundCache[cacheKey] = createAudioPlayer(soundSource);
    }

    const introPlayer = soundCache[cacheKey];
    currentSound = introPlayer;
    introFinishCallback = onFinish ?? null;

    if (introFinishCallback) {
      introStatusSubscription = introPlayer.addListener('playbackStatusUpdate', status => {
        if (status.didJustFinish) {
          finishPendingScreenIntro();
        }
      });
    }

    try {
      introPlayer.pause();
      if (introPlayer.isLoaded) introPlayer.seekTo(0);
    } catch (error) {
      console.warn(`[Audio] Failed to reset intro player for ${introId}:`, error);
    }

    introPlayer.play();
  } catch (error) {
    console.error(`[Audio] Error playing intro for ${introId}:`, error);
    clearPendingScreenIntro();
    onFinish?.();
  }
};

export const stopSound = async () => {
  cancelCheer();
  clearPendingScreenIntro();
  if (currentSound) {
    try {
      currentSound.pause();
      try {
        currentSound.seekTo(0);
      } catch (e) {
        // Silently ignore if seek fails
      }
      currentSound = null;
    } catch (error) {
      console.error('Error stopping sound:', error);
    }
  }
};

export const stopAlphabetSong = async () => {
  if (alphabetSongPlayer) {
    try {
      alphabetSongPlayer.pause();
      if (alphabetSongPlayer.isLoaded) alphabetSongPlayer.seekTo(0);
    } catch (error) {
      console.error('Error stopping alphabet song:', error);
    }
  }
};

export const getHomeBgPlayer = () => {
  return homeBgPlayer;
};

export const getAlphabetSongPlayer = () => {
  return alphabetSongPlayer;
};

export const unloadAllSounds = async (keepBackground: boolean = false) => {
  console.log(`[Audio] unloadAllSounds: keepBackground=${keepBackground}`);
  clearPendingScreenIntro();
  if (currentSound) {
    try {
      // Drop the removed player from the cache too, or that letter stays silent afterwards.
      const removed = currentSound;
      Object.keys(soundCache).forEach(key => { if (soundCache[key] === removed) delete soundCache[key]; });
      currentSound.remove();
      currentSound = null;
    } catch (error) {
      console.error('Error unloading sound:', error);
    }
  }

  if (!keepBackground && homeBgPlayer) {
    try {
      homeBgPlayer.remove();
      homeBgPlayer = null;
    } catch (error) {
      console.error('Error unloading home bg player:', error);
    }
  }

  if (!keepBackground && playBgPlayer) {
    try {
      playBgPlayer.remove();
      playBgPlayer = null;
    } catch (error) {
      console.error('Error unloading play bg player:', error);
    }
  }

  if (alphabetSongPlayer) {
    try {
      alphabetSongPlayer.remove();
      alphabetSongPlayer = null;
    } catch (error) {
      console.error('Error unloading alphabet song:', error);
    }
  }

  if (sparklePlayer) {
    try {
      sparklePlayer.remove();
      sparklePlayer = null;
    } catch (error) {
      console.error('Error unloading sparkle player:', error);
    }
  }

  Object.keys(feedbackPlayers).forEach(key => {
    try { feedbackPlayers[key].remove(); } catch (error) {}
    delete feedbackPlayers[key];
  });
  feedbackPlayer = null;
};

export const playSparkleSound = async (enabled: boolean = true) => {
  if (!enabled) return;
  try {
    if (!sparklePlayer) {
      sparklePlayer = createAudioPlayer(require('../../assets/sounds/sparkle.mp3'));
    }
    try { if (sparklePlayer?.isLoaded) sparklePlayer.seekTo(0); } catch (e) {}
    sparklePlayer?.play();
  } catch (error) {
    console.error('Error playing sparkle sound:', error);
  }
};

export const playFeedbackSound = async (type: 'correct' | 'wrong' | string, enabled: boolean = true) => {
  if (!enabled) return;
  try {
    const key = type === 'success' ? 'correct' : type;
    const soundSource = LETTER_SOUNDS[key] || null;
    if (!soundSource) return;

    let player = feedbackPlayers[key];
    if (!player) {
      player = createAudioPlayer(soundSource);
      feedbackPlayers[key] = player;
    } else {
      try { if (player.isLoaded) player.seekTo(0); } catch (e) {}
    }
    feedbackPlayer = player;
    player.play();
  } catch (error) {
    console.error(`Error playing feedback sound ${type}:`, error);
  }
};

export const playAlphabetSong = async (enabled: boolean = true, onFinish?: () => void) => {
  if (!enabled) {
    onFinish?.();
    return;
  }
  try {
    if (alphabetSongPlayer) {
      alphabetSongPlayer.pause();
      alphabetSongPlayer.remove();
      alphabetSongPlayer = null;
    }
    const musicSource = require('../../assets/sounds/alphabet-song.mp3');
    try {
      alphabetSongPlayer = createAudioPlayer(musicSource);
    } catch (createError) {
      console.error('[Audio] Failed to create alphabet song player:', createError);
      onFinish?.();
      return;
    }
    
    if (onFinish) {
      try {
        const subscription = alphabetSongPlayer.addListener('playbackStatusUpdate', (status) => {
          if (status.didJustFinish) {
            onFinish();
            subscription.remove();
          }
        });
      } catch (subError) {
        console.warn('[Audio] Failed to add playback listener:', subError);
      }
    }

    try {
      if (alphabetSongPlayer && !alphabetSongPlayer.playing) {
        alphabetSongPlayer.play();
      }
    } catch (playError) {
      console.error('Error calling play on alphabet song:', playError);
      onFinish?.();
    }
  } catch (error) {
    console.error('Error playing alphabet song:', error);
    onFinish?.();
  }
};
