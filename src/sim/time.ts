import { CALENDAR, TIME } from '../config/game';
import type { ClockState, DayIndex, GameSec } from './state';

export const SECONDS_PER_MINUTE = 60;
export const SECONDS_PER_HOUR = 3600;
export const SECONDS_PER_DAY = 86_400;

export const WEEKDAYS = ['senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu', 'minggu'] as const;
export type WeekdayId = (typeof WEEKDAYS)[number];

export const MONTHS = [
  'januari',
  'februari',
  'maret',
  'april',
  'mei',
  'juni',
  'juli',
  'agustus',
  'september',
  'oktober',
  'november',
  'desember',
] as const;
export type MonthId = (typeof MONTHS)[number];

/** Game-seconds that pass per sim tick (real tick length × time scale). */
export const GAME_SEC_PER_TICK: number = (TIME.simDt * SECONDS_PER_MINUTE) / TIME.realSecPerGameMin;

/** The moment Pak Darmo wakes up on `day`. */
export function dayStartTime(day: DayIndex): GameSec {
  return (day - 1) * SECONDS_PER_DAY + TIME.dayStartHour * SECONDS_PER_HOUR;
}

/** Seconds since the midnight that opened the current gameplay day (may exceed 24 h after midnight). */
export function secondsIntoDay(clock: ClockState): number {
  return clock.t - (clock.day - 1) * SECONDS_PER_DAY;
}

/** Wall-clock minute 0..1439 for display; 00:30 after midnight shows as 30. */
export function minuteOfDay(clock: ClockState): number {
  return Math.floor(secondsIntoDay(clock) / SECONDS_PER_MINUTE) % (24 * 60);
}

export interface CalendarDate {
  readonly weekday: WeekdayId;
  readonly dayOfMonth: number;
  readonly month: MonthId;
  /** 0 = Januari. */
  readonly monthIndex: number;
  /** 1-based game year. */
  readonly year: number;
  /** 1-based tuition semester the day belongs to. */
  readonly semester: number;
}

function cyclic<T>(items: readonly [T, ...T[]], index: number): T {
  const length = items.length;
  return items[((index % length) + length) % length] ?? items[0];
}

export function calendarOf(day: DayIndex): CalendarDate {
  const offset = day - 1;
  const monthsElapsed = CALENDAR.startMonth + Math.floor(offset / CALENDAR.daysPerMonth);
  const monthIndex = monthsElapsed % CALENDAR.monthsPerYear;
  return {
    weekday: cyclic(WEEKDAYS, CALENDAR.startWeekday + (offset % CALENDAR.daysPerWeek)),
    dayOfMonth: (offset % CALENDAR.daysPerMonth) + 1,
    month: cyclic(MONTHS, monthIndex),
    monthIndex,
    year: Math.floor(monthsElapsed / CALENDAR.monthsPerYear) + 1,
    semester: Math.ceil(day / CALENDAR.daysPerSemester),
  };
}
