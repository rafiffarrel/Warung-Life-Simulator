import type { JSX } from 'react';
import { dialogueNode } from '../../content/dialogue';
import { ITEM_LIST } from '../../content/items';
import { MISSIONS, type MissionId } from '../../content/missions';
import { NPCS, type NpcId } from '../../content/npcs';
import { t } from '../../i18n';
import type { Action, CollectTone } from '../../sim/actions';
import type { GameState } from '../../sim/state';
import { owedBy } from '../../sim/systems/debt';
import { currentStep } from '../../sim/systems/missions';
import { spareUnits } from '../../sim/systems/needs';
import { useGameStore } from '../../store/gameStore';
import { useUiStore, type TalkView } from '../../store/uiStore';
import { ItemIcon } from '../components/ItemIcon';
import { Typewriter } from '../components/Typewriter';
import { Sheet } from '../components/Sheet';
import { formatRupiah, itemName, missionTitle, npcName } from '../format';
import { taskLabel } from '../progress/taskText';

const send = (action: Action): void => useGameStore.getState().dispatch(action);

function Affinity({ npcId }: { readonly npcId: NpcId }): JSX.Element {
  const value = useGameStore((s) => Math.round(s.sim.npcs[npcId].affinity));
  return (
    <div
      className="flex items-center gap-2"
      role="meter"
      aria-label={t('npcs.affinity', { n: value })}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
    >
      <span className="text-xs font-bold text-ink-soft">{t('npcs.affinity', { n: value })}</span>
      <span className="h-2 flex-1 overflow-hidden rounded-full bg-cream-dark">
        <span className="block h-full rounded-full bg-terracotta" style={{ width: `${value}%` }} />
      </span>
    </div>
  );
}

function GiftPicker({
  sim,
  npcId,
}: {
  readonly sim: GameState;
  readonly npcId: NpcId;
}): JSX.Element {
  const setGiving = useUiStore((s) => s.setGiving);
  const favourites = new Set(NPCS[npcId].prefs.map((p) => p.itemId));
  const items = ITEM_LIST.filter((i) => spareUnits(sim, i.id) > 0);
  return (
    <div className="space-y-2">
      <p className="text-sm font-bold">{t('talk.giftTitle', { name: npcName(npcId) })}</p>
      {items.length === 0 && <p className="text-sm text-ink-soft">{t('talk.giftEmpty')}</p>}
      <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => {
                send({ type: 'npc/gift', npcId, itemId: item.id });
                setGiving(false);
              }}
              className="relative flex w-full flex-col items-center rounded-xl bg-white px-1 py-1.5 text-center shadow-sm transition-transform active:scale-95"
            >
              <ItemIcon itemId={item.id} size={32} />
              <span className="line-clamp-2 min-h-[2lh] text-[11px] font-semibold leading-tight">
                {t(`items.${item.id}`)}
              </span>
              {favourites.has(item.id) && (
                <span className="absolute -top-1 right-0 rounded-full bg-terracotta px-1.5 text-[10px] font-bold text-cream">
                  {t('talk.favourite')}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => setGiving(false)}
        className="min-h-11 rounded-xl bg-cream-dark px-3 text-sm font-bold"
      >
        {t('common.back')}
      </button>
    </div>
  );
}

function Lines({ talk }: { readonly talk: TalkView }): JSX.Element {
  return (
    <ol className="space-y-2" aria-live="polite">
      {talk.lines.map((line, i) => (
        <li
          key={`${line.key}-${i}`}
          className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm shadow-sm ${
            line.from === 'npc'
              ? 'rounded-bl-sm bg-white'
              : 'ml-auto rounded-br-sm bg-teal text-cream'
          }`}
        >
          {line.from === 'npc' && i === talk.lines.length - 1 ? (
            <Typewriter text={t(line.key)} />
          ) : (
            t(line.key)
          )}
        </li>
      ))}
    </ol>
  );
}

/** Side-stories this resident gave, or whose current step is about them. */
export function missionsFor(sim: GameState, npcId: NpcId): MissionId[] {
  return (Object.keys(sim.missions.active) as MissionId[]).filter((id) => {
    const step = currentStep(sim, id);
    const about = step !== null && 'npcId' in step && step.npcId === npcId;
    return MISSIONS[id].kind === 'side' && (MISSIONS[id].giver === npcId || about);
  });
}

function MissionCard({
  sim,
  npcId,
  id,
}: {
  readonly sim: GameState;
  readonly npcId: NpcId;
  readonly id: MissionId;
}): JSX.Element | null {
  const step = currentStep(sim, id);
  if (!step) return null;
  const handOver = step.kind === 'deliver' && step.npcId === npcId ? step : null;
  const spare = handOver ? spareUnits(sim, handOver.itemId) : 0;
  return (
    <div className="space-y-1.5 rounded-xl border-2 border-sun bg-white p-2">
      <p className="text-xs font-extrabold text-terracotta-dark">
        {t('talk.mission', { title: missionTitle(id) })}
      </p>
      <p className="text-sm font-bold">{taskLabel(step)}</p>
      {handOver && (
        <>
          <button
            type="button"
            disabled={spare < handOver.qty}
            onClick={() => send({ type: 'mission/deliver', missionId: id })}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-terracotta px-3 text-sm font-extrabold text-cream disabled:bg-cream-dark disabled:text-ink-soft"
          >
            <ItemIcon itemId={handOver.itemId} size={24} />
            {t('misi.deliver', { qty: handOver.qty, item: itemName(handOver.itemId) })}
          </button>
          <p className="text-xs text-ink-soft">
            {spare < handOver.qty
              ? t('toast.mission.short', { qty: handOver.qty, item: itemName(handOver.itemId) })
              : t('misi.deliverHint')}
          </p>
        </>
      )}
    </div>
  );
}

function Actions({ sim, talk }: { readonly sim: GameState; readonly talk: TalkView }): JSX.Element {
  const { addTalkLine, setGiving, closeOverlay } = useUiStore.getState();
  const npc = sim.npcs[talk.npcId];
  const node = dialogueNode(talk.nodeId);
  const asking = npc.openNode === talk.nodeId ? (node?.choices ?? []) : [];
  const owed = owedBy(sim, talk.npcId);
  const askedToday = npc.lastAskDay === sim.clock.day;
  const giftedToday = npc.lastGiftDay === sim.clock.day;
  const collect = (tone: CollectTone): void => {
    addTalkLine({
      from: 'darmo',
      key: tone === 'halus' ? 'dialogue.darmo.collectGently' : 'dialogue.darmo.collectFirmly',
    });
    send({ type: 'debt/collect', npcId: talk.npcId, tone });
  };
  return (
    <div className="space-y-2">
      {missionsFor(sim, talk.npcId).map((id) => (
        <MissionCard key={id} sim={sim} npcId={talk.npcId} id={id} />
      ))}
      {asking.map((choice, i) => (
        <button
          key={choice.text}
          type="button"
          onClick={() => {
            addTalkLine({ from: 'darmo', key: choice.text });
            send({ type: 'npc/choose', npcId: talk.npcId, choice: i });
          }}
          className="block min-h-11 w-full rounded-xl border-2 border-teal bg-white px-3 py-2 text-left text-sm font-bold text-teal-dark"
        >
          {t(choice.text)}
        </button>
      ))}
      {owed > 0 && (
        <div className="rounded-xl bg-terracotta-light/40 p-2">
          <p className="text-sm font-bold">{t('talk.owes', { amount: formatRupiah(owed) })}</p>
          {askedToday ? (
            <p className="text-xs text-ink-soft">{t('talk.askedToday')}</p>
          ) : (
            <div className="mt-1 flex gap-2">
              <button
                type="button"
                onClick={() => collect('halus')}
                className="min-h-11 flex-1 rounded-xl bg-white px-2 text-sm font-bold"
              >
                {t('talk.collectGently')}
              </button>
              <button
                type="button"
                onClick={() => collect('tegas')}
                className="min-h-11 flex-1 rounded-xl bg-terracotta px-2 text-sm font-bold text-cream"
              >
                {t('talk.collectFirmly')}
              </button>
            </div>
          )}
        </div>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          disabled={giftedToday}
          onClick={() => setGiving(true)}
          className="min-h-11 flex-1 rounded-xl bg-paddy px-3 text-sm font-bold text-cream disabled:bg-cream-dark disabled:text-ink-soft"
        >
          {giftedToday ? t('talk.giftDone') : t('talk.gift')}
        </button>
        <button
          type="button"
          onClick={closeOverlay}
          className="min-h-11 flex-1 rounded-xl bg-cream-dark px-3 text-sm font-bold"
        >
          {t('talk.bye')}
        </button>
      </div>
    </div>
  );
}

/** A chat with a resident: what they say, a question to answer, a gift, a debt to ask about. */
export function TalkSheet(): JSX.Element | null {
  const talk = useUiStore((s) => (s.overlay === 'talk' ? s.talk : null));
  const closeOverlay = useUiStore((s) => s.closeOverlay);
  const sim = useGameStore((s) => s.sim);
  if (!talk) return null;
  return (
    <Sheet title={t('talk.title', { name: npcName(talk.npcId) })} onClose={closeOverlay}>
      <div className="flex h-full flex-col gap-3 overflow-y-auto px-3 pb-4">
        <div>
          <p className="text-sm text-ink-soft">{t(`npcs.roles.${talk.npcId}`)}</p>
          <Affinity npcId={talk.npcId} />
        </div>
        <Lines talk={talk} />
        {talk.giving ? (
          <GiftPicker sim={sim} npcId={talk.npcId} />
        ) : (
          <Actions sim={sim} talk={talk} />
        )}
      </div>
    </Sheet>
  );
}
