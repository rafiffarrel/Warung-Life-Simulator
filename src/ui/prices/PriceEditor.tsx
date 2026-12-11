import type { JSX } from 'react';
import { ECONOMY } from '../../config/game';
import { ITEMS, type ItemId } from '../../content/items';
import { t } from '../../i18n';
import type { Rupiah } from '../../sim/money';
import { fairPrice, packPrice, sellableItems } from '../../sim/systems/market';
import {
  maxPrice,
  minPrice,
  priceBand,
  purchaseChance,
  type PriceBand,
} from '../../sim/systems/pricing';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../../store/gameStore';
import { useUiStore } from '../../store/uiStore';
import { ItemIcon } from '../components/ItemIcon';
import { Sheet } from '../components/Sheet';
import { formatRupiah } from '../format';

const BAND_CLASS: Readonly<Record<PriceBand, string>> = {
  murah: 'bg-teal-light text-teal-dark',
  wajar: 'bg-paddy-light text-ink',
  mahal: 'bg-[#f3d89b] text-ink',
  kemahalan: 'bg-terracotta-light text-ink',
};

/** Next sell price one step down or up, kept inside the allowed range. */
export function steppedPrice(itemId: ItemId, price: Rupiah, direction: -1 | 1): Rupiah {
  const next = price + direction * ECONOMY.priceStep;
  return Math.min(maxPrice(itemId), Math.max(minPrice(), next));
}

function PriceRow({
  itemId,
  price,
  fair,
  unitCost,
  reputation,
}: {
  readonly itemId: ItemId;
  readonly price: Rupiah;
  /** What customers think is fair today: the usual price, or more during harga naik. */
  readonly fair: Rupiah;
  readonly unitCost: Rupiah;
  readonly reputation: number;
}): JSX.Element {
  const name = t(`items.${itemId}`);
  const band = priceBand(price, fair);
  const chance = Math.round(purchaseChance(price, fair, reputation) * 100);
  const spiking = fair !== ITEMS[itemId].refPrice;
  const margin = price - unitCost;
  const set = (next: Rupiah): void =>
    useGameStore.getState().dispatch({ type: 'shop/setPrice', itemId, price: next });
  return (
    <li className="rounded-2xl bg-white p-2.5 shadow-sm">
      <div className="flex items-center gap-2">
        <ItemIcon itemId={itemId} size={36} />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 truncate font-extrabold">
            {name}
            {spiking && (
              <span className="rounded-full bg-terracotta-light px-2 text-[11px] font-bold">
                {t('events.names.hargaNaik')}
              </span>
            )}
          </p>
          <p className="truncate text-xs text-ink-soft">
            {t('prices.ref', { price: formatRupiah(fair) })} ·{' '}
            {t('prices.cost', { price: formatRupiah(unitCost) })}
          </p>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold">
          <span className={`rounded-full px-2 py-0.5 font-bold ${BAND_CLASS[band]}`}>
            {t(`prices.band.${band}`)}
          </span>
          <span>{t('prices.chance', { pct: chance })}</span>
          <span className={margin < 0 ? 'text-terracotta-dark' : 'text-teal-dark'}>
            {margin < 0
              ? t('prices.loss', { amount: formatRupiah(-margin) })
              : t('prices.margin', { amount: formatRupiah(margin) })}
          </span>
        </div>
        <button
          type="button"
          onClick={() => set(steppedPrice(itemId, price, -1))}
          disabled={price <= minPrice()}
          className="h-11 w-11 shrink-0 rounded-full bg-cream-dark text-xl font-black disabled:opacity-40"
          aria-label={t('prices.lower', { item: name })}
        >
          −
        </button>
        <output
          className="w-[5.5rem] shrink-0 text-center font-extrabold tabular-nums"
          aria-label={`${t('prices.sell')} ${name}`}
        >
          {formatRupiah(price)}
        </output>
        <button
          type="button"
          onClick={() => set(steppedPrice(itemId, price, 1))}
          disabled={price >= maxPrice(itemId)}
          className="h-11 w-11 shrink-0 rounded-full bg-teal text-xl font-black text-cream disabled:opacity-40"
          aria-label={t('prices.raise', { item: name })}
        >
          +
        </button>
      </div>
    </li>
  );
}

/**
 * Sell prices for everything the warung can stock, with the band and the
 * chance it sells, both judged against today's fair price (D-112).
 */
export function PriceEditor(): JSX.Element | null {
  const overlay = useUiStore((s) => s.overlay);
  const close = useUiStore((s) => s.closeOverlay);
  const prices = useGameStore((s) => s.sim.shop.prices);
  const market = useGameStore((s) => s.sim.market);
  const reputation = useGameStore((s) => s.sim.reputation);
  const items = useGameStore(useShallow((s) => sellableItems(s.sim)));
  if (overlay !== 'prices') return null;
  return (
    <Sheet title={t('prices.title')} onClose={close}>
      <ul className="h-full space-y-2 overflow-y-auto px-3 pb-6">
        {items.map((item) => (
          <PriceRow
            key={item.id}
            itemId={item.id}
            price={prices[item.id]}
            fair={fairPrice(market, item.id)}
            unitCost={Math.round(packPrice(market, item.id) / item.packSize)}
            reputation={reputation}
          />
        ))}
      </ul>
    </Sheet>
  );
}
