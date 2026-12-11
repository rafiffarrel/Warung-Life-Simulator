import { describe, expect, it } from 'vitest';
import { SOCIAL } from '../../../config/game';
import { NPC_IDS, NPCS, hm } from '../../../content/npcs';
import type { GameState } from '../../state';
import { calendarOf, dayStartTime, type WeekdayId } from '../../time';
import { bareState } from '../../__tests__/support/fixtures';
import { atTime } from '../../__tests__/support/run';
import {
  entryAt,
  gatheringEntry,
  initialNpcs,
  isWalking,
  placed,
  resetNpcs,
  routeFor,
  spotOf,
  updateNpcs,
} from '../npcSchedule';

/** The first day number that falls on `weekday`. */
function firstDay(weekday: WeekdayId): number {
  let day = 1;
  while (calendarOf(day).weekday !== weekday) day += 1;
  return day;
}

function onDay(day: number, hours: number, minutes = 0): GameState {
  const base = bareState();
  return atTime({ ...base, clock: { t: dayStartTime(day), day } }, hours, minutes);
}

describe('schedules', () => {
  it('follow the entries that apply to the weekday', () => {
    const lilis = NPCS.buLilis;
    expect(entryAt(lilis, 'senin', hm('10:00'))).toMatchObject({ at: 'sd', activity: 'mengajar' });
    expect(entryAt(lilis, 'minggu', hm('08:00'))).toMatchObject({ at: 'lapangan' });
    expect(entryAt(lilis, 'minggu', hm('10:00'))).toMatchObject({
      at: 'home',
      activity: 'dirumah',
    });
    expect(entryAt(lilis, 'minggu', hm('06:45'))).toMatchObject({ activity: 'dirumah' });
    expect(entryAt(lilis, 'senin', 0)).toMatchObject({ activity: 'tidur', indoors: true });
  });

  it('send the men to Friday prayers (D-08)', () => {
    const men = NPC_IDS.filter((id) => NPCS[id].attendsJumatan);
    expect(men.length).toBeGreaterThan(0);
    for (const id of men) {
      expect(entryAt(NPCS[id], 'jumat', hm('12:00'))).toMatchObject({
        at: 'masjid',
        activity: 'jumatan',
      });
      expect(entryAt(NPCS[id], 'kamis', hm('12:00')).activity).not.toBe('jumatan');
      expect(entryAt(NPCS[id], 'jumat', SOCIAL.jumatan.to).activity).not.toBe('jumatan');
    }
    expect(entryAt(NPCS.buLilis, 'jumat', hm('12:00')).activity).not.toBe('jumatan');
  });

  it('place everyone where their schedule says on waking', () => {
    const clock = { t: dayStartTime(1), day: 1 };
    const npcs = initialNpcs(clock);
    for (const id of NPC_IDS) {
      const entry = entryAt(NPCS[id], calendarOf(1).weekday, hm('05:00'));
      expect(npcs[id]).toMatchObject({
        at: entry.at,
        activity: entry.activity,
        pos: spotOf(id, entry.at),
        affinity: NPCS[id].startAffinity,
        shopping: false,
      });
    }
  });

  it('spread residents sharing a spot and cache it', () => {
    expect(spotOf('buEuis', 'masjid')).not.toEqual(spotOf('mangUjang', 'masjid'));
    expect(spotOf('buEuis', 'masjid')).toBe(spotOf('buEuis', 'masjid'));
    const route = routeFor('buLilis', 'home', 'sd');
    expect(route[0]).toEqual(spotOf('buLilis', 'home'));
    expect(route[route.length - 1]).toEqual(spotOf('buLilis', 'sd'));
  });
});

describe('walking the day', () => {
  const monday = firstDay('senin');

  it('walks a resident to the next spot and then does what it says there', () => {
    const early = onDay(monday, 6, 0);
    let state: GameState = { ...early, npcs: initialNpcs(early.clock) };
    expect(state.npcs.buLilis.at).toBe('home');
    state = atTime(state, 6, 31);
    state = updateNpcs(state, 0.1);
    expect(state.npcs.buLilis).toMatchObject({ at: 'sd', activity: 'jalan', busy: true });
    expect(isWalking(state.npcs.buLilis)).toBe(true);
    for (let i = 0; i < 5_000 && isWalking(state.npcs.buLilis); i += 1) {
      state = updateNpcs(state, 0.1);
    }
    expect(state.npcs.buLilis).toMatchObject({
      at: 'sd',
      activity: 'mengajar',
      indoors: true,
      pos: spotOf('buLilis', 'sd'),
    });
    expect(updateNpcs(state, 0.1)).toBe(state);
  });

  it('keeps a resident still while they shop at the warung', () => {
    const base = atTime(onDay(monday, 6, 0), 6, 31);
    const shopping: GameState = {
      ...base,
      npcs: { ...base.npcs, buLilis: { ...base.npcs.buLilis, at: 'home', shopping: true } },
    };
    expect(updateNpcs(shopping, 0.1).npcs.buLilis).toBe(shopping.npcs.buLilis);
  });

  it('puts everyone back in place for a new morning, keeping what they feel', () => {
    const base = onDay(monday, 5);
    const busy: GameState = {
      ...base,
      npcs: {
        ...base.npcs,
        dede: { ...base.npcs.dede, affinity: 77, shopping: true, pos: { x: 1, z: 1 } },
      },
    };
    const reset = resetNpcs(busy);
    expect(reset.npcs.dede).toMatchObject({ affinity: 77, shopping: false });
    expect(reset.npcs.dede.pos).toEqual(spotOf('dede', reset.npcs.dede.at));
    expect(placed(NPCS.dede, base.clock).affinity).toBe(NPCS.dede.startAffinity);
  });
});

describe('village gatherings (M6)', () => {
  it('take residents to the lapangan for the 17 Agustus lomba', () => {
    expect(gatheringEntry('dede', 17, hm('09:00'))).toEqual({
      from: hm('07:00'),
      at: 'lapangan',
      activity: 'main',
      busy: true,
    });
    expect(gatheringEntry('dede', 17, hm('12:00'))).toBeNull();
    expect(gatheringEntry('dede', 18, hm('09:00'))).toBeNull();
    expect(gatheringEntry('ustazHilman', 17, hm('09:00'))).toBeNull();
  });

  it('put the pengajian and kerja bakti in the weekly schedule', () => {
    const kamis = firstDay('kamis');
    const minggu = firstDay('minggu');
    expect(entryAt(NPCS.buEuis, 'kamis', hm('20:00'), kamis)).toMatchObject({
      at: 'masjid',
      activity: 'mengaji',
    });
    expect(entryAt(NPCS.buEuis, 'kamis', hm('20:00')).activity).not.toBe('mengaji');
    expect(entryAt(NPCS.pakRt, 'minggu', hm('07:00'), minggu)).toMatchObject({
      at: 'lapangan',
      activity: 'nyapu',
    });
  });

  it('walk a gathered resident over as the clock runs', () => {
    const start = onDay(17, 6, 59);
    const later = updateNpcs(atTime(start, 7, 1), 0.1);
    expect(later.npcs.dede.at).toBe('lapangan');
    expect(later.npcs.dede.busy).toBe(true);
  });
});
