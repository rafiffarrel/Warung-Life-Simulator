import { useEffect } from 'react';
import {
  clockCues,
  rainLevel,
  soundForAction,
  soundForEvent,
  SOUND_EVENTS,
} from '../../audio/cues';
import { createMusic, moodAt } from '../../audio/music';
import { playSfx, setRain, type SfxId } from '../../audio/sfx';
import { setAudioSuspended, setVolumes, unlockAudio } from '../../audio/synth';
import { minuteOfDay } from '../../sim/time';
import { simEvents, storeEvents, useGameStore } from '../../store/gameStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useUiStore } from '../../store/uiStore';

const play = (id: SfxId | null): void => {
  if (id) playSfx(id);
};

/**
 * Connects the game to the synthesizer: effects for events and actions, the
 * rooster and bedug as the clock passes them, the rain loop and the music.
 * Browsers only allow sound after a tap or key press, so the first one unlocks it.
 */
export function useAudio(): void {
  useEffect(() => {
    const music = createMusic();
    const inGame = (): boolean => useUiStore.getState().screen === 'game';

    const syncScene = (): void => {
      const { sim } = useGameStore.getState();
      setRain(inGame() ? rainLevel(sim.world.weather.current) : 0);
      music.setMood(inGame() ? moodAt(minuteOfDay(sim.clock)) : 'day');
    };
    const unlock = (): void => {
      unlockAudio();
      music.start();
      syncScene();
    };
    const applyVolumes = (): void => {
      const { master, music: musicVolume, sfx } = useSettingsStore.getState().settings;
      setVolumes({ master, music: musicVolume, sfx });
    };
    const onVisibility = (): void => setAudioSuspended(document.hidden);

    applyVolumes();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    document.addEventListener('visibilitychange', onVisibility);
    const offs = [
      useSettingsStore.subscribe(applyVolumes),
      useUiStore.subscribe((s, prev) => {
        if (s.screen !== prev.screen) syncScene();
      }),
      useGameStore.subscribe((s) => s.sim.world.weather.current, syncScene),
      useGameStore.subscribe(
        (s) => minuteOfDay(s.sim.clock),
        (minute, prev) => {
          if (!inGame()) return;
          music.setMood(moodAt(minute));
          for (const cue of clockCues(prev, minute)) playSfx(cue);
        },
      ),
      ...SOUND_EVENTS.map((type) => simEvents.on(type, (event) => play(soundForEvent(event)))),
      storeEvents.on('dispatched', ({ action, before, after }) =>
        play(soundForAction(action, before, after)),
      ),
    ];
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      document.removeEventListener('visibilitychange', onVisibility);
      for (const off of offs) off();
      music.stop();
      setRain(0);
    };
  }, []);
}
