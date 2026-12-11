import { describe, expect, it } from 'vitest';
import { interpolate, t } from '..';
import { id } from '../id';

describe('t', () => {
  it('resolves a dotted key to its Indonesian text', () => {
    expect(t('ui.tagline')).toBe(id.ui.tagline);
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
