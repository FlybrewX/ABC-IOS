import { useEffect, useState } from 'react';
import { useIsFocused } from '@react-navigation/native';
import type { ActivityId } from '../config/access';
import { loadSettings } from '../storage/settings';
import { loadProgress } from '../storage/progress';
import { playBackgroundMusic, stopSound } from '../audio/audio';

/**
 * Shared set-up for a game screen: sound setting, background music while focused,
 * and how many rounds of this game the child has finished (for the starting level).
 * `ready` turns true once both have loaded.
 */
export const useGameSession = (activity: ActivityId) => {
  const isFocused = useIsFocused();
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [wins, setWins] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!isFocused) return;
    let active = true;
    Promise.all([loadSettings(), loadProgress()]).then(([settings, progress]) => {
      if (!active) return;
      setSoundEnabled(settings.soundEnabled);
      setWins(progress.wins[activity] ?? 0);
      playBackgroundMusic(settings.bgMusicEnabled, 'play');
      setReady(true);
    });
    return () => {
      active = false;
      playBackgroundMusic(false, 'play');
      stopSound();
    };
  }, [activity, isFocused]);

  return { soundEnabled, wins, ready, isFocused };
};
