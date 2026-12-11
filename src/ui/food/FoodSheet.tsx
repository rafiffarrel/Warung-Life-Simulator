import type { JSX } from 'react';
import { FISH, FISH_IDS } from '../../content/fish';
import { FOOD, NEED_IDS } from '../../content/food';
import { ITEM_LIST } from '../../content/items';
import { t } from '../../i18n';
import { canEatHere, spareUnits } from '../../sim/systems/needs';
import { useGameStore } from '../../store/gameStore';
import { useUiStore } from '../../store/uiStore';
import { FishIcon } from '../components/Icons';
import { ItemIcon } from '../components/ItemIcon';
import { Sheet } from '../components/Sheet';

/** Eating and drinking from his own shelf, at the warung or at home (brief §4). */
export function FoodSheet(): JSX.Element | null {
  const overlay = useUiStore((s) => s.overlay);
  const closeOverlay = useUiStore((s) => s.closeOverlay);
  const sim = useGameStore((s) => s.sim);
  const dispatch = useGameStore((s) => s.dispatch);
  if (overlay !== 'food') return null;
  const here = canEatHere(sim);
  const edible = ITEM_LIST.filter((i) => FOOD[i.id] && spareUnits(sim, i.id) > 0);
  const fish = FISH_IDS.filter((id) => (sim.player.pantry[id] ?? 0) > 0);
  return (
    <Sheet title={t('food.title')} onClose={closeOverlay}>
      <div className="flex h-full flex-col gap-2 overflow-y-auto px-3 pb-4">
        <p className={`text-sm ${here ? 'text-ink-soft' : 'font-bold text-terracotta-dark'}`}>
          {here ? t('food.hint') : t('food.notHere')}
        </p>
        {edible.length === 0 && fish.length === 0 && (
          <p className="p-2 text-sm text-ink-soft">{t('food.empty')}</p>
        )}
        {fish.length > 0 && (
          <ul className="space-y-1.5" aria-label={t('fishing.pantry')}>
            {fish.map((id) => {
              const name = t(`fishing.names.${id}`);
              return (
                <li key={id}>
                  <button
                    type="button"
                    disabled={!here}
                    onClick={() => dispatch({ type: 'player/eatFish', fishId: id })}
                    className="flex w-full items-center gap-2 rounded-xl bg-white px-2 py-1.5 text-left shadow-sm transition-transform active:scale-[0.98] disabled:opacity-50"
                  >
                    <FishIcon size={34} />
                    <span className="flex-1">
                      <span className="block text-sm font-bold">
                        {t('fishing.grill', { fish: name })}
                      </span>
                      <span className="rounded-full bg-paddy-light px-2 text-[11px] font-bold">
                        {t('fishing.kenyang', { n: FISH[id].lapar })}
                      </span>
                    </span>
                    <span className="text-xs font-bold text-ink-soft">
                      ×{sim.player.pantry[id]}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <ul className="space-y-1.5">
          {edible.map((item) => {
            const effect = FOOD[item.id] ?? {};
            const name = t(`items.${item.id}`);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  disabled={!here}
                  onClick={() => dispatch({ type: 'player/eat', itemId: item.id })}
                  aria-label={t('food.eat', { item: name })}
                  className="flex w-full items-center gap-2 rounded-xl bg-white px-2 py-1.5 text-left shadow-sm transition-transform active:scale-[0.98] disabled:opacity-50"
                >
                  <ItemIcon itemId={item.id} size={34} />
                  <span className="flex-1">
                    <span className="block text-sm font-bold">{name}</span>
                    <span className="flex flex-wrap gap-1">
                      {NEED_IDS.filter((id) => (effect[id] ?? 0) > 0).map((id) => (
                        <span
                          key={id}
                          className="rounded-full bg-paddy-light px-2 text-[11px] font-bold"
                        >
                          {t(`food.effect.${id}`, { n: effect[id] ?? 0 })}
                        </span>
                      ))}
                    </span>
                  </span>
                  <span className="text-xs font-bold text-ink-soft">
                    {t('counter.stock', { n: spareUnits(sim, item.id) })}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </Sheet>
  );
}
