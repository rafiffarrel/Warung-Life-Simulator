import { describe, expect, it } from 'vitest';
import { SOCIAL } from '../../../config/game';
import { MUST_SAY, dialogueNode } from '../../../content/dialogue';
import { NPCS, type NpcId } from '../../../content/npcs';
import type { DebtEntry, GameState } from '../../state';
import { bareState, withStock } from '../../__tests__/support/fixtures';
import { atTime } from '../../__tests__/support/run';
import {
  canTalkTo,
  candidates,
  changeAffinity,
  chooseReply,
  giveGift,
  owes,
  talkGain,
  talkTo,
  timeOfDay,
} from '../social';

/** Pak Darmo standing next to an outdoor resident. */
function besides(npcId: NpcId, state: GameState = atTime(bareState(), 10)): GameState {
  const npc = { ...state.npcs[npcId], indoors: false, shopping: false };
  return {
    ...state,
    npcs: { ...state.npcs, [npcId]: npc },
    player: { ...state.player, pos: npc.pos },
  };
}

const debt = (npcId: NpcId): DebtEntry => ({
  id: 99,
  npcId,
  lines: [],
  amount: 5_000,
  remaining: 5_000,
  createdDay: 1,
  promisedDay: 3,
  asks: 0,
});

describe('affinity', () => {
  it('stays within 0..100', () => {
    const s = bareState();
    expect(changeAffinity(s, 'dede', 500).npcs.dede.affinity).toBe(100);
    expect(changeAffinity(s, 'dede', -500).npcs.dede.affinity).toBe(0);
    expect(changeAffinity(s, 'dede', 0)).toBe(s);
  });
});

describe('chatting', () => {
  it('reads the time of day', () => {
    const s = bareState();
    expect(timeOfDay(atTime(s, 7))).toBe('pagi');
    expect(timeOfDay(atTime(s, 12))).toBe('siang');
    expect(timeOfDay(atTime(s, 16))).toBe('sore');
    expect(timeOfDay(atTime(s, 21))).toBe('malam');
  });

  it('needs Pak Darmo close to someone who is outside', () => {
    const near = besides('pakRt');
    expect(canTalkTo(near, 'pakRt')).toBe(true);
    const indoors = {
      ...near,
      npcs: { ...near.npcs, pakRt: { ...near.npcs.pakRt, indoors: true } },
    };
    expect(canTalkTo(indoors, 'pakRt')).toBe(false);
    const far = { ...near, player: { ...near.player, pos: { x: 100, z: 100 } } };
    expect(canTalkTo(far, 'pakRt')).toBe(false);
    expect(talkTo(far, 'pakRt').state).toBe(far);
  });

  it('always starts with introductions, then warms up once a day', () => {
    const near = besides('buEuis');
    const first = talkTo(near, 'buEuis');
    expect(first.events).toEqual([{ type: 'dialogue', npcId: 'buEuis', nodeId: 'buEuis.first' }]);
    const gain = talkGain('buEuis');
    expect(first.state.npcs.buEuis).toMatchObject({
      talks: 1,
      lastTalkDay: 1,
      affinity: NPCS.buEuis.startAffinity + gain,
    });
    const again = talkTo(first.state, 'buEuis');
    expect(again.state.npcs.buEuis.affinity).toBe(first.state.npcs.buEuis.affinity);
    const node = again.events[0];
    expect(node?.type === 'dialogue' && node.nodeId).not.toBe('buEuis.first');
  });

  it('brings up a debt before anything else', () => {
    const met = talkTo(besides('kangAsep'), 'kangAsep').state;
    const owing = { ...met, debts: [debt('kangAsep')] };
    expect(owes(owing, 'kangAsep')).toBe(true);
    expect(talkTo(owing, 'kangAsep').events[0]).toMatchObject({ nodeId: 'kangAsep.owe' });
  });

  it('picks lines that fit the weather, the activity and how close they are', () => {
    const met = talkTo(besides('mangUjang'), 'mangUjang').state;
    const rainy: GameState = {
      ...met,
      world: { ...met.world, weather: { ...met.world.weather, current: 'hujan' } },
    };
    const ids = candidates(rainy, 'mangUjang').map((n) => n.id);
    expect(ids).toContain('mangUjang.rain');
    expect(ids).not.toContain('mangUjang.first');
    expect(candidates(met, 'mangUjang').map((n) => n.id)).not.toContain('mangUjang.rain');
    const close = changeAffinity(met, 'mangUjang', 100);
    expect(candidates(close, 'mangUjang').map((n) => n.id)).toContain('mangUjang.high');
    for (const n of candidates(close, 'mangUjang')) expect(n.priority).toBeLessThan(MUST_SAY);
  });

  it('avoids saying the same thing twice in a row', () => {
    let state = talkTo(besides('bahKarta'), 'bahKarta').state;
    let last = state.npcs.bahKarta.lastNode;
    for (let i = 0; i < 20; i += 1) {
      state = talkTo(state, 'bahKarta').state;
      expect(state.npcs.bahKarta.lastNode).not.toBe(last);
      last = state.npcs.bahKarta.lastNode;
    }
  });

  it('lets Pak Darmo answer a question once', () => {
    const base = changeAffinity(besides('dede'), 'dede', 60);
    let state = { ...base, npcs: { ...base.npcs, dede: { ...base.npcs.dede, talks: 1 } } };
    for (let i = 0; i < 50 && state.npcs.dede.openNode === null; i += 1) {
      state = talkTo(state, 'dede').state;
    }
    const nodeId = state.npcs.dede.openNode;
    expect(nodeId).toBe('dede.ask');
    const choice = dialogueNode('dede.ask')?.choices?.[0];
    const answered = chooseReply(state, 'dede', 0);
    expect(answered.events).toEqual([{ type: 'npc/said', npcId: 'dede', key: choice?.reply }]);
    expect(answered.state.npcs.dede.affinity).toBe(
      Math.min(100, state.npcs.dede.affinity + (choice?.affinity ?? 0)),
    );
    expect(chooseReply(answered.state, 'dede', 0).state).toBe(answered.state);
    expect(chooseReply(state, 'dede', 7).state).toBe(state);
  });
});

describe('gifts', () => {
  const stocked = withStock(bareState(), { kopi_sachet: 3, sabun_mandi: 2 }, 1_500);

  it('please a resident most with a favourite, once a day, at cost price', () => {
    const fav = NPCS.mangUjang.prefs.some((p) => p.itemId === 'kopi_sachet');
    expect(fav).toBe(true);
    const { state, events } = giveGift(stocked, 'mangUjang', 'kopi_sachet');
    expect(state.npcs.mangUjang.affinity).toBe(
      stocked.npcs.mangUjang.affinity + SOCIAL.giftFavourite,
    );
    expect(state.stats.today.ownUse).toBe(1_500);
    expect(events[0]).toMatchObject({ key: 'toast.gift.favourite', vars: { npc: 'mangUjang' } });
    expect(giveGift(state, 'mangUjang', 'kopi_sachet').events[0]).toMatchObject({
      key: 'toast.gift.already',
    });
  });

  it('still count when it is not a favourite, and need stock', () => {
    const { state } = giveGift(stocked, 'mangUjang', 'sabun_mandi');
    expect(state.npcs.mangUjang.affinity).toBe(stocked.npcs.mangUjang.affinity + SOCIAL.giftOther);
    expect(giveGift(stocked, 'dede', 'garam').events[0]).toMatchObject({ key: 'toast.eat.none' });
  });
});
