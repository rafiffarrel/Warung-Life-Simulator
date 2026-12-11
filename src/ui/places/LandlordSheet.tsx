import { useState, type JSX } from 'react';
import { PROGRESSION } from '../../config/game';
import { t } from '../../i18n';
import { walletTotal } from '../../sim/money';
import { atMaxLevel } from '../../sim/systems/progression';
import { useGameStore } from '../../store/gameStore';
import { useUiStore } from '../../store/uiStore';
import { Sheet } from '../components/Sheet';
import { formatRupiah } from '../format';

const btn =
  'min-h-12 w-full rounded-xl px-3 text-sm font-extrabold shadow transition-transform active:scale-95 disabled:bg-cream-dark disabled:text-ink-soft';

function KioskCard(): JSX.Element {
  const owned = useGameStore((s) => s.sim.progression.kioskOwned);
  const maxed = useGameStore((s) => atMaxLevel(s.sim));
  const rentOwed = useGameStore((s) => s.sim.bills.rentOwed);
  const money = useGameStore((s) => walletTotal(s.sim.wallet));
  const dispatch = useGameStore((s) => s.dispatch);
  const [confirming, setConfirming] = useState(false);
  const price = formatRupiah(PROGRESSION.kioskPrice);
  return (
    <section className="space-y-2 rounded-2xl bg-white p-3 shadow-sm">
      <h3 className="font-extrabold">{t('landlord.kiosk')}</h3>
      {owned ? (
        <p className="text-sm font-bold text-paddy-dark">{t('landlord.kioskOwned')}</p>
      ) : !maxed ? (
        <p className="text-sm text-ink-soft">
          {t('landlord.kioskLocked', { level: PROGRESSION.maxLevel })}
        </p>
      ) : confirming ? (
        <>
          <p className="text-sm font-bold">{t('landlord.kioskConfirm', { price })}</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setConfirming(false);
                dispatch({ type: 'kiosk/buy' });
              }}
              className={`${btn} bg-paddy text-cream`}
            >
              {t('landlord.yes')}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className={`${btn} bg-cream-dark`}
            >
              {t('landlord.no')}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm">{t('landlord.kioskPrice', { price })}</p>
          {rentOwed > 0 && (
            <p className="text-xs font-bold text-terracotta-dark">{t('toast.kiosk.rentFirst')}</p>
          )}
          <button
            type="button"
            onClick={() => setConfirming(true)}
            disabled={rentOwed > 0 || money < PROGRESSION.kioskPrice}
            className={`${btn} bg-terracotta text-cream`}
          >
            {t('landlord.kioskBuy', { price })}
          </button>
        </>
      )}
    </section>
  );
}

/** Haji Rohman's front porch: pay the week's rent, and later buy the warung outright. */
export function LandlordSheet(): JSX.Element | null {
  const open = useUiStore((s) => s.overlay === 'landlord');
  const closeOverlay = useUiStore((s) => s.closeOverlay);
  const rentOwed = useGameStore((s) => s.sim.bills.rentOwed);
  const money = useGameStore((s) => walletTotal(s.sim.wallet));
  const dispatch = useGameStore((s) => s.dispatch);
  if (!open) return null;
  return (
    <Sheet title={t('landlord.title')} onClose={closeOverlay}>
      <div className="space-y-4 p-4">
        <p className="rounded-2xl bg-white p-3 text-sm italic shadow-sm">{t('landlord.greet')}</p>
        <section className="space-y-2 rounded-2xl bg-white p-3 shadow-sm">
          <h3 className="font-extrabold">{t('tagihan.rent')}</h3>
          {rentOwed > 0 ? (
            <>
              <p className="text-sm font-bold text-terracotta-dark">
                {t('landlord.rentOwed', { amount: formatRupiah(rentOwed) })}
              </p>
              <button
                type="button"
                onClick={() => dispatch({ type: 'rent/pay' })}
                disabled={money < rentOwed}
                className={`${btn} bg-teal text-cream`}
              >
                {t('landlord.pay', { amount: formatRupiah(rentOwed) })}
              </button>
            </>
          ) : (
            <p className="text-sm font-bold text-paddy-dark">{t('landlord.rentClear')}</p>
          )}
        </section>
        <KioskCard />
      </div>
    </Sheet>
  );
}
