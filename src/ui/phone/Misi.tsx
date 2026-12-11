import { useState, type JSX, type ReactNode } from 'react';
import { PROGRESSION, TUITION } from '../../config/game';
import { levelDef } from '../../content/levels';
import { MISSIONS, isSideMission, type MissionId, type Reward } from '../../content/missions';
import type { NpcId } from '../../content/npcs';
import { LANDLORD_SPOT } from '../../content/village';
import { t } from '../../i18n';
import type { GameState } from '../../sim/state';
import { tuitionDueDay, tuitionFor } from '../../sim/systems/bills';
import { atMaxLevel } from '../../sim/systems/progression';
import { sinceMorning } from '../../sim/systems/tasks';
import { useGameStore } from '../../store/gameStore';
import { useUiStore, type MapTarget } from '../../store/uiStore';
import { formatRupiah, itemName, missionTitle, npcName, upgradeName } from '../format';
import { TaskList } from '../progress/LevelSheet';
import { taskRow } from '../progress/taskText';

type Tab = 'utama' | 'warga' | 'harian';

function Card({
  title,
  sub,
  children,
}: {
  readonly title: string;
  readonly sub?: string;
  readonly children?: ReactNode;
}): JSX.Element {
  return (
    <section className="space-y-2 rounded-2xl bg-white p-3 shadow-sm">
      <div>
        <h3 className="font-extrabold">{title}</h3>
        {sub && <p className="text-xs text-ink-soft">{sub}</p>}
      </div>
      {children}
    </section>
  );
}

/** "Tunjukkan di peta": marks the target and opens the Peta app. */
function MapButton({ target }: { readonly target: MapTarget }): JSX.Element {
  const track = useUiStore((s) => s.track);
  const openPhone = useUiStore((s) => s.openPhone);
  return (
    <button
      type="button"
      onClick={() => {
        track(target);
        openPhone('peta');
      }}
      className="min-h-11 w-full rounded-xl bg-teal px-3 text-sm font-extrabold text-cream shadow"
    >
      {t('misi.showOnMap')}
    </button>
  );
}

/** Where a resident is right now, by their schedule. */
export function whereIs(state: GameState, npcId: NpcId): string {
  const npc = state.npcs[npcId];
  const name = npcName(npcId);
  if (npc.indoors) return t('misi.whereIndoors', { name });
  const place = npc.at === 'home' ? t('peta.home') : t(`peta.places.${npc.at}`);
  return t('misi.where', { name, place });
}

function Utama({ sim }: { readonly sim: GameState }): JSX.Element {
  const { level, since } = sim.progression;
  const { semester, rentOwed } = sim.bills;
  return (
    <div className="space-y-3">
      {sim.won && (
        <p className="rounded-2xl bg-paddy-light p-3 text-sm font-bold">{t('misi.main.won')}</p>
      )}
      {!atMaxLevel(sim) && (
        <Card title={t('misi.main.level', { level: level + 1 })}>
          <TaskList rows={levelDef(level).tasks.map((task) => taskRow(sim, task, since))} />
        </Card>
      )}
      {semester <= TUITION.semesters && (
        <Card
          title={t('misi.main.ukt', { n: semester, amount: formatRupiah(tuitionFor(semester)) })}
          sub={t('misi.main.uktDue', { day: tuitionDueDay(semester) })}
        />
      )}
      {rentOwed > 0 && !sim.progression.kioskOwned && (
        <Card title={t('misi.main.rent', { amount: formatRupiah(rentOwed) })}>
          <MapButton
            target={{ kind: 'place', pos: LANDLORD_SPOT, label: 'peta.places.rumahRohman' }}
          />
        </Card>
      )}
      {!sim.progression.kioskOwned && (
        <Card
          title={t('misi.main.kiosk')}
          sub={t('misi.main.kioskHint', { price: formatRupiah(PROGRESSION.kioskPrice) })}
        >
          {atMaxLevel(sim) && (
            <MapButton
              target={{ kind: 'place', pos: LANDLORD_SPOT, label: 'peta.places.rumahRohman' }}
            />
          )}
        </Card>
      )}
    </div>
  );
}

function rewardText(reward: Reward): string {
  switch (reward.kind) {
    case 'money':
      return t('missions.rewards.money', { amount: formatRupiah(reward.amount) });
    case 'reputation':
      return t('missions.rewards.reputation', { n: reward.amount });
    case 'affinity':
      return t('missions.rewards.affinity', { name: npcName(reward.npcId), n: reward.amount });
    case 'unlockItem':
      return t('missions.rewards.unlockItem', { item: itemName(reward.itemId) });
    case 'upgradeDiscount':
      return t('missions.rewards.upgradeDiscount', {
        pct: reward.pct,
        upgrade: upgradeName(reward.upgradeId),
      });
    case 'loyal':
      return t('missions.rewards.loyal', { name: npcName(reward.npcId) });
    case 'perk':
      return t(`missions.rewards.perk.${reward.perk}`);
  }
}

function SideMission({
  sim,
  id,
}: {
  readonly sim: GameState;
  readonly id: MissionId;
}): JSX.Element {
  const mission = MISSIONS[id];
  const progress = sim.missions.active[id];
  const giver = mission.giver;
  const rows = mission.steps.flatMap((step, i) => {
    if (!progress || i > progress.step) return [];
    if (i < progress.step)
      return [{ ...taskRow(sim, step, progress.since), done: true, progress: t('tasks.done') }];
    return [taskRow(sim, step, progress.since)];
  });
  return (
    <Card
      title={missionTitle(id)}
      sub={[
        giver ? t('misi.from', { name: npcName(giver) }) : '',
        progress ? t('misi.step', { n: progress.step + 1, total: mission.steps.length }) : '',
      ]
        .filter(Boolean)
        .join(' · ')}
    >
      {isSideMission(id) && <p className="text-sm">{t(`missions.intro.${id}`)}</p>}
      <TaskList rows={rows} />
      <p className="text-xs text-ink-soft">
        <span className="font-bold">{t('misi.reward')}:</span>{' '}
        {mission.rewards.map(rewardText).join(', ')}
      </p>
      {giver && (
        <>
          <p className="text-xs font-semibold text-teal-dark">{whereIs(sim, giver)}</p>
          <MapButton target={{ kind: 'npc', npcId: giver }} />
        </>
      )}
    </Card>
  );
}

function Warga({ sim }: { readonly sim: GameState }): JSX.Element {
  const active = Object.keys(sim.missions.active) as MissionId[];
  const done = sim.missions.done.filter((id) => MISSIONS[id].kind === 'side');
  return (
    <div className="space-y-3">
      {active.length === 0 && (
        <p className="p-4 text-center text-sm text-ink-soft">{t('misi.empty')}</p>
      )}
      {active.map((id) => (
        <SideMission key={id} sim={sim} id={id} />
      ))}
      {done.length > 0 && (
        <Card title={t('misi.finished')}>
          <ul className="space-y-1 text-sm">
            {done.map((id) => (
              <li key={id} className="flex items-center gap-2">
                <span aria-hidden className="text-paddy-dark">
                  ✓
                </span>
                {missionTitle(id)}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function Harian({ sim }: { readonly sim: GameState }): JSX.Element {
  const { ids, done } = sim.missions.daily;
  const from = sinceMorning(sim);
  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-soft">{t('misi.dailyHint')}</p>
      {ids.map((id) => {
        const [task] = MISSIONS[id].steps;
        const row = task ? taskRow(sim, task, from) : null;
        return (
          <Card
            key={id}
            title={missionTitle(id)}
            sub={MISSIONS[id].rewards.map(rewardText).join(', ')}
          >
            {row && <TaskList rows={[{ ...row, done: row.done || done.includes(id) }]} />}
          </Card>
        );
      })}
    </div>
  );
}

/** Goals in three tabs: the main story, residents' requests and today's tasks. */
export function Misi(): JSX.Element {
  const sim = useGameStore((s) => s.sim);
  const [tab, setTab] = useState<Tab>('utama');
  const tabs: readonly Tab[] = ['utama', 'warga', 'harian'];
  return (
    <div className="flex h-full flex-col">
      <div role="tablist" className="mx-3 mb-2 flex gap-1 rounded-2xl bg-cream-dark p-1">
        {tabs.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`min-h-10 flex-1 rounded-xl text-sm font-extrabold ${
              tab === id ? 'bg-cream shadow' : 'text-ink-soft'
            }`}
          >
            {t(`misi.tabs.${id}`)}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-6">
        {tab === 'utama' && <Utama sim={sim} />}
        {tab === 'warga' && <Warga sim={sim} />}
        {tab === 'harian' && <Harian sim={sim} />}
      </div>
    </div>
  );
}
