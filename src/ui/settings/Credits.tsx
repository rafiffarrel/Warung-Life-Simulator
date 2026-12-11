import type { JSX } from 'react';
import { GAME } from '../../config/game';
import { t } from '../../i18n';

/** Who and what made the game. */
export function Credits(): JSX.Element {
  return (
    <div className="space-y-3 text-center">
      <h3 className="text-2xl font-black text-terracotta-dark">{GAME.title}</h3>
      <p className="text-sm leading-relaxed">{t('credits.body')}</p>
      <p className="text-sm leading-relaxed text-ink-soft">{t('credits.made')}</p>
      <p className="text-sm leading-relaxed text-ink-soft">{t('credits.tech')}</p>
      <p className="font-bold text-paddy-dark">{t('credits.thanks')}</p>
    </div>
  );
}
