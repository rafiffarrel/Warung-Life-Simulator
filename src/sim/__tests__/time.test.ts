import { describe, expect, it } from 'vitest';
import { CALENDAR, TIME, WEATHER } from '../../config/game';
import {
  GAME_SEC_PER_TICK,
  MONTHS,
  WEEKDAYS,
  calendarOf,
  dayStartTime,
  minuteOfDay,
  secondsIntoDay,
} from '../time';

describe('time config', () => {
  it('advances a whole number of game-seconds per tick', () => {
    expect(GAME_SEC_PER_TICK).toBe(12);
    expect(Number.isInteger(GAME_SEC_PER_TICK)).toBe(true);
  });

  it('has calendars that match the configured lengths', () => {
    expect(WEEKDAYS).toHaveLength(CALENDAR.daysPerWeek);
    expect(MONTHS).toHaveLength(CALENDAR.monthsPerYear);
  });

  it('starts the first weather segment when the player wakes up', () => {
    expect(WEATHER.segmentStartHours[0]).toBe(TIME.dayStartHour);
  });
});

describe('clock helpers', () => {
  it('wakes the player at 05:00', () => {
    expect(dayStartTime(1)).toBe(5 * 3600);
    expect(dayStartTime(3)).toBe(2 * 86_400 + 5 * 3600);
  });

  it('keeps counting past midnight within the same gameplay day', () => {
    const clock = { day: 2, t: 86_400 + 25 * 3600 + 30 * 60 };
    expect(secondsIntoDay(clock)).toBe(25.5 * 3600);
    expect(minuteOfDay(clock)).toBe(90);
  });
});

describe('calendarOf', () => {
  it('starts on Senin, 1 Agustus, semester 1', () => {
    expect(calendarOf(1)).toEqual({
      weekday: 'senin',
      dayOfMonth: 1,
      month: 'agustus',
      monthIndex: 7,
      year: 1,
      semester: 1,
    });
  });

  it('puts 17 Agustus on day 17, a Rabu', () => {
    expect(calendarOf(17)).toMatchObject({ dayOfMonth: 17, month: 'agustus', weekday: 'rabu' });
  });

  it('uses 28-day months and semesters', () => {
    expect(calendarOf(28)).toMatchObject({ dayOfMonth: 28, month: 'agustus', semester: 1 });
    expect(calendarOf(29)).toMatchObject({ dayOfMonth: 1, month: 'september', semester: 2 });
  });

  it('reaches Februari (Ramadan) on day 169 and Maret (Lebaran) on day 197', () => {
    expect(calendarOf(169)).toMatchObject({ dayOfMonth: 1, month: 'februari', semester: 7 });
    expect(calendarOf(197)).toMatchObject({ dayOfMonth: 1, month: 'maret', semester: 8 });
  });

  it('rolls over into the next year after Juli', () => {
    expect(calendarOf(337)).toMatchObject({ month: 'agustus', year: 2, monthIndex: 7 });
    expect(calendarOf(141)).toMatchObject({ month: 'januari', year: 2 });
  });

  it('cycles weekdays every 7 days', () => {
    expect(calendarOf(7).weekday).toBe('minggu');
    expect(calendarOf(8).weekday).toBe('senin');
  });
});
