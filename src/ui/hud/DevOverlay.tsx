import { useEffect, useState, type JSX } from 'react';
import { t } from '../../i18n';
import { useUiStore } from '../../store/uiStore';
import { perfStats } from '../../world/perfStats';
import { playerView } from '../../world/playerView';

const REFRESH_MS = 250;

/** Developer readout: fps, frame time, renderer counters and the player's position. */
export function DevOverlay(): JSX.Element | null {
  const debug = useUiStore((s) => s.debug);
  const [, refresh] = useState(0);

  useEffect(() => {
    if (!debug) return undefined;
    const id = setInterval(() => refresh((n) => n + 1), REFRESH_MS);
    return () => clearInterval(id);
  }, [debug]);

  if (!debug) return null;
  const rows: readonly [string, string][] = [
    [t('dev.fps'), perfStats.fps.toFixed(0)],
    [t('dev.frame'), `${perfStats.frameMs.toFixed(1)} ms`],
    [t('dev.calls'), String(perfStats.calls)],
    [t('dev.triangles'), String(perfStats.triangles)],
    [t('dev.geometries'), String(perfStats.geometries)],
    [t('dev.position'), `${playerView.x.toFixed(1)}, ${playerView.z.toFixed(1)}`],
  ];
  return (
    <dl
      data-testid="dev-overlay"
      className="pointer-events-none absolute left-3 top-24 grid grid-cols-[auto_auto] gap-x-3 rounded-lg bg-ink/80 px-3 py-2 font-mono text-xs text-cream"
    >
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt>{label}</dt>
          <dd className="text-right tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
