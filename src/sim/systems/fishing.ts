import { FISHING } from '../../config/game';
import { FISH, FISH_IDS, FISH_LIST, type FishId } from '../../content/fish';
import { FISHING_SPOT, FISH_BUYER_SPOT } from '../../content/village';
import { refuse, toast, type SimResult } from '../events';
import { withRng } from '../rng';
import type { GameState, Vec2 } from '../state';
import { SECONDS_PER_HOUR, SECONDS_PER_MINUTE, secondsIntoDay } from '../time';
import { canEatHere, mealOpen, restore } from './needs';
import { addToday } from './stats';

/** Metres from the end of the dock (or Teh Imas's door) that still count as there. */
export const SPOT_RADIUS = 2;

const near = (a: Vec2, b: Vec2): boolean => Math.hypot(a.x - b.x, a.z - b.z) <= SPOT_RADIUS;
const hourNow = (state: GameState): number => (secondsIntoDay(state.clock) / SECONDS_PER_HOUR) % 24;

export const pondOpen = (state: GameState): boolean => {
  const hour = hourNow(state);
  return hour >= FISHING.hours[0] && hour < FISHING.hours[1];
};

/** Lele and belut bite more in the evening and in the rain. */
function biteWeight(state: GameState, id: FishId): number {
  const def = FISH[id];
  const dusk = hourNow(state) >= 17 || state.world.weather.current !== 'cerah';
  return def.weight * (def.night && dusk ? 3 : 1);
}

/** Casts a line from the dock: the fish that will bite is chosen now, the wait runs on the clock. */
export function castLine(state: GameState): SimResult {
  const { activity, needs, pos } = state.player;
  if (activity !== 'free') return { state, events: [] };
  if (!near(pos, FISHING_SPOT)) return refuse(state, 'toast.fishing.far');
  if (!pondOpen(state)) return refuse(state, 'toast.fishing.dark');
  if (needs.energi < FISHING.minEnergi) return refuse(state, 'toast.fishing.tired');
  const { value, rng } = withRng(state.rng, (r) => ({
    fish: r.weighted(FISH_LIST.map((f) => [f.id, biteWeight(state, f.id)] as const)),
    wait: FISHING.biteMin + r.next() * (FISHING.biteMax - FISHING.biteMin),
  }));
  return {
    state: {
      ...state,
      rng,
      player: {
        ...state.player,
        activity: 'fishing',
        needs: { ...needs, energi: needs.energi - FISHING.castEnergi },
        fishing: {
          fish: value.fish,
          biteAt: state.clock.t + Math.round(value.wait * SECONDS_PER_MINUTE),
          bitten: false,
        },
      },
    },
    events: [],
  };
}

/** A fish takes the bait once its time comes; the reel mini-game starts. */
export function updateFishing(state: GameState): SimResult {
  const { fishing } = state.player;
  if (!fishing || fishing.bitten || state.clock.t < fishing.biteAt) return { state, events: [] };
  return {
    state: { ...state, player: { ...state.player, fishing: { ...fishing, bitten: true } } },
    events: [{ type: 'fishing/bite', fish: fishing.fish }],
  };
}

const stopped = (state: GameState): GameState => ({
  ...state,
  player: { ...state.player, activity: 'free', fishing: null },
});

/** The reel mini-game's result (the sim only accepts it while a fish is on the hook). */
export function resolveCatch(state: GameState, success: boolean): SimResult {
  const { fishing } = state.player;
  if (!fishing?.bitten) return { state, events: [] };
  if (!success) {
    return {
      state: stopped(state),
      events: [toast('toast.fishing.lost', 'info', { fishId: fishing.fish })],
    };
  }
  const { pantry } = state.player;
  const caught = stopped({
    ...state,
    player: {
      ...state.player,
      pantry: { ...pantry, [fishing.fish]: (pantry[fishing.fish] ?? 0) + 1 },
    },
  });
  return {
    state: addToday(caught, { fish: 1 }),
    events: [toast('toast.fishing.caught', 'good', { fishId: fishing.fish })],
  };
}

/** Reels in and goes home before anything bites. */
export function stopFishing(state: GameState): SimResult {
  if (state.player.activity !== 'fishing') return { state, events: [] };
  return { state: stopped(state), events: [] };
}

/** Grills one of his fish at home or at the warung. */
export function eatFish(state: GameState, fishId: FishId): SimResult {
  const have = state.player.pantry[fishId] ?? 0;
  if (have <= 0) return refuse(state, 'toast.fishing.none');
  if (!canEatHere(state)) return refuse(state, 'toast.eat.notHere');
  const fed = restore(
    {
      ...state,
      player: { ...state.player, pantry: { ...state.player.pantry, [fishId]: have - 1 } },
    },
    { lapar: FISH[fishId].lapar },
  );
  return { state: fed, events: [toast('toast.fishing.ate', 'good', { fishId })] };
}

/** Value of every fish he is carrying, at Teh Imas's prices. */
export const pantryValue = (state: GameState): number =>
  FISH_IDS.reduce((sum, id) => sum + (state.player.pantry[id] ?? 0) * FISH[id].sellPrice, 0);

/** Sells all his fish to the warung nasi while it is open (side income, into savings). */
export function sellFish(state: GameState): SimResult {
  const amount = pantryValue(state);
  if (amount === 0) return refuse(state, 'toast.fishing.none');
  if (!near(state.player.pos, FISH_BUYER_SPOT)) return refuse(state, 'toast.fishing.sellFar');
  if (!mealOpen(state)) return refuse(state, 'toast.meal.closed');
  const sold: GameState = {
    ...state,
    player: { ...state.player, pantry: {} },
    wallet: { ...state.wallet, savings: state.wallet.savings + amount },
  };
  return {
    state: addToday(sold, { sideIncome: amount }),
    events: [toast('toast.fishing.sold', 'good', { amount })],
  };
}
