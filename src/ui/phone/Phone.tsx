import type { JSX } from 'react';
import { t } from '../../i18n';
import type { GameState } from '../../sim/state';
import { useGameStore } from '../../store/gameStore';
import { useUiStore, type PhoneApp } from '../../store/uiStore';
import {
  BillIcon,
  BookIcon,
  CartIcon,
  ChatIcon,
  FlagIcon,
  GearIcon,
  GiftIcon,
  HammerIcon,
  LedgerIcon,
  MapIcon,
  TrophyIcon,
} from '../components/Icons';
import { Sheet } from '../components/Sheet';
import { lazyScreen, type LazyScreen } from '../lazyScreen';
import { LoadingPanel } from '../screens/LoadingScreen';
import { useRewardWaiting } from './rewardStatus';

type AppId = Exclude<PhoneApp, 'home'>;

const APPS: readonly { id: AppId; icon: JSX.Element; tint: string }[] = [
  { id: 'belanja', icon: <CartIcon size={40} />, tint: 'bg-terracotta-light' },
  { id: 'bukuKas', icon: <BookIcon size={40} />, tint: 'bg-paddy-light' },
  { id: 'bukuUtang', icon: <LedgerIcon size={40} />, tint: 'bg-cream-dark' },
  { id: 'renovasi', icon: <HammerIcon size={40} />, tint: 'bg-cream-dark' },
  { id: 'tagihan', icon: <BillIcon size={40} />, tint: 'bg-terracotta-light' },
  { id: 'pesan', icon: <ChatIcon size={40} />, tint: 'bg-paddy-light' },
  { id: 'misi', icon: <FlagIcon size={40} />, tint: 'bg-paddy-light' },
  { id: 'peta', icon: <MapIcon size={40} />, tint: 'bg-cream-dark' },
  { id: 'hadiah', icon: <GiftIcon size={40} />, tint: 'bg-terracotta-light' },
  { id: 'aduLaris', icon: <TrophyIcon size={40} />, tint: 'bg-paddy-light' },
  { id: 'pengaturan', icon: <GearIcon size={40} />, tint: 'bg-cream-dark' },
];

/** Messages not opened yet. */
export function unreadCount(state: GameState): number {
  return state.story.messages.filter((m) => !m.read).length;
}

function Badge({ app }: { readonly app: AppId }): JSX.Element | null {
  const boxes = useGameStore((s) => s.sim.boxes.length);
  const unread = useGameStore((s) => unreadCount(s.sim));
  const rentOwed = useGameStore((s) => s.sim.bills.rentOwed > 0);
  const reward = useRewardWaiting();
  if (app === 'belanja' && boxes > 0) {
    return (
      <span
        className="absolute right-3 top-1 h-4 w-4 rounded-full bg-terracotta"
        aria-label={t('phone.badgeBoxes')}
      />
    );
  }
  if (app === 'pesan' && unread > 0) {
    return (
      <span
        className="absolute right-2 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-terracotta px-1 text-xs font-bold text-cream"
        aria-label={t('phone.badgeUnread', { n: unread })}
      >
        {unread}
      </span>
    );
  }
  if (app === 'hadiah' && reward) {
    return (
      <span
        className="absolute right-3 top-1 h-4 w-4 rounded-full bg-sun"
        aria-label={t('phone.badgeReward')}
      />
    );
  }
  if (app === 'tagihan' && rentOwed) {
    return (
      <span
        className="absolute right-3 top-1 h-4 w-4 rounded-full bg-terracotta"
        aria-label={t('tagihan.rent')}
      />
    );
  }
  return null;
}

function Home(): JSX.Element {
  const openPhone = useUiStore((s) => s.openPhone);
  return (
    <div className="grid grid-cols-3 gap-4 p-6">
      {APPS.map((app) => (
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
          <Badge app={app.id} />
        </button>
      ))}
    </div>
  );
}

/** Each app's code loads the first time it opens (or in idle time once the village is up). */
const SCREENS: Readonly<Record<AppId, LazyScreen<object>>> = {
  belanja: lazyScreen(() => import('./Belanja').then((m) => m.Belanja), <LoadingPanel />),
  bukuKas: lazyScreen(() => import('./BukuKas').then((m) => m.BukuKas), <LoadingPanel />),
  bukuUtang: lazyScreen(() => import('./BukuUtang').then((m) => m.BukuUtang), <LoadingPanel />),
  renovasi: lazyScreen(() => import('./Renovasi').then((m) => m.Renovasi), <LoadingPanel />),
  tagihan: lazyScreen(() => import('./Tagihan').then((m) => m.Tagihan), <LoadingPanel />),
  pesan: lazyScreen(() => import('./Pesan').then((m) => m.Pesan), <LoadingPanel />),
  misi: lazyScreen(() => import('./Misi').then((m) => m.Misi), <LoadingPanel />),
  peta: lazyScreen(() => import('./Peta').then((m) => m.Peta), <LoadingPanel />),
  hadiah: lazyScreen(() => import('./Hadiah').then((m) => m.Hadiah), <LoadingPanel />),
  aduLaris: lazyScreen(() => import('./AduLaris').then((m) => m.AduLaris), <LoadingPanel />),
  pengaturan: lazyScreen(() => import('./Pengaturan').then((m) => m.Pengaturan), <LoadingPanel />),
};

/** Pak Darmo's phone: shopping, books, renovations, bills, messages, missions, the map, rewards, Adu Laris and settings. */
export function Phone(): JSX.Element | null {
  const overlay = useUiStore((s) => s.overlay);
  const app = useUiStore((s) => s.phoneApp);
  const { openPhone, closeOverlay } = useUiStore.getState();
  if (overlay !== 'phone') return null;
  const title = app === 'home' ? t('phone.title') : t(`phone.apps.${app}`);
  const Screen = app === 'home' ? Home : SCREENS[app];
  return (
    <Sheet
      title={title}
      onClose={closeOverlay}
      onBack={app === 'home' ? undefined : () => openPhone('home')}
    >
      <Screen />
    </Sheet>
  );
}
