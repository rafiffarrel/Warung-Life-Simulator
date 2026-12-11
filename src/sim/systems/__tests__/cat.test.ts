import { describe, expect, it } from 'vitest';
import { CAT, NEEDS, SOCIAL } from '../../../config/game';
import { CAT_NAP, CAT_SPOTS } from '../../../content/village';
import type { GameState } from '../../state';
import { bareState } from '../../__tests__/support/fixtures';
import { atTime } from '../../__tests__/support/run';
import { initialCat, napTime, petCat, updateCat } from '../cat';

function run(state: GameState, seconds: number): GameState {
  let s = state;
  for (let i = 0; i < seconds * 10; i += 1) s = updateCat(s, 0.1);
  return s;
}

describe('Belang', () => {
  it('starts idle beside the warung', () => {
    expect(initialCat()).toMatchObject({
      mode: 'idle',
      spot: 1,
      pos: CAT_SPOTS[1],
      pettedDay: null,
    });
  });

  it('idles, then wanders off to another spot and settles there', () => {
    const morning = atTime(bareState(3), 8);
    const idle = updateCat(morning, 0.1);
    expect(idle.cat.idle).toBeCloseTo(CAT.idleMin - 0.1);
    const walking = run(morning, CAT.idleMin + 0.2);
    expect(walking.cat.mode).toBe('walking');
    expect(walking.cat.spot).not.toBe(1);
    let state = walking;
    for (let i = 0; i < 20_000 && state.cat.mode === 'walking'; i += 1)
      state = updateCat(state, 0.1);
    expect(state.cat.mode).toBe('idle');
    expect(state.cat.pos).toEqual(CAT_SPOTS[state.cat.spot]);
    expect(state.cat.idle).toBeGreaterThanOrEqual(CAT.idleMin);
    expect(state.cat.idle).toBeLessThanOrEqual(CAT.idleMax);
  });

  it('naps on the warung counter at nap time and wakes up after', () => {
    const noon = atTime(bareState(3), 12, 30);
    expect(napTime(noon)).toBe(true);
    expect(napTime(atTime(noon, 9))).toBe(false);
    let state = noon;
    for (let i = 0; i < 20_000 && state.cat.mode !== 'nap'; i += 1) state = updateCat(state, 0.1);
    expect(state.cat).toMatchObject({ mode: 'nap', pos: CAT_NAP, spot: 0 });
    expect(updateCat(state, 0.1)).toBe(state);
    const woken = updateCat(atTime(state, 16), 0.1);
    expect(woken.cat).toMatchObject({ mode: 'idle', pos: CAT_SPOTS[0] });
  });

  it('goes straight to sleep when nap time finds her beside the counter', () => {
    const base = atTime(bareState(3), 20, 30);
    const there: GameState = {
      ...base,
      cat: { ...base.cat, spot: 0, pos: CAT_SPOTS[0] ?? CAT_NAP },
    };
    expect(updateCat(there, 0.1).cat.mode).toBe('nap');
  });

  it('can be petted once a day when Pak Darmo is close', () => {
    const base = bareState();
    const near: GameState = {
      ...base,
      player: { ...base.player, pos: base.cat.pos, needs: { ...base.player.needs, energi: 50 } },
    };
    const petted = petCat(near);
    expect(petted.state.player.needs.energi).toBe(50 + NEEDS.petEnergi);
    expect(petted.events).toEqual([{ type: 'toast', key: 'toast.cat.pet', tone: 'good' }]);
    expect(petCat(petted.state).events[0]).toMatchObject({ key: 'toast.cat.again' });
    const far = {
      ...near,
      player: {
        ...near.player,
        pos: { x: base.cat.pos.x + SOCIAL.talkRadius + 1, z: base.cat.pos.z },
      },
    };
    expect(petCat(far).state).toBe(far);
  });
});
