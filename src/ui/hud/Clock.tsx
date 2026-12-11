import type { JSX } from 'react';
import { formatClock, t } from '../../i18n';
import { useGameStore } from '../../store/gameStore';
import { minuteOfDay } from '../../sim/time';
import { WeatherIcon } from '../components/WeatherIcon';

/** Time of day plus the current weather. */
export function Clock(): JSX.Element {
  const minute = useGameStore((s) => minuteOfDay(s.sim.clock));
  const weather = useGameStore((s) => s.sim.world.weather.current);
  const weatherName = t(`weather.${weather}`);
  return (
    <div className="flex items-center gap-2 rounded-2xl bg-cream/90 px-3 py-1.5 shadow-md">
      <span
        className="font-mono text-lg font-bold tabular-nums text-ink"
        aria-label={`${t('hud.clockLabel')} ${formatClock(minute)}`}
      >
        {formatClock(minute)}
      </span>
      <span title={weatherName} aria-label={t('hud.weatherLabel', { weather: weatherName })}>
        <WeatherIcon weather={weather} />
      </span>
    </div>
  );
}
