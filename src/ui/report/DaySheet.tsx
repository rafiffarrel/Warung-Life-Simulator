import type { JSX } from 'react';
import { t } from '../../i18n';
import type { DayStats } from '../../sim/state';
import { averageStars, profitOf } from '../../sim/systems/stats';
import { formatRupiah } from '../format';

function Row({
  label,
  value,
  strong = false,
}: {
  readonly label: string;
  readonly value: string;
  readonly strong?: boolean;
}): JSX.Element {
  return (
    <div
      className={`flex justify-between py-1.5 ${strong ? 'border-t-2 border-ink/20 font-extrabold' : ''}`}
    >
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

/**
 * Money moved outside the warung's profit: bills, savings, renovations,
 * prizes and bonuses, and what side jobs and fish brought in.
 */
const BILL_LINES = ['rent', 'tuition', 'jarIn', 'investment', 'rewards', 'sideIncome'] as const;

/** Prizes and side income come in; the rest goes out (a celengan withdrawal shows as money back). */
function signed(key: (typeof BILL_LINES)[number], amount: number): string {
  const out = key === 'rewards' || key === 'sideIncome' ? -amount : amount;
  return out > 0 ? `−${formatRupiah(out)}` : `+${formatRupiah(-out)}`;
}

/** The money and customer lines shared by the Hari ini tab and the day report. */
export function DaySheet({ stats }: { readonly stats: DayStats }): JSX.Element {
  const stars = averageStars(stats);
  const rejected = stats.rejectedPrice + stats.rejectedStockout + stats.rejectedPatience;
  const minus = (n: number): string => (n === 0 ? formatRupiah(0) : `−${formatRupiah(n)}`);
  return (
    <dl className="text-sm">
      <Row label={t('bukuKas.revenue')} value={formatRupiah(stats.revenue)} />
      <Row label={t('bukuKas.cogs')} value={minus(stats.cogs)} />
      <Row label={t('bukuKas.fees')} value={minus(stats.fees)} />
      {stats.spoiled > 0 && <Row label={t('bukuKas.spoiled')} value={minus(stats.spoiled)} />}
      {stats.changeLost > 0 && (
        <Row label={t('bukuKas.changeLost')} value={minus(stats.changeLost)} />
      )}
      {stats.ownUse > 0 && <Row label={t('bukuKas.ownUse')} value={minus(stats.ownUse)} />}
      {stats.debtForgiven > 0 && (
        <Row label={t('bukuKas.debtForgiven')} value={minus(stats.debtForgiven)} />
      )}
      {stats.stolen > 0 && <Row label={t('bukuKas.stolen')} value={minus(stats.stolen)} />}
      <Row label={t('bukuKas.profit')} value={formatRupiah(profitOf(stats))} strong />
      {(stats.creditSales > 0 ||
        stats.debtCollected > 0 ||
        stats.personal > 0 ||
        BILL_LINES.some((k) => stats[k] !== 0)) && <div className="h-3" />}
      {stats.creditSales > 0 && (
        <Row label={t('bukuKas.creditSales')} value={formatRupiah(stats.creditSales)} />
      )}
      {stats.debtCollected > 0 && (
        <Row label={t('bukuKas.debtCollected')} value={formatRupiah(stats.debtCollected)} />
      )}
      {stats.personal > 0 && (
        <Row label={t('bukuKas.personal')} value={formatRupiah(stats.personal)} />
      )}
      {BILL_LINES.filter((k) => stats[k] !== 0).map((k) => (
        <Row key={k} label={t(`bukuKas.${k}`)} value={signed(k, stats[k])} />
      ))}
      <div className="h-3" />
      <Row label={t('bukuKas.served')} value={String(stats.served)} />
      <Row label={t('bukuKas.rejected')} value={String(rejected)} />
      <Row
        label={t('bukuKas.avgStars')}
        value={stars === null ? t('bukuKas.noStars') : stars.toFixed(1)}
      />
      <Row label={t('bukuKas.restock')} value={formatRupiah(stats.restock)} />
    </dl>
  );
}
