import type { JSX } from 'react';
import { PROGRESSION } from '../../config/game';
import { ITEM_LIST } from '../../content/items';
import { levelDef } from '../../content/levels';
import { UPGRADE_LIST } from '../../content/upgrades';
import { t } from '../../i18n';
import { rentFor } from '../../sim/systems/bills';
import { atMaxLevel, levelReady } from '../../sim/systems/progression';
import { useGameStore } from '../../store/gameStore';
import { useUiStore } from '../../store/uiStore';
import { Sheet } from '../components/Sheet';
import { formatRupiah, upgradeName } from '../format';
import { taskRow, type TaskRow } from './taskText';

export function TaskList({ rows }: { readonly rows: readonly TaskRow[] }): JSX.Element {
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.label} className="rounded-xl bg-white p-2.5 shadow-sm">
          <div className="flex items-center gap-2">
            <span
              aria-hidden
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm font-black ${
                row.done ? 'bg-paddy text-cream' : 'border-2 border-cream-dark'
              }`}
            >
              {row.done ? '✓' : ''}
            </span>
            <p className={`flex-1 text-sm font-bold ${row.done ? 'text-ink-soft' : ''}`}>
              {row.label}
            </p>
            {row.progress && (
              <p className="text-xs font-extrabold tabular-nums text-teal-dark">{row.progress}</p>
            )}
          </div>
          {!row.done && row.fraction > 0 && (
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-cream-dark">
              <div
                className="h-full rounded-full bg-teal"
                style={{ width: `${row.fraction * 100}%` }}
              />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

/** What opens at the next level: new goods, renovations and the new rent. */
function NextLevel({ level }: { readonly level: number }): JSX.Element {
  const items = ITEM_LIST.filter((i) => i.unlockLevel === level && i.season === undefined).length;
  const upgrades = UPGRADE_LIST.filter((u) => u.level === level).map((u) => upgradeName(u.id));
  const rent = rentFor(level);
  return (
    <section className="rounded-2xl bg-cream-dark/60 p-3 text-sm">
      <h3 className="mb-1 font-extrabold">{t('level.next', { level })}</h3>
      <ul className="list-inside list-disc space-y-0.5 text-ink-soft">
        {items > 0 && <li>{t('level.nextItems', { n: items })}</li>}
        {upgrades.length > 0 && <li>{t('level.nextUpgrades', { names: upgrades.join(', ') })}</li>}
        {rent !== rentFor(level - 1) && (
          <li>{t('level.nextRent', { amount: formatRupiah(rent) })}</li>
        )}
      </ul>
    </section>
  );
}

/** The warung's level: this level's tasks and the "Naik Level" button. */
export function LevelSheet(): JSX.Element | null {
  const open = useUiStore((s) => s.overlay === 'level');
  const close = useUiStore((s) => s.closeOverlay);
  const sim = useGameStore((s) => s.sim);
  const dispatch = useGameStore((s) => s.dispatch);
  if (!open) return null;
  const { level, since } = sim.progression;
  const top = atMaxLevel(sim);
  const ready = levelReady(sim);
  const rows = levelDef(level).tasks.map((task) => taskRow(sim, task, since));
  return (
    <Sheet title={t('level.title', { level })} onClose={close}>
      <div className="flex h-full flex-col gap-3 overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {top ? (
          <p className="rounded-2xl bg-paddy-light p-3 text-center font-bold">{t('level.max')}</p>
        ) : (
          <>
            <h3 className="font-extrabold">{t('level.tasks')}</h3>
            <TaskList rows={rows} />
            <NextLevel level={Math.min(level + 1, PROGRESSION.maxLevel)} />
            <span className="flex-1" />
            <button
              type="button"
              disabled={!ready}
              onClick={() => {
                dispatch({ type: 'level/up' });
                close();
              }}
              className="min-h-12 rounded-2xl bg-terracotta text-lg font-extrabold text-cream shadow-md disabled:bg-cream-dark disabled:text-ink-soft"
            >
              {ready ? t('level.levelUp', { level: level + 1 }) : t('level.notReady')}
            </button>
          </>
        )}
      </div>
    </Sheet>
  );
}
