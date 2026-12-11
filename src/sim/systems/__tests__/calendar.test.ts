import { describe, expect, it } from 'vitest';
import { CALENDAR_EVENTS } from '../../../content/events';
import { hm } from '../../../content/npcs';
import { bareState } from '../../__tests__/support/fixtures';
import { atTime } from '../../__tests__/support/run';
import type { GameState } from '../../state';
import { calendarOf, SECONDS_PER_DAY } from '../../time';
import {
  calendarEventsAt,
  eventEnd,
  fallsOn,
  isRamadan,
  seasonActive,
  upcomingEvents,
} from '../calendar';
import { activeEventIds, computeModifiers, eventRunning, hasFeature } from '../modifiers';

/** Day 1 is Senin 1 Agustus (D-07). */
const JUMAT = 5;
const KAMIS = 4;
const MINGGU = 7;
const RAMADAN_DAY = 170;
const LEBARAN_DAY = 197;

const onDay = (day: number, hours: number, minutes = 0): GameState => {
  const state = bareState();
  return atTime({ ...state, clock: { ...state.clock, day } }, hours, minutes);
};

describe('the calendar (D-07)', () => {
  it('puts the weekly gatherings on their weekdays and hours', () => {
    expect(calendarOf(JUMAT).weekday).toBe('jumat');
    expect(calendarEventsAt(JUMAT, hm('12:00'))).toEqual(['jumatan']);
    expect(calendarEventsAt(JUMAT, hm('13:00'))).toEqual([]);
    expect(calendarEventsAt(JUMAT + 1, hm('12:00'))).toEqual([]);
    expect(calendarEventsAt(KAMIS, hm('20:00'))).toEqual(['pengajian']);
    expect(calendarEventsAt(MINGGU, hm('06:00'))).toEqual(['kerjaBakti']);
    expect(calendarEventsAt(MINGGU, hm('09:00'))).toEqual([]);
  });

  it('holds the 17 Agustus lomba on day 17', () => {
    expect(calendarOf(17)).toMatchObject({ month: 'agustus', dayOfMonth: 17 });
    expect(calendarEventsAt(17, hm('08:00'))).toEqual(['tujuhbelasan']);
    expect(calendarEventsAt(17 + 336, hm('08:00'))).toEqual(['tujuhbelasan']);
    expect(calendarEventsAt(18, hm('08:00'))).toEqual([]);
  });

  it('runs Ramadan in game Februari and Lebaran on its first two days after', () => {
    expect(isRamadan(169)).toBe(true);
    expect(isRamadan(196)).toBe(true);
    expect(isRamadan(LEBARAN_DAY)).toBe(false);
    expect(calendarEventsAt(RAMADAN_DAY, hm('03:30'))).toEqual(['sahur']);
    expect(calendarEventsAt(RAMADAN_DAY, hm('10:00'))).toEqual(['puasa']);
    expect(calendarEventsAt(RAMADAN_DAY, hm('17:00'))).toEqual(['ngabuburit']);
    expect(calendarEventsAt(LEBARAN_DAY, hm('10:00'))).toEqual(['lebaran']);
    expect(calendarEventsAt(LEBARAN_DAY + 1, hm('10:00'))).toEqual(['lebaran']);
    expect(calendarEventsAt(LEBARAN_DAY + 2, hm('10:00'))).toEqual([]);
  });

  it('opens the seasons for seasonal goods', () => {
    expect(seasonActive('agustusan', 1)).toBe(true);
    expect(seasonActive('agustusan', 29)).toBe(false);
    expect(seasonActive('lebaran', 180)).toBe(false);
    expect(seasonActive('lebaran', 183)).toBe(true);
    expect(seasonActive('lebaran', LEBARAN_DAY + 1)).toBe(true);
    expect(seasonActive('lebaran', LEBARAN_DAY + 2)).toBe(false);
  });

  it('knows when an event ends and which days it falls on', () => {
    expect(eventEnd('jumatan', JUMAT)).toBe((JUMAT - 1) * SECONDS_PER_DAY + hm('13:00') * 60);
    expect(fallsOn(CALENDAR_EVENTS.kerjaBakti, MINGGU)).toBe(true);
    expect(fallsOn(CALENDAR_EVENTS.kerjaBakti, JUMAT)).toBe(false);
  });

  it('lists the coming week in date order', () => {
    const list = upcomingEvents(onDay(1, 6));
    expect(list).toEqual([
      { id: 'pengajian', day: KAMIS },
      { id: 'jumatan', day: JUMAT },
      { id: 'kerjaBakti', day: MINGGU },
    ]);
    expect(upcomingEvents(onDay(15, 6))).toContainEqual({ id: 'tujuhbelasan', day: 17 });
  });
});

describe('event modifiers', () => {
  it('adds calendar effects on top of the upgrades', () => {
    const atPrayers = onDay(JUMAT, 12);
    const quiet = computeModifiers(onDay(JUMAT, 10));
    const prayers = computeModifiers(atPrayers);
    expect(quiet.arrivalMult).toBe(1);
    expect(prayers.arrivalMult).toBeCloseTo(0.6);
    expect(computeModifiers(atPrayers)).toBe(prayers);
    expect(activeEventIds(onDay(JUMAT, 12))).toEqual(['jumatan']);
    expect(eventRunning(onDay(JUMAT, 12), 'jumatan')).toBe(true);
  });

  it('boosts single goods and extra lines', () => {
    const lomba = computeModifiers(onDay(17, 9));
    expect(lomba.itemDemand.kerupuk).toBe(3);
    expect(computeModifiers(onDay(LEBARAN_DAY, 10)).extraLine).toBeCloseTo(0.5);
    expect(computeModifiers(onDay(RAMADAN_DAY, 10)).categoryDemand.minuman).toBeCloseTo(0.4);
  });

  it('switches features off during a power cut, but only while it lasts', () => {
    const base = onDay(10, 10);
    const equipped: GameState = {
      ...base,
      progression: { ...base.progression, upgrades: ['qris', 'kulkas'] },
    };
    const cut: GameState = {
      ...equipped,
      world: { ...equipped.world, events: [{ id: 'matiListrik', until: equipped.clock.t + 600 }] },
    };
    expect(hasFeature(equipped, 'qris')).toBe(true);
    expect(hasFeature(cut, 'qris')).toBe(false);
    expect(hasFeature(cut, 'cold')).toBe(false);
    expect(computeModifiers(cut).itemDemand.lilin).toBe(8);
    const over = { ...cut, clock: { ...cut.clock, t: cut.clock.t + 600 } };
    expect(hasFeature(over, 'qris')).toBe(true);
  });
});
