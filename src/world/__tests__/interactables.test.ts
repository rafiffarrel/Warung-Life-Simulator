import { describe, expect, it } from 'vitest';
import { SOCIAL } from '../../config/game';
import { INTERACTABLES, type InteractableDef } from '../../content/village';
import { id } from '../../i18n/id';
import { t } from '../../i18n';
import { atTime } from '../../sim/__tests__/support/run';
import { createInitialState, type GameState, type Vec2 } from '../../sim/state';
import {
  CAT_FOCUS_ID,
  actionFor,
  canApproach,
  interactableById,
  isAvailable,
  nearestTargetId,
  npcFocusId,
  placeLabel,
  sheetFor,
  targetAction,
  targetAvailable,
  targetById,
  targetLabel,
} from '../interactables';

const a: InteractableDef = { id: 'a', kind: 'bed', pos: { x: 0, z: 0 }, radius: 2 };
const place = (kind: InteractableDef['kind']): InteractableDef => {
  const def = INTERACTABLES.find((i) => i.kind === kind);
  if (!def) throw new Error(`no ${kind}`);
  return def;
};

/** A state with every resident and the cat moved far away, so only places are in reach. */
function quiet(state: GameState): GameState {
  const far: Vec2 = { x: 500, z: 500 };
  const npcs = Object.fromEntries(
    Object.entries(state.npcs).map(([key, npc]) => [key, { ...npc, pos: far }]),
  ) as GameState['npcs'];
  return { ...state, npcs, cat: { ...state.cat, pos: far } };
}

describe('nearestTargetId', () => {
  it('finds nothing out of reach', () => {
    expect(nearestTargetId({ x: 300, z: 300 }, quiet(createInitialState(1)))).toBeNull();
  });

  it('offers the bed when Pak Darmo wakes up', () => {
    const bed = place('bed');
    const state = quiet(createInitialState(1));
    expect(nearestTargetId({ x: bed.pos.x + 0.5, z: bed.pos.z }, state)).toBe(bed.id);
  });

  it('offers a resident or the cat standing close by, whichever is nearer', () => {
    const state = quiet(createInitialState(1));
    const spot: Vec2 = { x: 30, z: 30 };
    const near: GameState = {
      ...state,
      npcs: { ...state.npcs, dede: { ...state.npcs.dede, pos: spot, indoors: false } },
      cat: { ...state.cat, pos: { x: 31, z: 30 } },
    };
    expect(nearestTargetId({ x: 30.2, z: 30 }, near)).toBe(npcFocusId('dede'));
    expect(nearestTargetId({ x: 30.9, z: 30 }, near)).toBe(CAT_FOCUS_ID);
    expect(nearestTargetId({ x: 30 + SOCIAL.talkRadius + 1.2, z: 30 }, near)).toBeNull();
    const busy = { ...near, player: { ...near.player, activity: 'counter' as const } };
    expect(nearestTargetId({ x: 30.2, z: 30 }, busy)).toBeNull();
  });
});

describe('interactions', () => {
  it('turn a bed into a sleep request with a Tidur label', () => {
    expect(actionFor(a)).toEqual({ type: 'player/sleep' });
    expect(t(placeLabel(a))).toBe(id.action.bed);
  });

  it('map every place to its action', () => {
    const byKind = (kind: InteractableDef['kind']): InteractableDef[] =>
      INTERACTABLES.filter((i) => i.kind === kind);
    expect(byKind('counter').map(actionFor)).toEqual([{ type: 'counter/enter' }]);
    expect(byKind('boxes').map(actionFor)).toEqual([{ type: 'stock/unpack' }]);
    expect(byKind('exchange').map(actionFor)).toEqual([
      { type: 'money/exchange', at: 'masjid' },
      { type: 'money/exchange', at: 'tetangga' },
    ]);
    expect(byKind('meal').map(actionFor)).toEqual([{ type: 'player/buyMeal' }]);
    expect(byKind('rest').map(actionFor)).toEqual([
      { type: 'player/rest' },
      { type: 'player/rest' },
    ]);
    expect(byKind('broom').map(actionFor)).toEqual([{ type: 'shop/sweep' }]);
    expect(actionFor(place('jar'))).toBeNull();
    expect(actionFor(place('landlord'))).toBeNull();
    expect(byKind('fishing').map(actionFor)).toEqual([{ type: 'fishing/cast' }]);
    expect(byKind('sellFish').map(actionFor)).toEqual([{ type: 'fishing/sell' }]);
    expect(byKind('gathering').map(actionFor)).toEqual([
      { type: 'event/join', place: 'masjid' },
      { type: 'event/join', place: 'lapangan' },
    ]);
    expect(byKind('sideJob').map(actionFor)).toEqual([null, null, null]);
    for (const def of INTERACTABLES) expect(t(placeLabel(def))).not.toContain('.');
    expect(t(placeLabel(place('gathering')))).toBe(id.events.action.masjid);
    expect(t(placeLabel(place('sideJob')))).toBe(id.jobs.names.sawah);
  });

  it('offer fishing, fish selling, gatherings and side jobs at their times', () => {
    const state = createInitialState(1);
    expect(isAvailable(place('fishing'), atTime(state, 8))).toBe(true);
    expect(isAvailable(place('fishing'), atTime(state, 22))).toBe(false);
    const sell = place('sellFish');
    expect(isAvailable(sell, atTime(state, 12))).toBe(false);
    const carrying = { ...state, player: { ...state.player, pantry: { wader: 1 } } };
    expect(isAvailable(sell, atTime(carrying, 12))).toBe(true);
    expect(isAvailable(sell, atTime(carrying, 22))).toBe(false);
    const masjid = place('gathering');
    const friday = { ...state, clock: { ...state.clock, day: 5 } };
    expect(isAvailable(masjid, atTime(friday, 12))).toBe(true);
    expect(isAvailable(masjid, atTime(friday, 15))).toBe(false);
    const sawah = place('sideJob');
    expect(isAvailable(sawah, atTime(state, 17))).toBe(true);
    expect(isAvailable(sawah, atTime(state, 12))).toBe(false);
    const done = {
      ...atTime(state, 17),
      world: { ...state.world, jobsDone: { day: 1, ids: ['sawah' as const] } },
    };
    expect(isAvailable(sawah, done)).toBe(false);
    const busy = {
      ...atTime(state, 17),
      player: { ...state.player, activity: 'counter' as const },
    };
    expect(isAvailable(sawah, busy)).toBe(false);
    expect(isAvailable(place('fishing'), { ...busy, clock: atTime(state, 8).clock })).toBe(false);
  });

  it('offer each place only when it makes sense', () => {
    const state = createInitialState(1);
    const boxes = place('boxes');
    const counter = place('counter');
    expect(isAvailable(boxes, state)).toBe(false);
    expect(isAvailable(boxes, { ...state, boxes: [{ id: 1, lines: [] }] })).toBe(true);
    expect(isAvailable(counter, state)).toBe(true);
    const serving = { ...state, player: { ...state.player, activity: 'counter' as const } };
    expect(isAvailable(counter, serving)).toBe(false);
    expect(isAvailable(place('rest'), serving)).toBe(false);
    expect(isAvailable(a, serving)).toBe(true);
    expect(isAvailable(place('broom'), state)).toBe(true);
    expect(isAvailable(place('meal'), atTime(state, 5))).toBe(false);
    expect(isAvailable(place('meal'), atTime(state, 12))).toBe(true);
  });

  it('open a sheet for the celengan and Haji Rohman instead of acting at once', () => {
    expect(sheetFor(place('jar'))).toBe('jar');
    expect(sheetFor(place('landlord'))).toBe('landlord');
    expect(sheetFor(place('counter'))).toBeNull();
    const state = createInitialState(1);
    expect(isAvailable(place('jar'), state)).toBe(true);
    expect(isAvailable(place('landlord'), state)).toBe(true);
  });

  it('look places up by id', () => {
    const first = INTERACTABLES[0];
    expect(first && interactableById(first.id)).toBe(first);
    expect(interactableById('nope')).toBeNull();
  });
});

describe('targets', () => {
  it('parse focus ids for places, residents and the cat', () => {
    expect(targetById('darmoBed')).toEqual({ type: 'place', def: place('bed') });
    expect(targetById(npcFocusId('pakRt'))).toEqual({ type: 'npc', npcId: 'pakRt' });
    expect(targetById(CAT_FOCUS_ID)).toEqual({ type: 'cat' });
    expect(targetById('npc:nobody')).toBeNull();
    expect(targetById('nope')).toBeNull();
  });

  it('talk to residents, pet the cat and use places', () => {
    expect(targetAction({ type: 'npc', npcId: 'dede' })).toEqual({
      type: 'npc/talk',
      npcId: 'dede',
    });
    expect(targetAction({ type: 'cat' })).toEqual({ type: 'cat/pet' });
    expect(targetAction({ type: 'place', def: a })).toEqual({ type: 'player/sleep' });
    expect(t(targetLabel({ type: 'npc', npcId: 'dede' }))).toBe(id.action.talk);
    expect(t(targetLabel({ type: 'cat' }))).toBe(id.action.pet);
    expect(t(targetLabel({ type: 'place', def: a }))).toBe(id.action.bed);
  });

  it('skip residents who are indoors or shopping', () => {
    const state = createInitialState(1);
    const out = { ...state.npcs.dede, indoors: false, shopping: false };
    const variant = (patch: Partial<typeof out>): GameState => ({
      ...state,
      npcs: { ...state.npcs, dede: { ...out, ...patch } },
    });
    expect(canApproach(variant({}), 'dede')).toBe(true);
    expect(canApproach(variant({ indoors: true }), 'dede')).toBe(false);
    expect(targetAvailable({ type: 'npc', npcId: 'dede' }, variant({ shopping: true }))).toBe(
      false,
    );
    expect(targetAvailable({ type: 'cat' }, state)).toBe(true);
    expect(targetAvailable({ type: 'place', def: place('boxes') }, state)).toBe(false);
  });
});
