import { useCallback, useEffect, useRef, useState } from 'react';
import { useIsFocused } from '@react-navigation/native';
import type { ActivityId } from '../config/access';
import { loadSettings } from '../storage/settings';
import { loadProgress } from '../storage/progress';
import { playBackgroundMusic, playScreenIntro, stopSound, ScreenIntroId } from '../audio/audio';

/** Longest any spoken intro runs, so a game never waits forever if playback stalls. */
const INTRO_FALLBACK_MS = 6500;

/**
 * Shared set-up for a game screen: sound setting, background music while focused,
 * and how many rounds of this game the child has finished (for the starting level).
 * `ready` turns true once both have loaded.
 *
 * With `introId`, the game's spoken "how to play" plays once when it opens; `introDone`
 * turns true when it ends, so the game can hold its first prompt until then.
 * `playIntro()` plays it again (the "?" button).
 */
export const useGameSession = (activity: ActivityId, introId?: ScreenIntroId) => {
  const isFocused = useIsFocused();
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [wins, setWins] = useState(0);
  const [ready, setReady] = useState(false);
  const [introDone, setIntroDone] = useState(!introId);
  const introPlayed = useRef(false);
  const fallback = useRef<ReturnType<typeof setTimeout> | null>(null);

  const finishIntro = useCallback(() => {
    if (fallback.current) clearTimeout(fallback.current);
    fallback.current = null;
    setIntroDone(true);
  }, []);

  useEffect(() => {
    if (!isFocused) return;
    let active = true;
    Promise.all([loadSettings(), loadProgress()]).then(([settings, progress]) => {
      if (!active) return;
      setSoundEnabled(settings.soundEnabled);
      setWins(progress.wins[activity] ?? 0);
      playBackgroundMusic(settings.bgMusicEnabled, 'play');
      if (introId && !introPlayed.current) {
        introPlayed.current = true;
        if (settings.soundEnabled) {
          fallback.current = setTimeout(finishIntro, INTRO_FALLBACK_MS);
          playScreenIntro(introId, true, () => { if (active) finishIntro(); });
        } else {
          finishIntro();
        }
      }
      setReady(true);
    });
    return () => {
      active = false;
      playBackgroundMusic(false, 'play');
      stopSound();
    };
  }, [activity, finishIntro, introId, isFocused]);

  useEffect(() => () => { if (fallback.current) clearTimeout(fallback.current); }, []);

  const playIntro = useCallback(() => {
    if (introId) playScreenIntro(introId, soundEnabled);
  }, [introId, soundEnabled]);

  return { soundEnabled, wins, ready, isFocused, introDone, playIntro };
};
