import { useEffect, useState, type JSX } from 'react';
import { t } from '../../i18n';
import type { Action } from '../../sim/actions';
import type { CheckoutSession, DigitalWant } from '../../sim/state';
import { digitalCost } from '../../sim/systems/checkout';
import { useGameStore } from '../../store/gameStore';
import { QrIcon } from '../components/Icons';
import { formatRupiah, itemName } from '../format';

const send = (action: Action): void => useGameStore.getState().dispatch(action);

/** How long the customer takes to scan and pay, in real milliseconds. */
const SCAN_MS = 1400;

/** "081234567890" → "0812 3456 7890", so a long number is easy to copy. */
export function groupDigits(digits: string): string {
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

const isMeter = (want: DigitalWant): boolean => want.itemId.startsWith('token');

/** The number the customer reads out, shown in their order bubble. */
export function DigitalNumber({ want }: { readonly want: DigitalWant }): JSX.Element {
  return (
    <p className="flex items-center gap-2 rounded-xl bg-white px-2 py-1 text-sm">
      <span className="text-xs font-bold text-ink-soft">
        {isMeter(want) ? t('counter.digital.meter') : t('counter.digital.phone')}
      </span>
      <span className="font-mono text-base font-extrabold tracking-wide">
        {groupDigits(want.number)}
      </span>
    </p>
  );
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'] as const;

/** Typing the customer's number to send pulsa, data or a token from the prepaid deposit. */
export function DigitalKeypad({
  want,
  session,
}: {
  readonly want: DigitalWant;
  readonly session: CheckoutSession;
}): JSX.Element {
  const balance = useGameStore((s) => s.sim.wallet.digital);
  const [typed, setTyped] = useState('');
  const sent = (session.bag[want.itemId] ?? 0) > 0;
  const full = typed.length >= want.number.length;
  const cost = digitalCost(want.itemId);
  return (
    <div className="flex flex-col gap-1.5">
      <p
        className="min-h-10 rounded-xl border-2 border-ink/20 bg-cream px-2 py-1 text-center font-mono text-lg font-extrabold tracking-wide"
        aria-label={t('counter.digital.typed')}
        aria-live="polite"
      >
        {sent ? t('counter.digital.sent') : groupDigits(typed) || '—'}
      </p>
      <div
        className="grid grid-cols-6 gap-1"
        role="group"
        aria-label={t('counter.digital.title', { item: itemName(want.itemId) })}
      >
        {KEYS.map((k) => (
          <button
            key={k}
            type="button"
            disabled={sent || full}
            onClick={() => setTyped(typed + k)}
            className="min-h-11 rounded-xl bg-cream text-lg font-extrabold shadow-sm transition-transform active:scale-95 disabled:opacity-40"
            aria-label={t('counter.digital.key', { n: k })}
          >
            {k}
          </button>
        ))}
        <button
          type="button"
          disabled={sent || typed.length === 0}
          onClick={() => setTyped(typed.slice(0, -1))}
          className="min-h-11 rounded-xl bg-cream-dark text-lg font-extrabold shadow-sm disabled:opacity-40"
          aria-label={t('counter.digital.backspace')}
        >
          ⌫
        </button>
        <button
          type="button"
          disabled={sent || !full}
          onClick={() => {
            send({ type: 'checkout/digitalSend', input: typed });
            setTyped('');
          }}
          className="min-h-11 rounded-xl bg-teal text-sm font-extrabold text-cream shadow-sm disabled:bg-cream-dark disabled:text-ink-soft"
        >
          {t('counter.digital.send')}
        </button>
      </div>
      <p
        className={`text-right text-[11px] font-bold tabular-nums ${balance < cost ? 'text-terracotta-dark' : 'text-teal-dark'}`}
      >
        {t('counter.digital.balance', { amount: formatRupiah(balance) })}
      </p>
    </div>
  );
}

/** "Bayar pakai QRIS" in the customer's payment box. */
export function QrisBadge(): JSX.Element {
  return (
    <span className="flex items-center gap-1 text-xs font-extrabold text-teal-dark">
      <QrIcon size={18} />
      QRIS
    </span>
  );
}

/** The customer scans the QRIS sticker; the sale goes through once the payment lands. */
export function QrisScan({ onDone }: { readonly onDone: () => void }): JSX.Element {
  const [paid, setPaid] = useState(false);
  useEffect(() => {
    const landed = window.setTimeout(() => setPaid(true), SCAN_MS);
    return () => window.clearTimeout(landed);
  }, []);
  useEffect(() => {
    if (!paid) return undefined;
    const closing = window.setTimeout(onDone, SCAN_MS / 2);
    return () => window.clearTimeout(closing);
  }, [paid, onDone]);
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center rounded-t-3xl bg-ink/50">
      <div
        role="status"
        className="flex w-60 animate-pop-in flex-col items-center gap-3 rounded-3xl border-4 border-ink bg-cream p-4 text-center shadow-2xl"
      >
        <div className="relative h-28 w-28 overflow-hidden rounded-2xl border-4 border-ink bg-white p-2">
          <QrIcon size={92} />
          {!paid && (
            <span
              aria-hidden
              className="absolute inset-x-1 top-1 h-1 animate-scan rounded-full bg-terracotta/80 shadow-[0_0_8px_2px_rgba(196,100,63,0.6)]"
            />
          )}
        </div>
        <p className={`text-base font-extrabold ${paid ? 'text-paddy-dark' : ''}`}>
          {paid ? t('counter.qrisPaid') : t('counter.qrisScan')}
        </p>
        <p className="text-xs text-ink-soft">{t('counter.qrisNote')}</p>
      </div>
    </div>
  );
}
