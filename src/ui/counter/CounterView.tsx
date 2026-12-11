import { useCallback, useState, type JSX } from 'react';
import { DUST } from '../../config/game';
import { ITEM_LIST, type ItemId } from '../../content/items';
import { t } from '../../i18n';
import type { Action } from '../../sim/actions';
import { DENOMS, denomList, denomTotal, type Denom } from '../../sim/money';
import type { CheckoutSession, Customer, GameState } from '../../sim/state';
import { orderTotal } from '../../sim/systems/customers';
import { unitsOf } from '../../sim/systems/inventory';
import { anyLow } from '../../sim/systems/needs';
import { useGameStore } from '../../store/gameStore';
import { useUiStore } from '../../store/uiStore';
import { BagIcon } from '../components/Icons';
import { ItemIcon } from '../components/ItemIcon';
import { formatRupiah, npcName } from '../format';
import { DigitalKeypad, DigitalNumber, QrisBadge, QrisScan } from './Payments';
import { useDrag, type DropZone } from './useDrag';

const send = (action: Action): void => useGameStore.getState().dispatch(action);

/** Short note label for buttons: 500, 1rb, 2rb, … 100rb. */
export function noteLabel(denom: Denom): string {
  return denom < 1000 ? String(denom) : `${denom / 1000}rb`;
}

const NOTE_TINT: Readonly<Record<Denom, string>> = {
  500: 'bg-[#d8d2c4]',
  1000: 'bg-[#e7d9a8]',
  2000: 'bg-[#c9c9c9]',
  5000: 'bg-[#d7b48a]',
  10000: 'bg-[#c9a3c9]',
  20000: 'bg-[#a8d0a0]',
  50000: 'bg-[#a3c4e0]',
  100000: 'bg-[#e8a3a3]',
};

function Note({ denom, count }: { readonly denom: Denom; readonly count?: number }): JSX.Element {
  return (
    <span
      className={`inline-flex min-w-11 items-center justify-center gap-0.5 rounded-md border border-ink/30 px-1.5 py-1 text-xs font-extrabold tabular-nums ${NOTE_TINT[denom]}`}
    >
      {noteLabel(denom)}
      {count !== undefined && count > 1 && <span className="text-ink-soft">×{count}</span>}
    </span>
  );
}

function CreditPrompt(): JSX.Element {
  return (
    <div className="rounded-xl bg-terracotta-light/50 p-2">
      <p className="text-sm font-bold">{t('counter.creditAsk')}</p>
      <div className="mt-1 flex gap-2">
        <button
          type="button"
          onClick={() => send({ type: 'checkout/credit', accept: true })}
          className="min-h-11 flex-1 rounded-xl bg-teal px-2 text-sm font-bold text-cream"
        >
          {t('counter.creditAccept')}
        </button>
        <button
          type="button"
          onClick={() => send({ type: 'checkout/credit', accept: false })}
          className="min-h-11 flex-1 rounded-xl bg-cream-dark px-2 text-sm font-bold"
        >
          {t('counter.creditRefuse')}
        </button>
      </div>
    </div>
  );
}

function CustomerCard({
  customer,
  session,
  revealed,
  onReveal,
}: {
  readonly customer: Customer;
  readonly session: CheckoutSession | null;
  /** A regular's "yang biasa" has been worked out. */
  readonly revealed: boolean;
  readonly onReveal: () => void;
}): JSX.Element {
  const order = customer.order ?? [];
  const total = orderTotal(order);
  const paid = customer.tender ? denomTotal(customer.tender) : total;
  const share = Math.max(0, Math.min(1, customer.patience / customer.patienceMax));
  const given = session ? denomTotal(session.change) : 0;
  const due = paid - total;
  const hidden = customer.vague && !revealed;
  const asking = customer.wantsCredit && session !== null && !session.onCredit;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {customer.npcId && (
          <span className="rounded-full bg-teal px-2.5 py-0.5 text-sm font-extrabold text-cream">
            {npcName(customer.npcId)}
          </span>
        )}
        {customer.group && (
          <span className="rounded-full bg-sun px-2.5 py-0.5 text-sm font-extrabold text-ink">
            {t('events.names.rombongan')}
          </span>
        )}
        <span className="text-sm font-bold text-ink-soft">{t('counter.wants')}:</span>
        {hidden && (
          <>
            <span className="text-sm font-bold italic">{t('counter.vague')}</span>
            <button
              type="button"
              onClick={onReveal}
              className="min-h-11 rounded-full bg-white px-3 text-sm font-bold text-teal-dark shadow-sm"
            >
              {t('counter.recall')}
            </button>
          </>
        )}
        {!hidden &&
          order.map((line) => {
            const bagged = session?.bag[line.itemId] ?? 0;
            const done = bagged === line.qty;
            return (
              <span
                key={line.itemId}
                className={`flex items-center gap-1 rounded-full py-0.5 pl-1 pr-2.5 text-sm font-bold ${
                  done ? 'bg-paddy-light' : 'bg-white'
                }`}
              >
                <ItemIcon itemId={line.itemId} size={26} />
                {t(`items.${line.itemId}`)} ×{line.qty}
                {bagged > 0 && !done && (
                  <span className="text-xs text-ink-soft">
                    ({bagged}/{line.qty})
                  </span>
                )}
                {done && <span aria-hidden>✓</span>}
              </span>
            );
          })}
      </div>
      {customer.digital && <DigitalNumber want={customer.digital} />}
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-cream-dark"
        role="meter"
        aria-label={t('counter.patience')}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(share * 100)}
      >
        <div
          className={`h-full rounded-full ${share > 0.5 ? 'bg-paddy' : share > 0.25 ? 'bg-[#e8a92a]' : 'bg-terracotta'}`}
          style={{ width: `${share * 100}%` }}
        />
      </div>
      {asking && <CreditPrompt />}
      <dl className="grid grid-cols-3 gap-2 text-center text-sm">
        <div className="rounded-xl bg-white px-1 py-1">
          <dt className="text-xs text-ink-soft">{t('counter.total')}</dt>
          <dd className="font-extrabold tabular-nums">{formatRupiah(total)}</dd>
        </div>
        <div className="rounded-xl bg-white px-1 py-1">
          <dt className="text-xs text-ink-soft">{t('counter.paid')}</dt>
          <dd className="flex flex-wrap justify-center gap-0.5">
            {customer.qris && <QrisBadge />}
            {session?.onCredit && (
              <span className="text-xs font-bold text-teal-dark">{t('counter.onCredit')}</span>
            )}
            {customer.tender &&
              DENOMS.filter((d) => (customer.tender?.[d] ?? 0) > 0).map((d) => (
                <Note key={d} denom={d} count={customer.tender?.[d]} />
              ))}
          </dd>
        </div>
        <div
          className={`rounded-xl px-1 py-1 ${due > 0 && given === due ? 'bg-paddy-light' : 'bg-white'}`}
        >
          <dt className="text-xs text-ink-soft">{t('counter.due')}</dt>
          <dd className="font-extrabold tabular-nums">{formatRupiah(due)}</dd>
        </div>
      </dl>
    </div>
  );
}

function QtyPicker({
  itemId,
  onClose,
}: {
  readonly itemId: ItemId;
  readonly onClose: () => void;
}): JSX.Element {
  const item = t(`items.${itemId}`);
  return (
    <div
      className="absolute inset-0 z-10 flex items-center justify-center bg-ink/30"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-label={t('counter.qtyTitle', { item })}
        className="rounded-2xl bg-cream p-4 shadow-xl"
      >
        <p className="mb-3 flex items-center gap-2 font-extrabold">
          <ItemIcon itemId={itemId} size={32} />
          {t('counter.qtyTitle', { item })}
        </p>
        <div className="flex gap-2">
          {[1, 2, 3, 5, 10].map((n) => (
            <button
              key={n}
              type="button"
              className="h-12 w-12 rounded-xl bg-teal text-lg font-black text-cream"
              aria-label={t('counter.qtyAdd', { n })}
              onClick={() => {
                send({ type: 'checkout/bagAdd', itemId, qty: n });
                onClose();
              }}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

type DragPayload = { readonly itemId: ItemId; readonly from: 'shelf' | 'bag' };

function shelfItems(sim: GameState): ItemId[] {
  return ITEM_LIST.filter((i) => i.category !== 'digital')
    .map((i) => i.id)
    .filter((id) => unitsOf(sim.shop.shelf, id) > 0 || (sim.checkout?.bag[id] ?? 0) > 0);
}

/**
 * Serving at the counter: the customer's order on top, the shelf on the left,
 * the kresek on the right, the cash drawer and change tray below.
 */
export function CounterView(): JSX.Element | null {
  const sim = useGameStore((s) => s.sim);
  const openPrices = useUiStore((s) => s.openPrices);
  const [picking, setPicking] = useState<ItemId | null>(null);
  const [revealed, setRevealed] = useState<number | null>(null);
  const [scanning, setScanning] = useState(false);
  const finishScan = useCallback(() => {
    setScanning(false);
    send({ type: 'checkout/confirm' });
  }, []);

  const onDrop = (payload: DragPayload, zone: DropZone | null): void => {
    if (payload.from === 'shelf' && zone === 'kresek') {
      send({ type: 'checkout/bagAdd', itemId: payload.itemId, qty: 1 });
    }
    if (payload.from === 'bag' && zone !== 'kresek') {
      const inBag = useGameStore.getState().sim.checkout?.bag[payload.itemId] ?? 0;
      send({ type: 'checkout/bagRemove', itemId: payload.itemId, qty: inBag });
    }
  };
  const { ghost, bind } = useDrag<DragPayload>({
    onTap: (p) =>
      send(
        p.from === 'shelf'
          ? { type: 'checkout/bagAdd', itemId: p.itemId, qty: 1 }
          : { type: 'checkout/bagRemove', itemId: p.itemId, qty: 1 },
      ),
    onLongPress: (p) => {
      if (p.from === 'shelf') setPicking(p.itemId);
    },
    onDrop,
  });

  if (sim.player.activity !== 'counter') return null;
  const session = sim.checkout;
  const customer = session ? sim.customers.find((c) => c.id === session.customerId) : undefined;
  const queued = sim.customers.filter((c) => c.phase !== 'leaving').length;
  const bag = session?.bag ?? {};
  const bagged = (Object.entries(bag) as [ItemId, number][]).filter(([, n]) => n > 0);
  const tray = session?.change;
  const items = shelfItems(sim);
  const dusty = sim.shop.dust >= DUST.dirty;
  const shaky = anyLow(sim.player.needs);
  const qris = customer?.qris === true;

  return (
    <section
      className="pointer-events-auto absolute inset-x-0 bottom-0 z-20 mx-auto flex max-h-[64%] max-w-3xl flex-col gap-2 rounded-t-3xl border-t-4 border-terracotta bg-cream/95 px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))] pt-3 shadow-2xl"
      aria-label={t('action.counter')}
    >
      {(dusty || shaky) && (
        <div className="flex flex-wrap gap-1.5">
          {dusty && (
            <span className="rounded-full bg-[#e8a92a] px-2.5 py-0.5 text-xs font-bold">
              {t('counter.dusty')}
            </span>
          )}
          {shaky && (
            <span className="rounded-full bg-terracotta-light px-2.5 py-0.5 text-xs font-bold">
              {t('counter.shaky')}
            </span>
          )}
        </div>
      )}
      {customer && session ? (
        <CustomerCard
          customer={customer}
          session={session}
          revealed={revealed === customer.id}
          onReveal={() => setRevealed(customer.id)}
        />
      ) : (
        <p className="py-1 text-center text-sm font-semibold text-ink-soft">
          {!sim.shop.open
            ? t('counter.closedHint')
            : queued > 0
              ? t('counter.queue', { n: queued })
              : t('counter.waiting')}
        </p>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-[1fr_8.5rem] gap-2 sm:grid-cols-[1fr_11rem]">
        {customer?.digital && session ? (
          <div className="min-h-0 overflow-y-auto rounded-2xl bg-white/70 p-1.5">
            <DigitalKeypad key={customer.id} want={customer.digital} session={session} />
          </div>
        ) : (
          <div className="min-h-0 overflow-y-auto rounded-2xl bg-white/70 p-1.5">
            <p className="px-1 pb-1 text-xs font-bold text-ink-soft">{t('counter.shelf')}</p>
            {items.length === 0 && (
              <p className="p-2 text-sm text-ink-soft">{t('counter.emptyShelf')}</p>
            )}
            <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
              {items.map((id) => {
                const left = unitsOf(sim.shop.shelf, id) - (bag[id] ?? 0);
                const usable = session !== null && left > 0;
                return (
                  <li key={id}>
                    <button
                      type="button"
                      {...(usable ? bind({ itemId: id, from: 'shelf' }) : {})}
                      disabled={!usable}
                      className="flex w-full touch-none select-none flex-col items-center rounded-xl bg-cream px-1 py-1.5 text-center shadow-sm transition-transform active:scale-95 disabled:opacity-40"
                    >
                      <ItemIcon itemId={id} size={34} />
                      <span className="line-clamp-2 min-h-[2lh] text-[11px] font-semibold leading-tight">
                        {t(`items.${id}`)}
                      </span>
                      <span className="text-[11px] text-ink-soft">
                        {t('counter.stock', { n: left })}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="flex min-h-0 flex-col gap-2">
          <div
            data-drop="kresek"
            className="min-h-0 flex-1 overflow-y-auto rounded-2xl border-2 border-dashed border-teal bg-white/80 p-1.5"
          >
            <p className="flex items-center gap-1 text-xs font-bold text-teal-dark">
              <BagIcon size={18} />
              {t('counter.kresek')}
            </p>
            {bagged.length === 0 ? (
              <p className="p-1 text-xs text-ink-soft">{t('counter.kresekEmpty')}</p>
            ) : (
              <ul className="mt-1 space-y-1">
                {bagged.map(([id, n]) => (
                  <li key={id}>
                    <button
                      type="button"
                      {...bind({ itemId: id, from: 'bag' })}
                      className="flex w-full touch-none select-none items-center gap-1 rounded-lg bg-cream px-1 py-0.5 text-left text-xs font-bold"
                    >
                      <ItemIcon itemId={id} size={24} label={t(`items.${id}`)} />
                      <span className="flex-1 truncate">{t(`items.${id}`)}</span>×{n}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div
            data-drop="trash"
            className="rounded-xl bg-cream-dark px-2 py-1.5 text-center text-[11px] font-bold text-ink-soft"
          >
            {t('counter.trash')}
          </div>
        </div>
      </div>

      {qris ? (
        <p className="flex items-center justify-center gap-2 rounded-xl bg-white/70 px-2 py-2 text-sm font-bold text-teal-dark">
          <QrisBadge />
          {t('counter.qris')}
        </p>
      ) : (
        <div className="space-y-1">
          <div
            className="flex items-center gap-1 overflow-x-auto pb-0.5"
            aria-label={t('counter.drawer')}
          >
            <span className="shrink-0 text-xs font-bold text-ink-soft">{t('counter.drawer')}</span>
            {DENOMS.map((d) => {
              const left = sim.wallet.drawer[d] - (tray?.[d] ?? 0);
              return (
                <button
                  key={d}
                  type="button"
                  disabled={!session || left <= 0}
                  onClick={() => send({ type: 'checkout/changeAdd', denom: d })}
                  className={`flex min-h-11 min-w-12 shrink-0 flex-col items-center justify-center rounded-lg border border-ink/30 px-1 text-xs font-extrabold transition-transform active:scale-95 disabled:opacity-35 ${NOTE_TINT[d]}`}
                  aria-label={`${formatRupiah(d)} (${left})`}
                >
                  {noteLabel(d)}
                  <span className="text-[10px] font-semibold text-ink-soft">{left}</span>
                </button>
              );
            })}
          </div>
          <div className="flex min-h-9 flex-wrap items-center gap-1 rounded-xl bg-white/70 px-2 py-1">
            <span className="text-xs font-bold text-ink-soft">
              {t('counter.tray')}: {formatRupiah(tray ? denomTotal(tray) : 0)}
            </span>
            {tray &&
              denomList(tray).map((d, i) => (
                <button
                  key={`${d}-${i}`}
                  type="button"
                  onClick={() => send({ type: 'checkout/changeRemove', denom: d })}
                  aria-label={`${formatRupiah(d)} −`}
                >
                  <Note denom={d} />
                </button>
              ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => send({ type: 'shop/toggleOpen' })}
          className={`min-h-11 rounded-xl px-3 text-sm font-bold ${sim.shop.open ? 'bg-cream-dark' : 'bg-paddy text-cream'}`}
        >
          {sim.shop.open ? t('counter.close') : t('counter.open')}
        </button>
        <button
          type="button"
          onClick={openPrices}
          className="min-h-11 rounded-xl bg-cream-dark px-3 text-sm font-bold"
        >
          {t('counter.prices')}
        </button>
        <button
          type="button"
          onClick={() => send({ type: 'counter/leave' })}
          className="min-h-11 rounded-xl bg-cream-dark px-3 text-sm font-bold"
        >
          {t('counter.leave')}
        </button>
        <span className="flex-1" />
        <button
          type="button"
          disabled={!session || session.askedExact || qris}
          onClick={() => send({ type: 'checkout/askExact' })}
          className="min-h-11 rounded-xl bg-white px-3 text-sm font-bold text-teal-dark shadow-sm disabled:opacity-40"
        >
          {t('counter.askExact')}
        </button>
        <button
          type="button"
          disabled={!session || bagged.length === 0 || scanning}
          onClick={() => (qris ? setScanning(true) : send({ type: 'checkout/confirm' }))}
          className="min-h-12 rounded-xl bg-terracotta px-5 text-base font-extrabold text-cream shadow-md transition-transform active:scale-95 disabled:bg-cream-dark disabled:text-ink-soft"
        >
          {t('counter.done')}
        </button>
      </div>

      {scanning && <QrisScan onDone={finishScan} />}
      {picking && <QtyPicker itemId={picking} onClose={() => setPicking(null)} />}
      {ghost && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2"
          style={{ left: ghost.x, top: ghost.y }}
          aria-hidden
        >
          <div
            className={`rounded-xl bg-cream/90 p-1 shadow-xl ${shaky ? 'motion-safe:animate-wobble' : ''}`}
          >
            <ItemIcon itemId={ghost.payload.itemId} size={40} />
          </div>
        </div>
      )}
    </section>
  );
}
