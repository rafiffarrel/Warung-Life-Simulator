import { CAT, NEEDS, SOCIAL } from '../../config/game';
import { CAT_NAP, CAT_SPOTS } from '../../content/village';
import { refuse, toast, type SimResult } from '../events';
import { withRng } from '../rng';
import type { CatState, GameState, Vec2 } from '../state';
import { secondsIntoDay, SECONDS_PER_HOUR } from '../time';
import { cachedRoute, walkAlong } from './movement';
import { restore } from './needs';

const spotAt = (i: number): Vec2 => CAT_SPOTS[i] ?? CAT_NAP;

export function initialCat(): CatState {
  return {
    pos: spotAt(1),
    facing: 0,
    mode: 'idle',
    path: [],
    pathIdx: 0,
    spot: 1,
    idle: CAT.idleMin,
    pettedDay: null,
  };
}

/** Belang naps on the counter in the hours CAT.naps lists. */
export function napTime(state: GameState): boolean {
  const hour = (secondsIntoDay(state.clock) / SECONDS_PER_HOUR) % 24;
  return CAT.naps.some(([from, to]) => hour >= from && hour < to);
}

function walkTo(cat: CatState, spot: number): CatState {
  const from = cat.mode === 'nap' ? spotAt(0) : cat.pos;
  return {
    ...cat,
    pos: from,
    mode: 'walking',
    path: cachedRoute(`cat:${cat.spot}>${spot}`, spotAt(cat.spot), spotAt(spot)),
    pathIdx: 1,
    spot,
  };
}

/** Wanders, idles and naps; the only randomness is where to go next and how long to sit. */
export function updateCat(state: GameState, realDt: number): GameState {
  const cat = state.cat;
  const napping = napTime(state);
  switch (cat.mode) {
    case 'nap':
      return napping ? state : { ...state, cat: { ...cat, pos: spotAt(0), mode: 'idle', idle: 0 } };
    case 'walking': {
      const step = walkAlong(cat, CAT.walkSpeed * realDt);
      if (!step.done) {
        return {
          ...state,
          cat: { ...cat, pos: step.pos, facing: step.facing, pathIdx: step.pathIdx },
        };
      }
      const arrived: CatState = {
        ...cat,
        pos: step.pos,
        facing: step.facing,
        pathIdx: step.pathIdx,
      };
      if (napping && cat.spot === 0) {
        return { ...state, cat: { ...arrived, mode: 'nap', pos: CAT_NAP, facing: Math.PI / 2 } };
      }
      const { value: idle, rng } = withRng(
        state.rng,
        (r) => CAT.idleMin + r.next() * (CAT.idleMax - CAT.idleMin),
      );
      return { ...state, rng, cat: { ...arrived, mode: 'idle', idle } };
    }
    case 'idle': {
      if (napping) {
        if (cat.spot === 0)
          return { ...state, cat: { ...cat, mode: 'nap', pos: CAT_NAP, facing: Math.PI / 2 } };
        return { ...state, cat: walkTo(cat, 0) };
      }
      if (cat.idle > realDt) return { ...state, cat: { ...cat, idle: cat.idle - realDt } };
      const { value: next, rng } = withRng(state.rng, (r) => {
        const pick = 1 + Math.floor(r.next() * (CAT_SPOTS.length - 1));
        return pick === cat.spot ? 0 : pick;
      });
      return { ...state, rng, cat: walkTo(cat, next) };
    }
  }
}

/** A scratch behind the ears: a little Energi, once a day (brief §7.4). */
export function petCat(state: GameState): SimResult {
  const { pos } = state.player;
  if (Math.hypot(pos.x - state.cat.pos.x, pos.z - state.cat.pos.z) > SOCIAL.talkRadius + 0.6) {
    return { state, events: [] };
  }
  if (state.cat.pettedDay === state.clock.day) return refuse(state, 'toast.cat.again');
  const petted: GameState = {
    ...restore(state, { energi: NEEDS.petEnergi }),
    cat: { ...state.cat, pettedDay: state.clock.day },
  };
  return { state: petted, events: [toast('toast.cat.pet', 'good')] };
}
