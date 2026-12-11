import { useState, type JSX } from 'react';
import { t } from '../../i18n';
import { useUiStore } from '../../store/uiStore';
import { Sheet } from '../components/Sheet';
import { quitToTitle } from '../session';
import { SettingsPanel } from '../settings/SettingsPanel';
import { SaveList } from './SlotList';

type View = 'menu' | 'save' | 'settings';

const BIG =
  'min-h-14 w-full rounded-2xl px-4 text-lg font-extrabold shadow-md transition-transform active:scale-95';

function PauseSheet(): JSX.Element {
  const close = useUiStore((s) => s.closeOverlay);
  const [view, setView] = useState<View>('menu');
  const title =
    view === 'save'
      ? t('saves.saveTitle')
      : view === 'settings'
        ? t('settings.title')
        : t('pause.title');

  return (
    <Sheet
      title={title}
      onClose={close}
      onBack={view === 'menu' ? undefined : () => setView('menu')}
    >
      {view === 'menu' && (
        <div className="flex h-full flex-col gap-3 overflow-y-auto px-4 pb-4 pt-2">
          <button type="button" onClick={close} className={`${BIG} bg-paddy-dark text-cream`}>
            {t('pause.resume')}
          </button>
          <button
            type="button"
            onClick={() => setView('save')}
            className={`${BIG} bg-teal text-cream`}
          >
            {t('pause.save')}
          </button>
          <button
            type="button"
            onClick={() => setView('settings')}
            className={`${BIG} bg-cream-dark`}
          >
            {t('pause.settings')}
          </button>
          <button type="button" onClick={quitToTitle} className={`${BIG} bg-cream-dark`}>
            {t('pause.toTitle')}
          </button>
          <p className="text-center text-sm text-ink-soft">{t('pause.toTitleNote')}</p>
        </div>
      )}
      {view === 'save' && (
        <div className="h-full overflow-y-auto px-3 pb-4">
          <SaveList />
        </div>
      )}
      {view === 'settings' && <SettingsPanel onReset={() => setView('menu')} onRescue={close} />}
    </Sheet>
  );
}

/** The pause menu (brief §10): resume, save to a slot, settings, or back to the title. */
export function PauseMenu(): JSX.Element | null {
  const open = useUiStore((s) => s.overlay === 'pause');
  return open ? <PauseSheet /> : null;
}
