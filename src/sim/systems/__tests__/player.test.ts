import { describe, expect, it } from 'vitest';
import { NEEDS, WORLD } from '../../../config/game';
import { HOME_FACING, HOME_SPAWN } from '../../../content/village';
import { applyAction } from '../../reducer';
import { createInitialState } from '../../state';
import { atTime } from '../../__tests__/support/run';
import { endDay } from '../dayEnd';
import { setPlayerPosition, teleportHome } from '../player';

const fresh = createInitialState(7);

describe('player state', () => {
  it('starts next to the bed', () => {
    expect(fresh.player).toEqual({
      pos: HOME_SPAWN,
      facing: HOME_FACING,
      teleportSeq: 0,
      activity: 'free',
      needs: NEEDS.start,
      restUntil: null,
      away: null,
      fishing: null,
      pantry: {},
      cosmetics: [],
      outfit: null,
    });
  });
});

describe('setPlayerPosition', () => {
  it('records the reported position and facing', () => {
    const { state, events } = setPlayerPosition(fresh, { x: 3, z: -4 }, 1.2);
    expect(state.player).toEqual({
      pos: { x: 3, z: -4 },
      facing: 1.2,
      teleportSeq: 0,
      activity: 'free',
      needs: NEEDS.start,
      restUntil: null,
      away: null,
      fishing: null,
      pantry: {},
      cosmetics: [],
      outfit: null,
    });
    expect(events).toEqual([]);
  });

  it('clamps positions to the walkable map', () => {
    const { state } = setPlayerPosition(fresh, { x: 500, z: -500 }, 0);
    expect(state.player.pos).toEqual({ x: WORLD.walkLimit, z: -WORLD.walkLimit });
  });

  it('ignores non-finite reports', () => {
    expect(setPlayerPosition(fresh, { x: Number.NaN, z: 0 }, 0).state).toBe(fresh);
    expect(setPlayerPosition(fresh, { x: 0, z: Infinity }, 0).state).toBe(fresh);
    expect(setPlayerPosition(fresh, { x: 0, z: 0 }, Number.NaN).state).toBe(fresh);
  });

  it('keeps Pak Darmo still while he serves or rests', () => {
    const serving = { ...fresh, player: { ...fresh.player, activity: 'counter' as const } };
    expect(setPlayerPosition(serving, { x: 1, z: 1 }, 0).state).toBe(serving);
    const resting = { ...fresh, player: { ...fresh.player, activity: 'resting' as const } };
    expect(setPlayerPosition(resting, { x: 1, z: 1 }, 0).state).toBe(resting);
  });

  it('is reachable through the reducer', () => {
    const { state } = applyAction(fresh, {
      type: 'player/setPosition',
      pos: { x: 1, z: 2 },
      facing: 0.5,
    });
    expect(state.player.pos).toEqual({ x: 1, z: 2 });
  });
});

describe('teleportHome', () => {
  it('puts Pak Darmo by his bed and bumps the teleport counter', () => {
    const moved = setPlayerPosition(fresh, { x: 20, z: 20 }, 2).state;
    const home = teleportHome(moved);
    expect(home.player).toEqual({
      pos: HOME_SPAWN,
      facing: HOME_FACING,
      teleportSeq: 1,
      activity: 'free',
      needs: NEEDS.start,
      restUntil: null,
      away: null,
      fishing: null,
      pantry: {},
      cosmetics: [],
      outfit: null,
    });
  });

  it('happens whenever a day ends', () => {
    const out = setPlayerPosition(atTime(fresh, 21), { x: 10, z: 0 }, 0).state;
    const { state } = endDay(out, 'dozeOff');
    expect(state.player.pos).toEqual(HOME_SPAWN);
    expect(state.player.teleportSeq).toBe(out.player.teleportSeq + 1);
  });
});
