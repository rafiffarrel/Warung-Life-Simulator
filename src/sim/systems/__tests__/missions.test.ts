import { describe, expect, it } from 'vitest';
import { DAILIES } from '../../../config/game';
import { ITEMS } from '../../../content/items';
import { DAILY_POOL, MISSIONS, type MissionId } from '../../../content/missions';
import type { NpcId } from '../../../content/npcs';
import { bareState, withStock } from '../../__tests__/support/fixtures';
import { atTime } from '../../__tests__/support/run';
import { applyAction } from '../../reducer';
import { denomTotal } from '../../money';
import type { GameState } from '../../state';
import { pickDailies } from '../dailies';
import {
  applyReward,
  conditionMet,
  currentStep,
  deliverForMission,
  offerMissions,
  rollDailies,
  updateMissions,
} from '../missions';
import { addToday } from '../stats';
import { sinceNow } from '../tasks';

const keys = (events: readonly { readonly type: string }[]): string[] =>
  events.flatMap((e) => ('key' in e && typeof e.key === 'string' ? [e.key] : []));

/** Pak Darmo standing next to an outdoor resident at 10:00. */
function besides(npcId: NpcId, affinity: number, state: GameState = bareState()): GameState {
  const base = atTime(state, 10);
  const npc = { ...base.npcs[npcId], indoors: false, shopping: false, affinity };
  return {
    ...base,
    npcs: { ...base.npcs, [npcId]: npc },
    player: { ...base.player, pos: npc.pos },
  };
}

/** A side-story already running, waiting on `step`. */
function running(state: GameState, id: MissionId, step: number): GameState {
  return {
    ...state,
    missions: {
      ...state.missions,
      active: { ...state.missions.active, [id]: { step, since: sinceNow(state) } },
    },
  };
}

describe('conditions', () => {
  it('check level, friendship and earlier stories', () => {
    const state = besides('buEuis', 35);
    expect(conditionMet(state, { kind: 'level', min: 1 })).toBe(true);
    expect(conditionMet(state, { kind: 'level', min: 2 })).toBe(false);
    expect(conditionMet(state, { kind: 'affinity', npcId: 'buEuis', min: 30 })).toBe(true);
    expect(conditionMet(state, { kind: 'missionDone', id: 'euis_arisan' })).toBe(false);
    const done = { ...state, missions: { ...state.missions, done: ['euis_arisan' as const] } };
    expect(conditionMet(done, { kind: 'missionDone', id: 'euis_arisan' })).toBe(true);
  });
});

describe('side-stories', () => {
  it('are offered in a chat once their conditions hold, and never twice', () => {
    expect(offerMissions(besides('buEuis', 10), 'buEuis').events).toEqual([]);
    const offered = offerMissions(besides('buEuis', 35), 'buEuis');
    expect(offered.state.missions.active.euis_arisan?.step).toBe(0);
    expect(offered.events).toEqual([
      expect.objectContaining({ key: 'toast.mission.new', vars: { mission: 'euis_arisan' } }),
    ]);
    expect(offerMissions(offered.state, 'buEuis').events).toEqual([]);
    expect(offerMissions(besides('buEuis', 35), 'dede').events).toEqual([]);
  });

  it('start from the chat that offered them, so a first "talk to" step is done', () => {
    const chatted = applyAction(besides('buEuis', 35), { type: 'npc/talk', npcId: 'buEuis' });
    expect(keys(chatted.events)).toContain('toast.mission.new');
    const moved = updateMissions(chatted.state);
    expect(currentStep(moved.state, 'euis_arisan')).toEqual(MISSIONS.euis_arisan.steps[1]);
    expect(currentStep(moved.state, 'euis_resep')).toBeNull();
  });

  it('take goods from the shelf, paid at the fair price into the drawer', () => {
    const start = running(
      withStock(besides('buEuis', 35), { gula_pasir: 5, teh_celup: 1 }),
      'euis_arisan',
      1,
    );
    const drawer = denomTotal(start.wallet.drawer);
    const { state, events } = deliverForMission(start, 'euis_arisan');
    const revenue = ITEMS.gula_pasir.refPrice * 3;
    expect(denomTotal(state.wallet.drawer)).toBe(drawer + revenue);
    expect(state.stats.today.revenue).toBe(revenue);
    expect(state.stats.today.cogs).toBe(3_000);
    expect(state.stats.todayItems.gula_pasir).toBe(3);
    expect(currentStep(state, 'euis_arisan')).toEqual(MISSIONS.euis_arisan.steps[2]);
    expect(keys(events)).toEqual(['toast.mission.delivered']);
    expect(keys(deliverForMission(state, 'euis_arisan').events)).toEqual(['toast.mission.short']);
  });

  it('need the resident close by and a running delivery step', () => {
    const start = running(withStock(besides('buEuis', 35), { gula_pasir: 5 }), 'euis_arisan', 1);
    const away = { ...start, player: { ...start.player, pos: { x: 200, z: 200 } } };
    expect(keys(deliverForMission(away, 'euis_arisan').events)).toEqual(['toast.mission.far']);
    expect(deliverForMission(start, 'ujang_kopi').events).toEqual([]);
  });

  it('pay their rewards when the last step is done', () => {
    const start = running(withStock(besides('buEuis', 35), { teh_celup: 2 }), 'euis_arisan', 2);
    const { state, events } = deliverForMission(start, 'euis_arisan');
    expect(state.missions.active.euis_arisan).toBeUndefined();
    expect(state.missions.done).toContain('euis_arisan');
    expect(state.wallet.savings).toBe(start.wallet.savings + 25_000);
    expect(state.stats.today.rewards).toBe(25_000);
    expect(state.npcs.buEuis.affinity).toBe(40);
    expect(keys(events)).toEqual(['toast.mission.delivered', 'toast.mission.done']);
  });

  it('wait on goals such as friendship until they are met', () => {
    const start = running(besides('ceuNining', 30), 'nining_lapang', 0);
    expect(updateMissions(start).state.missions.active.nining_lapang?.step).toBe(0);
    const friends = {
      ...start,
      npcs: { ...start.npcs, ceuNining: { ...start.npcs.ceuNining, affinity: 60 } },
    };
    expect(updateMissions(friends).state.missions.active.nining_lapang?.step).toBe(1);
  });
});

describe('rewards', () => {
  const state = besides('kangAsep', 20);

  it('unlock goods, discounts, regulars and perks, each once', () => {
    const unlocked = applyReward(state, { kind: 'unlockItem', itemId: 'telur' });
    expect(unlocked.shop.unlocked).toEqual(['telur']);
    expect(applyReward(unlocked, { kind: 'unlockItem', itemId: 'telur' })).toBe(unlocked);
    const discount = applyReward(state, { kind: 'upgradeDiscount', upgradeId: 'kulkas', pct: 20 });
    expect(discount.progression.discounts.kulkas).toBe(20);
    expect(applyReward(state, { kind: 'loyal', npcId: 'kangAsep' }).npcs.kangAsep.loyal).toBe(true);
    const perk = applyReward(state, { kind: 'perk', perk: 'ojekHalfFee' });
    expect(perk.progression.perks).toEqual(['ojekHalfFee']);
    expect(applyReward(perk, { kind: 'perk', perk: 'ojekHalfFee' })).toBe(perk);
    expect(applyReward(state, { kind: 'reputation', amount: 3 }).reputation).toBe(
      state.reputation + 3,
    );
  });
});

describe('daily tasks', () => {
  it('are drawn without repeats, the same for the same seed and day', () => {
    const picked = pickDailies(7, 3);
    expect(picked).toHaveLength(DAILIES.count);
    expect(new Set(picked).size).toBe(DAILIES.count);
    expect(pickDailies(7, 3)).toEqual(picked);
    for (const id of picked) expect(DAILY_POOL.map((m) => m.id)).toContain(id);
    const days = Array.from({ length: 10 }, (_, i) => pickDailies(7, i + 1).join());
    expect(new Set(days).size).toBeGreaterThan(1);
  });

  it('roll over each morning and pay out once when done', () => {
    const start = atTime(bareState(), 10);
    const today = {
      ...start,
      missions: {
        ...start.missions,
        daily: {
          day: start.clock.day,
          ids: ['harian_sapu' as const, 'harian_layani' as const],
          done: [],
        },
      },
    };
    const swept = updateMissions(addToday(today, { sweeps: 1 }));
    expect(swept.state.missions.daily.done).toEqual(['harian_sapu']);
    expect(swept.state.wallet.savings).toBe(start.wallet.savings + 5_000);
    expect(keys(swept.events)).toEqual(['toast.daily.done']);
    expect(updateMissions(swept.state).events).toEqual([]);

    const stale = {
      ...today,
      missions: { ...today.missions, daily: { ...today.missions.daily, day: 0 } },
    };
    expect(updateMissions(addToday(stale, { sweeps: 1 })).events).toEqual([]);

    const tomorrow = rollDailies({ ...swept.state, clock: { ...swept.state.clock, day: 2 } });
    expect(tomorrow.missions.daily).toEqual({
      day: 2,
      ids: pickDailies(tomorrow.seed, 2),
      done: [],
    });
  });
});
