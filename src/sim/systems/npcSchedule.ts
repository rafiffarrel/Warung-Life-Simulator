import { SOCIAL } from '../../config/game';
import { CALENDAR_EVENT_LIST } from '../../content/events';
import {
  NPC_IDS,
  NPCS,
  type NpcDef,
  type NpcId,
  type ScheduleEntry,
  type ScheduleSpot,
} from '../../content/npcs';
import { LOCATIONS, buildingById, doorstep } from '../../content/village';
import { NAV_GRID, cellAt, cellCenter, isWalkable, nearestWalkable } from '../spatial/navGrid';
import type { ClockState, DayIndex, GameState, NpcState, Vec2 } from '../state';
import { calendarOf, minuteOfDay, type WeekdayId } from '../time';
import { fallsOn } from './calendar';
import { cachedRoute, walkAlong } from './movement';

// ---------------------------------------------------------------------------
// Spots

const spotCache = new Map<string, Vec2>();

function walkable(p: Vec2): Vec2 {
  const cell = cellAt(NAV_GRID, p);
  if (isWalkable(NAV_GRID, cell)) return p;
  const near = nearestWalkable(NAV_GRID, p);
  return near ? cellCenter(NAV_GRID, near) : p;
}

function baseSpot(def: NpcDef, at: ScheduleSpot): Vec2 {
  if (at !== 'home') return LOCATIONS[at];
  const home = buildingById(def.home);
  return home ? doorstep(home) : LOCATIONS.posRonda;
}

/**
 * Where a resident stands at a schedule spot. Residents sharing a spot spread
 * out on a small ring so they don't stand inside each other.
 */
export function spotOf(npcId: NpcId, at: ScheduleSpot): Vec2 {
  const key = `${npcId}@${at}`;
  const hit = spotCache.get(key);
  if (hit) return hit;
  const base = baseSpot(NPCS[npcId], at);
  const angle = NPC_IDS.indexOf(npcId) * 2.39996;
  const r = SOCIAL.crowdRadius;
  const spot = walkable({ x: base.x + Math.cos(angle) * r, z: base.z + Math.sin(angle) * r });
  spotCache.set(key, spot);
  return spot;
}

/** Walking route between two of a resident's schedule spots. */
export function routeFor(npcId: NpcId, from: ScheduleSpot, to: ScheduleSpot): readonly Vec2[] {
  return cachedRoute(`npc:${npcId}:${from}>${to}`, spotOf(npcId, from), spotOf(npcId, to));
}

// ---------------------------------------------------------------------------
// Schedules

const JUMATAN: ScheduleEntry = {
  from: SOCIAL.jumatan.from,
  at: 'masjid',
  activity: 'jumatan',
  busy: true,
};

/** A village gathering on `day` at `minute` that takes this resident along (pengajian, kerja bakti, 17-an). */
export function gatheringEntry(npcId: NpcId, day: DayIndex, minute: number): ScheduleEntry | null {
  const event = CALENDAR_EVENT_LIST.find(
    (e) =>
      e.join !== null &&
      e.gathers.includes(npcId) &&
      minute >= e.from &&
      minute < e.to &&
      fallsOn(e, day),
  );
  if (!event?.join) return null;
  return { from: event.from, at: event.join.at, activity: event.gatherAs ?? 'ngobrol', busy: true };
}

/**
 * The schedule entry in force at `minute` on `weekday`, with Friday prayers
 * (D-08) and, when the game `day` is given, village gatherings on top.
 */
export function entryAt(
  def: NpcDef,
  weekday: WeekdayId,
  minute: number,
  day?: DayIndex,
): ScheduleEntry {
  if (
    def.attendsJumatan &&
    weekday === 'jumat' &&
    minute >= SOCIAL.jumatan.from &&
    minute < SOCIAL.jumatan.to
  ) {
    return JUMATAN;
  }
  const gathering = day === undefined ? null : gatheringEntry(def.id, day, minute);
  if (gathering) return gathering;
  let current: ScheduleEntry | undefined;
  for (const entry of def.schedule) {
    if (entry.from > minute) break;
    if (!entry.days || entry.days.includes(weekday)) current = entry;
  }
  return current ?? def.schedule[0] ?? JUMATAN;
}

export function entryNow(def: NpcDef, clock: ClockState): ScheduleEntry {
  return entryAt(def, calendarOf(clock.day).weekday, minuteOfDay(clock), clock.day);
}

const settle = (npc: NpcState, entry: ScheduleEntry): NpcState =>
  npc.activity === entry.activity &&
  npc.indoors === (entry.indoors ?? false) &&
  npc.busy === (entry.busy ?? false)
    ? npc
    : {
        ...npc,
        activity: entry.activity,
        indoors: entry.indoors ?? false,
        busy: entry.busy ?? false,
      };

/** A resident standing at the spot their schedule names right now. */
export function placed(def: NpcDef, clock: ClockState, previous?: NpcState): NpcState {
  const entry = entryNow(def, clock);
  const base: NpcState = previous ?? {
    pos: spotOf(def.id, entry.at),
    facing: 0,
    path: [],
    pathIdx: 0,
    at: entry.at,
    activity: entry.activity,
    indoors: false,
    busy: false,
    affinity: def.startAffinity,
    talks: 0,
    lastTalkDay: null,
    lastTalkAt: null,
    lastGiftDay: null,
    lastShopDay: null,
    lastAskDay: null,
    openNode: null,
    lastNode: null,
    shopping: false,
    forgiven: 0,
    loyal: false,
  };
  return settle(
    {
      ...base,
      pos: spotOf(def.id, entry.at),
      facing: 0,
      path: [],
      pathIdx: 0,
      at: entry.at,
      shopping: false,
      openNode: null,
    },
    entry,
  );
}

export function initialNpcs(clock: ClockState): Record<NpcId, NpcState> {
  return Object.fromEntries(NPC_IDS.map((id) => [id, placed(NPCS[id], clock)])) as Record<
    NpcId,
    NpcState
  >;
}

/** Everyone back at their schedule spot, e.g. after Pak Darmo slept through the night. */
export function resetNpcs(state: GameState): GameState {
  const npcs = Object.fromEntries(
    NPC_IDS.map((id) => [id, placed(NPCS[id], state.clock, state.npcs[id])]),
  ) as Record<NpcId, NpcState>;
  return { ...state, npcs };
}

export const isWalking = (npc: NpcState): boolean => npc.pathIdx < npc.path.length;

function stepNpc(def: NpcDef, npc: NpcState, entry: ScheduleEntry, dist: number): NpcState {
  if (npc.shopping) return npc;
  if (isWalking(npc)) {
    const step = walkAlong(npc, dist);
    const moved: NpcState = { ...npc, pos: step.pos, facing: step.facing, pathIdx: step.pathIdx };
    return step.done && entry.at === npc.at ? settle(moved, entry) : moved;
  }
  if (entry.at === npc.at) return settle(npc, entry);
  return {
    ...npc,
    path: routeFor(def.id, npc.at, entry.at),
    pathIdx: 1,
    at: entry.at,
    activity: 'jalan',
    indoors: false,
    busy: true,
  };
}

/** Moves every resident along their day: walking to the next spot, then doing what it says. */
export function updateNpcs(state: GameState, realDt: number): GameState {
  const weekday = calendarOf(state.clock.day).weekday;
  const minute = minuteOfDay(state.clock);
  const dist = SOCIAL.walkSpeed * realDt;
  let changed = false;
  const npcs = { ...state.npcs };
  for (const id of NPC_IDS) {
    const def = NPCS[id];
    const before = state.npcs[id];
    const after = stepNpc(def, before, entryAt(def, weekday, minute, state.clock.day), dist);
    if (after !== before) {
      npcs[id] = after;
      changed = true;
    }
  }
  return changed ? { ...state, npcs } : state;
}
