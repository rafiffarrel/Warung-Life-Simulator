import { useEffect, useState, type JSX } from 'react';
import { UI } from '../../config/game';
import { id } from '../../i18n/id';
import { t } from '../../i18n';
import { useGameStore } from '../../store/gameStore';
import { SPLASH_CLASS, SPLASH_ICON } from './splash';

type TipId = keyof typeof id.loading.tips;
const TIP_IDS = Object.keys(id.loading.tips) as TipId[];

/** The splash look with a gameplay tip, while the village's code and first frame load. */
export function LoadingScreen({ leaving = false }: { readonly leaving?: boolean }): JSX.Element {
  const day = useGameStore((s) => s.sim.clock.day);
  const tip = TIP_IDS[day % TIP_IDS.length] ?? 'change';
  return (
    <div
      className={leaving ? `${SPLASH_CLASS.root} ${SPLASH_CLASS.leaving}` : SPLASH_CLASS.root}
      role="status"
      aria-live="polite"
      aria-busy={!leaving}
    >
      <img className={SPLASH_CLASS.icon} src={SPLASH_ICON} alt="" width={96} height={96} />
      <p className={SPLASH_CLASS.title}>{t('app.name')}</p>
      <p className={SPLASH_CLASS.label}>{t('loading.preparing')}</p>
      <span className={SPLASH_CLASS.bar} />
      <p className={SPLASH_CLASS.tip}>
        <strong>{t('loading.tipLabel')}:</strong> {t(`loading.tips.${tip}`)}
      </p>
    </div>
  );
}

/** Covers the HUD until the 3D village has drawn, then fades away. */
export function WorldLoading({ ready }: { readonly ready: boolean }): JSX.Element | null {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!ready) return undefined;
    const timer = window.setTimeout(() => setGone(true), UI.loadingFadeMs);
    return () => window.clearTimeout(timer);
  }, [ready]);
  if (gone) return null;
  return <LoadingScreen leaving={ready} />;
}

/** A small loading line for a phone app or mini-game whose code is still on its way. */
export function LoadingPanel(): JSX.Element {
  return (
    <div
      className="flex h-full min-h-40 flex-col items-center justify-center gap-3 font-bold text-ink-soft"
      role="status"
    >
      {t('loading.label')}
      <span className={SPLASH_CLASS.bar} />
    </div>
  );
}
