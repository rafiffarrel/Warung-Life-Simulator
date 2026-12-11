import {
  CALENDAR_EVENT_LIST,
  CALENDAR_EVENTS,
  SEASONS,
  type CalendarEventDef,
  type CalendarEventId,
  type CalendarRule,
  type DateWindow,
  type SeasonId,
} from '../../content/events';
import type { ClockState, DayIndex, GameSec, GameState } from '../state';
import {
  SECONDS_PER_DAY,
  SECONDS_PER_MINUTE,
  calendarOf,
  minuteOfDay,
  type CalendarDate,
} from '../time';

const inWindow = (date: CalendarDate, w: DateWindow): boolean =>
  date.month === w.month && date.dayOfMonth >= w.from && date.dayOfMonth <= w.to;

function ruleMatches(rule: CalendarRule, date: CalendarDate): boolean {
  return rule.kind === 'weekly' ? date.weekday === rule.weekday : inWindow(date, rule);
}

/** Whether a calendar event falls on `day` at all. */
export const fallsOn = (def: CalendarEventDef, day: DayIndex): boolean =>
  ruleMatches(def.rule, calendarOf(day));

/** Calendar events running on `day` at `minute` of the day. */
export function calendarEventsAt(day: DayIndex, minute: number): CalendarEventId[] {
  const date = calendarOf(day);
  return CALENDAR_EVENT_LIST.filter(
    (def) => minute >= def.from && minute < def.to && ruleMatches(def.rule, date),
  ).map((def) => def.id);
}

export const calendarEventsNow = (clock: ClockState): CalendarEventId[] =>
  calendarEventsAt(clock.day, minuteOfDay(clock));

/** Whether seasonal goods of `season` are in season on `day`. */
export function seasonActive(season: SeasonId, day: DayIndex): boolean {
  const date = calendarOf(day);
  return SEASONS[season].some((w) => inWindow(date, w));
}

/** Ramadan: the fasting month (game "Februari", D-07). */
export const isRamadan = (day: DayIndex): boolean => calendarOf(day).month === 'februari';

/** Game time the event ends on `day`. */
export const eventEnd = (id: CalendarEventId, day: DayIndex): GameSec =>
  (day - 1) * SECONDS_PER_DAY + CALENDAR_EVENTS[id].to * SECONDS_PER_MINUTE;

export interface Upcoming {
  readonly id: CalendarEventId;
  readonly day: DayIndex;
}

/** Calendar events from today over the next `days` days, in date order (for the Misi app). */
export function upcomingEvents(state: GameState, days = 7): Upcoming[] {
  const out: Upcoming[] = [];
  for (let day = state.clock.day; day < state.clock.day + days; day += 1) {
    for (const def of CALENDAR_EVENT_LIST) {
      if (fallsOn(def, day)) out.push({ id: def.id, day });
    }
  }
  return out;
}
