import { useMemo, useState, type JSX } from 'react';
import { DELIVERY } from '../../config/game';
import { CATEGORIES, type Category, type ItemId } from '../../content/items';
import { t } from '../../i18n';
import type { DeliveryMethod, OrderLine } from '../../sim/state';
import { shelfCapacity, slotsUsed, unitsOf } from '../../sim/systems/inventory';
import { packPrice, quoteOrder, stockableItems } from '../../sim/systems/market';
import { walletTotal } from '../../sim/money';
import { useGameStore } from '../../store/gameStore';
import { ItemIcon } from '../components/ItemIcon';
import { formatGameTime, formatRupiah } from '../format';

type Filter = 'all' | Category;

const chip = (active: boolean): string =>
  `min-h-11 shrink-0 rounded-full px-4 text-sm font-bold transition-colors ${
    active ? 'bg-teal text-cream' : 'bg-cream-dark text-ink'
  }`;

function Stepper({
  itemId,
  packs,
  onChange,
}: {
  readonly itemId: ItemId;
  readonly packs: number;
  readonly onChange: (packs: number) => void;
}): JSX.Element {
  const item = t(`items.${itemId}`);
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        className="h-11 w-11 rounded-full bg-cream-dark text-xl font-black disabled:opacity-40"
        onClick={() => onChange(packs - 1)}
        disabled={packs === 0}
        aria-label={t('belanja.remove', { item })}
      >
        −
      </button>
      <span className="w-6 text-center font-extrabold tabular-nums">{packs}</span>
      <button
        type="button"
        className="h-11 w-11 rounded-full bg-teal text-xl font-black text-cream"
        onClick={() => onChange(packs + 1)}
        aria-label={t('belanja.add', { item })}
      >
        +
      </button>
    </div>
  );
}

/** Wholesale shopping: pick packs, choose ojek or kurir, pay from the wallet. */
export function Belanja(): JSX.Element {
  const sim = useGameStore((s) => s.sim);
  const dispatch = useGameStore((s) => s.dispatch);
  const [cart, setCart] = useState<Readonly<Partial<Record<ItemId, number>>>>({});
  const [method, setMethod] = useState<DeliveryMethod>('kurir');
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [lowOnly, setLowOnly] = useState(false);

  const items = stockableItems();
  const categories = CATEGORIES.filter((c) => items.some((i) => i.category === c));
  const shown = items.filter((item) => {
    if (filter !== 'all' && item.category !== filter) return false;
    if (lowOnly && unitsOf(sim.shop.shelf, item.id) >= item.packSize) return false;
    const needle = query.trim().toLowerCase();
    return needle === '' || t(`items.${item.id}`).toLowerCase().includes(needle);
  });

  const lines: OrderLine[] = useMemo(
    () =>
      (Object.entries(cart) as [ItemId, number][])
        .filter(([, qty]) => qty > 0)
        .map(([itemId, qty]) => ({ itemId, qty })),
    [cart],
  );
  const quote = quoteOrder(sim, lines, method);

  const setPacks = (itemId: ItemId, packs: number): void =>
    setCart((c) => ({ ...c, [itemId]: Math.max(0, packs) }));

  const order = (): void => {
    const before = useGameStore.getState().sim.orders.length;
    dispatch({ type: 'market/order', lines, method });
    if (useGameStore.getState().sim.orders.length > before) setCart({});
  };

  const methodInfo =
    method === 'ojek'
      ? t('belanja.methodInfo.ojek', {
          minutes: DELIVERY.ojekMinutes,
          fee: formatRupiah(DELIVERY.ojekFee),
          max: DELIVERY.ojekMaxPacks,
        })
      : t('belanja.methodInfo.kurir', {
          hour: DELIVERY.kurirHour,
          fee: formatRupiah(DELIVERY.kurirFee),
          free: formatRupiah(DELIVERY.kurirFreeFrom),
        });

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2 border-b border-cream-dark px-4 pb-3 pt-1">
        <div className="flex justify-between text-sm text-ink-soft">
          <span>{t('belanja.balance', { amount: formatRupiah(walletTotal(sim.wallet)) })}</span>
          <span>
            {t('belanja.shelfSpace', { used: slotsUsed(sim.shop.shelf), cap: shelfCapacity() })}
          </span>
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('belanja.search')}
          aria-label={t('belanja.search')}
          className="h-11 w-full rounded-xl border-2 border-cream-dark bg-white px-3 text-base"
        />
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          <button type="button" className={chip(filter === 'all')} onClick={() => setFilter('all')}>
            {t('belanja.all')}
          </button>
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              className={chip(filter === c)}
              onClick={() => setFilter(c)}
            >
              {t(`categories.${c}`)}
            </button>
          ))}
          <button
            type="button"
            className={chip(lowOnly)}
            aria-pressed={lowOnly}
            onClick={() => setLowOnly((v) => !v)}
          >
            {t('belanja.lowStock')}
          </button>
        </div>
      </div>

      <ul className="flex-1 divide-y divide-cream-dark overflow-y-auto px-4">
        {shown.length === 0 && (
          <li className="py-6 text-center text-ink-soft">{t('belanja.noResults')}</li>
        )}
        {shown.map((item) => (
          <li key={item.id} className="flex items-center gap-3 py-2.5">
            <ItemIcon itemId={item.id} size={40} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{t(`items.${item.id}`)}</p>
              <p className="text-sm text-ink-soft">
                {t('common.perPack', { price: formatRupiah(packPrice(sim.market, item.id)) })} ·{' '}
                {t('common.pack', { n: item.packSize })}
              </p>
              <p className="text-sm text-ink-soft">
                {t('belanja.onShelf', { n: unitsOf(sim.shop.shelf, item.id) })}
              </p>
            </div>
            <Stepper
              itemId={item.id}
              packs={cart[item.id] ?? 0}
              onChange={(n) => setPacks(item.id, n)}
            />
          </li>
        ))}
      </ul>

      {(sim.orders.length > 0 || sim.boxes.length > 0) && (
        <div className="border-t border-cream-dark bg-cream-dark/40 px-4 py-2 text-sm">
          {sim.orders.length > 0 && <p className="font-bold">{t('belanja.pending')}</p>}
          {sim.orders.map((o) => (
            <p key={o.id} className="text-ink-soft">
              {t(`belanja.eta.${o.method}`, { time: formatGameTime(o.eta) })} ·{' '}
              {o.lines.map((l) => `${t(`items.${l.itemId}`)} ×${l.qty}`).join(', ')}
            </p>
          ))}
          {sim.boxes.length > 0 && (
            <p className="font-bold text-terracotta-dark">
              {t('belanja.boxesWaiting', { n: sim.boxes.length })}
            </p>
          )}
        </div>
      )}

      <div className="space-y-2 border-t-2 border-cream-dark bg-white/70 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
        <div className="flex gap-2" role="radiogroup" aria-label={t('belanja.cart')}>
          {(['ojek', 'kurir'] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={method === m}
              className={`${chip(method === m)} flex-1`}
              onClick={() => setMethod(m)}
            >
              {t(`belanja.method.${m}`)}
            </button>
          ))}
        </div>
        <p className="text-xs text-ink-soft">{methodInfo}</p>
        {lines.length === 0 ? (
          <p className="text-sm text-ink-soft">{t('belanja.cartEmpty')}</p>
        ) : (
          <dl className="grid grid-cols-[1fr_auto] gap-x-3 text-sm tabular-nums">
            <dt>{t('belanja.goods')}</dt>
            <dd className="text-right">{formatRupiah(quote.goods)}</dd>
            <dt>{t('belanja.fee')}</dt>
            <dd className="text-right">
              {quote.fee === 0 ? t('common.free') : formatRupiah(quote.fee)}
            </dd>
            <dt className="font-extrabold">{t('belanja.total')}</dt>
            <dd className="text-right font-extrabold">{formatRupiah(quote.total)}</dd>
          </dl>
        )}
        {quote.problem && lines.length > 0 && (
          <p className="text-sm font-bold text-terracotta-dark" role="alert">
            {t(`belanja.problem.${quote.problem}`, { max: DELIVERY.ojekMaxPacks })}
          </p>
        )}
        <button
          type="button"
          onClick={order}
          disabled={quote.problem !== null}
          className="h-12 w-full rounded-2xl bg-terracotta text-lg font-extrabold text-cream shadow-md transition-transform active:scale-[0.98] disabled:bg-cream-dark disabled:text-ink-soft"
        >
          {t('belanja.order')}
        </button>
      </div>
    </div>
  );
}
