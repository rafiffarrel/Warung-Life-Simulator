import type { JSX } from 'react';
import { MISSION_LIST } from '../../content/missions';
import { UPGRADE_LIST, type UpgradeDef } from '../../content/upgrades';
import { t } from '../../i18n';
import { walletTotal } from '../../sim/money';
import { upgradePrice } from '../../sim/systems/progression';
import { useGameStore } from '../../store/gameStore';
import { formatRupiah, npcName, upgradeName } from '../format';

/** The resident whose story gave a discount on this upgrade. */
function discountFrom(id: UpgradeDef['id']): string | null {
  const mission = MISSION_LIST.find((m) =>
    m.rewards.some((r) => r.kind === 'upgradeDiscount' && r.upgradeId === id),
  );
  return mission?.giver ? npcName(mission.giver) : null;
}

function UpgradeRow({ def }: { readonly def: UpgradeDef }): JSX.Element {
  const sim = useGameStore((s) => s.sim);
  const dispatch = useGameStore((s) => s.dispatch);
  const owned = sim.progression.upgrades.includes(def.id);
  const locked = sim.progression.level < def.level;
  const price = upgradePrice(sim, def.id);
  const pct = sim.progression.discounts[def.id];
  const name = upgradeName(def.id);
  const from = discountFrom(def.id);
  return (
    <li className={`rounded-xl bg-white p-3 shadow-sm ${locked ? 'opacity-60' : ''}`}>
      <div className="flex items-start gap-2">
        <div className="flex-1">
          <p className="font-extrabold">{name}</p>
          <p className="text-xs text-ink-soft">{t(`upgrades.desc.${def.id}`)}</p>
          {pct !== undefined && !owned && from && (
            <span className="mt-1 inline-block rounded-full bg-paddy-light px-2 text-[11px] font-bold">
              {t('renovasi.discount', { pct, name: from })}
            </span>
          )}
        </div>
        {owned ? (
          <span className="rounded-full bg-paddy px-3 py-1 text-xs font-extrabold text-cream">
            {t('renovasi.owned')}
          </span>
        ) : locked ? (
          <span className="rounded-full bg-cream-dark px-3 py-1 text-xs font-bold">
            {t('renovasi.locked', { level: def.level })}
          </span>
        ) : (
          <button
            type="button"
            onClick={() => dispatch({ type: 'upgrade/buy', upgradeId: def.id })}
            disabled={walletTotal(sim.wallet) < price}
            aria-label={t('renovasi.buyLabel', { upgrade: name, price: formatRupiah(price) })}
            className="min-h-11 rounded-xl bg-terracotta px-3 text-sm font-extrabold text-cream shadow disabled:bg-cream-dark disabled:text-ink-soft"
          >
            {t('renovasi.buy', { price: formatRupiah(price) })}
          </button>
        )}
      </div>
    </li>
  );
}

/** Renovations for the warung, in the order they open up. */
export function Renovasi(): JSX.Element {
  const money = useGameStore((s) => walletTotal(s.sim.wallet));
  const upgrades = [...UPGRADE_LIST].sort((a, b) => a.level - b.level || a.cost - b.cost);
  return (
    <div className="flex h-full flex-col">
      <p className="px-4 pb-2 text-sm text-ink-soft">
        {t('renovasi.hint')} {t('renovasi.balance', { amount: formatRupiah(money) })}
      </p>
      <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 pb-6">
        {upgrades.map((def) => (
          <UpgradeRow key={def.id} def={def} />
        ))}
      </ul>
    </div>
  );
}
