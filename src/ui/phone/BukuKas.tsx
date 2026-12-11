import { useState, type JSX } from 'react';
import type { ItemId } from '../../content/items';
import { t } from '../../i18n';
import type { DayReport, DayStats } from '../../sim/state';
import { averageStars, profitOf } from '../../sim/systems/stats';
import { useGameStore } from '../../store/gameStore';
import { StarIcon } from '../components/Icons';
import { ItemIcon } from '../components/ItemIcon';
import { formatGameTime, formatRupiah, npcName } from '../format';

type Tab = 'today' | 'week' | 'best' | 'customers';
const TABS: readonly Tab[] = ['today', 'week', 'best', 'customers'];

/** Profit and loss colours, checked for colour-blind separation against the cream panel. */
const PROFIT = '#13938a';
const LOSS = '#c4643f';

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

const CHART_W = 300;
const CHART_H = 150;
const PAD = 12;
const BAR_W = 22;
const RADIUS = 4;

/** A bar from the zero line with a rounded data end and a square end on the baseline. */
function barPath(x: number, zeroY: number, endY: number): string {
  const w = BAR_W;
  const up = endY < zeroY;
  const r = Math.min(RADIUS, Math.abs(zeroY - endY));
  if (r === 0) return '';
  return up
    ? `M${x},${zeroY} V${endY + r} Q${x},${endY} ${x + r},${endY} H${x + w - r} Q${x + w},${endY} ${x + w},${endY + r} V${zeroY} Z`
    : `M${x},${zeroY} V${endY - r} Q${x},${endY} ${x + r},${endY} H${x + w - r} Q${x + w},${endY} ${x + w},${endY - r} V${zeroY} Z`;
}

/** Profit of the last seven closed days, with a tap/hover readout and a table underneath. */
function WeekChart({ days }: { readonly days: readonly DayReport[] }): JSX.Element {
  const week = days.slice(-7);
  const [picked, setPicked] = useState<number | null>(null);
  if (week.length === 0)
    return <p className="py-8 text-center text-ink-soft">{t('bukuKas.noData')}</p>;

  const max = Math.max(0, ...week.map((d) => d.profit));
  const min = Math.min(0, ...week.map((d) => d.profit));
  const span = max - min || 1;
  const y = (v: number): number => PAD + ((max - v) / span) * (CHART_H - 2 * PAD - 14);
  const zeroY = y(0);
  const slot = (CHART_W - 2 * PAD) / 7;
  const shown = picked === null ? null : week[picked];

  return (
    <figure>
      <figcaption className="mb-1 flex justify-between text-sm font-bold">
        <span>{t('bukuKas.weekChart')}</span>
        <span className="tabular-nums text-ink-soft" aria-live="polite">
          {shown
            ? `${t('bukuKas.dayShort', { day: shown.day })}: ${formatRupiah(shown.profit)}`
            : ''}
        </span>
      </figcaption>
      <svg
        viewBox={`0 0 ${CHART_W} ${CHART_H}`}
        className="w-full"
        role="img"
        aria-label={t('bukuKas.weekChart')}
        onPointerLeave={() => setPicked(null)}
      >
        <line
          x1={PAD}
          x2={CHART_W - PAD}
          y1={zeroY}
          y2={zeroY}
          stroke="#5a4d44"
          strokeOpacity="0.45"
        />
        {week.map((d, i) => {
          const x = PAD + i * slot + (slot - BAR_W) / 2;
          const active = picked === i;
          return (
            <g key={d.day}>
              <path
                d={barPath(x, zeroY, y(d.profit))}
                fill={d.profit >= 0 ? PROFIT : LOSS}
                opacity={picked === null || active ? 1 : 0.55}
              />
              <text
                x={x + BAR_W / 2}
                y={CHART_H - 4}
                textAnchor="middle"
                fontSize="11"
                fill="#5a4d44"
              >
                {t('bukuKas.dayShort', { day: d.day })}
              </text>
              <rect
                x={PAD + i * slot}
                y={0}
                width={slot}
                height={CHART_H}
                fill="transparent"
                onPointerEnter={() => setPicked(i)}
                onPointerDown={() => setPicked(i)}
              >
                <title>{`${t('bukuKas.dayShort', { day: d.day })}: ${formatRupiah(d.profit)}`}</title>
              </rect>
            </g>
          );
        })}
      </svg>
      <table className="mt-2 w-full text-sm">
        <tbody>
          {[...week].reverse().map((d) => (
            <tr key={d.day} className="border-t border-cream-dark">
              <th scope="row" className="py-1 text-left font-semibold">
                {t('bukuKas.dayRow', { day: d.day })}
              </th>
              <td className="text-right tabular-nums">{formatRupiah(d.revenue)}</td>
              <td className="w-28 text-right font-bold tabular-nums">{formatRupiah(d.profit)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

function BestSellers(): JSX.Element {
  const items = useGameStore((s) => s.sim.stats.items);
  const ranked = (Object.entries(items) as [ItemId, { sold: number; revenue: number }][])
    .sort((a, b) => b[1].sold - a[1].sold || b[1].revenue - a[1].revenue)
    .slice(0, 10);
  if (ranked.length === 0)
    return <p className="py-8 text-center text-ink-soft">{t('bukuKas.noData')}</p>;
  return (
    <ol className="divide-y divide-cream-dark">
      {ranked.map(([id, s], i) => (
        <li key={id} className="flex items-center gap-3 py-2">
          <span className="w-5 text-right font-black text-ink-soft">{i + 1}</span>
          <ItemIcon itemId={id} size={32} />
          <span className="min-w-0 flex-1 truncate font-semibold">{t(`items.${id}`)}</span>
          <span className="text-right text-sm tabular-nums">
            <span className="block font-bold">{t('bukuKas.sold', { n: s.sold })}</span>
            <span className="text-ink-soft">{formatRupiah(s.revenue)}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function CustomerLog(): JSX.Element {
  const log = useGameStore((s) => s.sim.stats.customerLog);
  const recent = [...log].reverse().slice(0, 40);
  if (recent.length === 0)
    return <p className="py-8 text-center text-ink-soft">{t('bukuKas.noData')}</p>;
  return (
    <ul className="divide-y divide-cream-dark">
      {recent.map((entry) => (
        <li key={entry.customerId} className="py-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-ink-soft">
              {entry.npcId && <span className="font-bold text-ink">{npcName(entry.npcId)} · </span>}
              {t('bukuKas.customerRow', { day: entry.day, time: formatGameTime(entry.at) })}
            </span>
            <span className="flex gap-1">
              {entry.onCredit && (
                <span className="rounded-full bg-cream-dark px-2 py-0.5 text-xs font-bold">
                  {t('bukuKas.onCredit')}
                </span>
              )}
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                  entry.outcome === 'served' ? 'bg-paddy-light' : 'bg-terracotta-light'
                }`}
              >
                {t(`bukuKas.outcome.${entry.outcome}`)}
              </span>
            </span>
          </div>
          <div className="mt-1 flex items-center gap-1">
            {entry.lines.map((l) => (
              <span key={l.itemId} className="flex items-center text-xs font-bold">
                <ItemIcon itemId={l.itemId} size={22} label={t(`items.${l.itemId}`)} />×{l.qty}
              </span>
            ))}
            <span className="ml-auto flex items-center gap-1 text-sm font-bold tabular-nums">
              {entry.amount > 0 && formatRupiah(entry.amount)}
              {entry.stars !== null && (
                <span
                  className="flex items-center"
                  aria-label={t('sale.stars', { stars: entry.stars })}
                >
                  <StarIcon size={14} />
                  {entry.stars}
                </span>
              )}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Buku Kas: today's sheet, the week's profit, best sellers and recent customers. */
export function BukuKas(): JSX.Element {
  const [tab, setTab] = useState<Tab>('today');
  const today = useGameStore((s) => s.sim.stats.today);
  const days = useGameStore((s) => s.sim.stats.days);
  return (
    <div className="flex h-full flex-col">
      <div className="grid grid-cols-4 gap-1 px-3 pb-2" role="tablist">
        {TABS.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`min-h-11 rounded-xl text-xs font-bold sm:text-sm ${
              tab === id ? 'bg-teal text-cream' : 'bg-cream-dark text-ink'
            }`}
          >
            {t(`bukuKas.tabs.${id}`)}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-4" role="tabpanel">
        {tab === 'today' && <DaySheet stats={today} />}
        {tab === 'week' && <WeekChart days={days} />}
        {tab === 'best' && <BestSellers />}
        {tab === 'customers' && <CustomerLog />}
      </div>
    </div>
  );
}
