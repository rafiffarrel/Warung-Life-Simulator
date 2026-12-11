import type { JSX } from 'react';
import { GAME } from './config/game';
import { t } from './i18n';
import { Scene } from './world/Scene';

export function App(): JSX.Element {
  return (
    <div className="relative h-full w-full overflow-hidden bg-cream">
      <Scene />
      <header className="pointer-events-none absolute left-3 top-3 rounded-2xl bg-cream/90 px-4 py-2 shadow-md">
        <h1 className="text-lg font-extrabold text-terracotta-dark">{GAME.title}</h1>
        <p className="text-sm text-ink-soft">{t('ui.tagline')}</p>
      </header>
    </div>
  );
}
