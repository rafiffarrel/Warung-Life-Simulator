import type { JSX } from 'react';
import { t } from '../../i18n';
import { useGameStore } from '../../store/gameStore';
import { useUiStore, type PhoneApp } from '../../store/uiStore';
import { BookIcon, CartIcon, LedgerIcon } from '../components/Icons';
import { Sheet } from '../components/Sheet';
import { Belanja } from './Belanja';
import { BukuKas } from './BukuKas';
import { BukuUtang } from './BukuUtang';

function Home(): JSX.Element {
  const openPhone = useUiStore((s) => s.openPhone);
  const boxes = useGameStore((s) => s.sim.boxes.length);
  const apps: readonly { id: Exclude<PhoneApp, 'home'>; icon: JSX.Element; tint: string }[] = [
    { id: 'belanja', icon: <CartIcon size={40} />, tint: 'bg-terracotta-light' },
    { id: 'bukuKas', icon: <BookIcon size={40} />, tint: 'bg-paddy-light' },
    { id: 'bukuUtang', icon: <LedgerIcon size={40} />, tint: 'bg-cream-dark' },
  ];
  return (
    <div className="grid grid-cols-3 gap-4 p-6">
      {apps.map((app) => (
        <button
          key={app.id}
          type="button"
          onClick={() => openPhone(app.id)}
          className="relative flex flex-col items-center gap-2 rounded-2xl p-2 font-bold transition-transform active:scale-95"
        >
          <span
            className={`flex h-16 w-16 items-center justify-center rounded-2xl shadow-md ${app.tint}`}
          >
            {app.icon}
          </span>
          <span className="text-sm">{t(`phone.apps.${app.id}`)}</span>
          {app.id === 'belanja' && boxes > 0 && (
            <span
              className="absolute right-3 top-1 h-4 w-4 rounded-full bg-terracotta"
              aria-label={t('phone.badgeBoxes')}
            />
          )}
        </button>
      ))}
    </div>
  );
}

/** Pak Darmo's phone: Belanja, Buku Kas and Buku Utang. The clock waits while it is open. */
export function Phone(): JSX.Element | null {
  const overlay = useUiStore((s) => s.overlay);
  const app = useUiStore((s) => s.phoneApp);
  const { openPhone, closeOverlay } = useUiStore.getState();
  if (overlay !== 'phone') return null;
  const title = app === 'home' ? t('phone.title') : t(`phone.apps.${app}`);
  return (
    <Sheet
      title={title}
      onClose={closeOverlay}
      onBack={app === 'home' ? undefined : () => openPhone('home')}
    >
      {app === 'home' && <Home />}
      {app === 'belanja' && <Belanja />}
      {app === 'bukuKas' && <BukuKas />}
      {app === 'bukuUtang' && <BukuUtang />}
    </Sheet>
  );
}
