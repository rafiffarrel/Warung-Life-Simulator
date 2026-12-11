import { describe, expect, it } from 'vitest';
import { formatClock, interpolate, t } from '..';
import { MONTHS, WEEKDAYS } from '../../sim/time';
import { WEATHERS } from '../../sim/state';
import { id } from '../id';

describe('t', () => {
  it('resolves a dotted key to its Indonesian text', () => {
    expect(t('weather.hujanDeras')).toBe('Hujan deras');
  });

  it('fills placeholders', () => {
    expect(t('hud.day', { day: 12 })).toBe('Hari ke-12');
  });

  it('has a name for every weekday, month and weather the sim can produce', () => {
    for (const weekday of WEEKDAYS) expect(id.calendar.weekday[weekday]).toBeTruthy();
    for (const month of MONTHS) expect(id.calendar.month[month]).toBeTruthy();
    for (const weather of WEATHERS) expect(id.weather[weather]).toBeTruthy();
  });
});

describe('interpolate', () => {
  it('fills named placeholders with strings and numbers', () => {
    expect(interpolate('Punten, {name}! Ada {count} pesanan.', { name: 'Bu Euis', count: 3 })).toBe(
      'Punten, Bu Euis! Ada 3 pesanan.',
    );
  });

  it('leaves unknown placeholders untouched', () => {
    expect(interpolate('Hatur nuhun, {name}.', {})).toBe('Hatur nuhun, {name}.');
  });
});

describe('formatClock', () => {
  it('pads hours and minutes', () => {
    expect(formatClock(5 * 60 + 7)).toBe('05:07');
    expect(formatClock(23 * 60 + 59)).toBe('23:59');
    expect(formatClock(0)).toBe('00:00');
  });
});
