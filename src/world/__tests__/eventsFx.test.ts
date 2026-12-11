import { describe, expect, it } from 'vitest';
import { FLOOD, WEATHER_FX, WEATHER_LOOK } from '../../config/game';
import { SECONDS_PER_MINUTE } from '../../sim/time';
import { festiveSeason } from '../Festive';
import { lightingAt } from '../lighting';
import { buildPakDarmo } from '../props/character';
import { buildFestive, hangPoints, strands } from '../props/festive';
import { fallen, floodLevel, rainCount } from '../weatherFx';

const colorsOf = (geometry: ReturnType<typeof buildPakDarmo>): Set<string> => {
  const attr = geometry.getAttribute('color');
  const out = new Set<string>();
  for (let i = 0; i < attr.count; i += 1) {
    out.add([attr.getX(i), attr.getY(i), attr.getZ(i)].map((c) => c.toFixed(3)).join(','));
  }
  return out;
};

describe('festive decorations', () => {
  it('string bunting across the road and along the awning', () => {
    const list = strands();
    expect(list.length).toBeGreaterThan(5);
    for (const strand of list) {
      const points = hangPoints(strand);
      expect(points.length).toBeGreaterThan(0);
      for (const [, y] of points) {
        expect(y).toBeLessThanOrEqual(strand.height);
        expect(y).toBeGreaterThan(strand.height - 1);
      }
    }
  });

  it('build pennants for Agustusan and ketupat for Lebaran', () => {
    const merah = buildFestive('agustusan');
    const ketupat = buildFestive('lebaran');
    expect(merah.getAttribute('position').count).toBeGreaterThan(0);
    expect(colorsOf(merah)).not.toEqual(colorsOf(ketupat));
    merah.dispose();
    ketupat.dispose();
  });

  it('go up only in season', () => {
    expect(festiveSeason(1)).toBe('agustusan');
    expect(festiveSeason(17)).toBe('agustusan');
    expect(festiveSeason(40)).toBeNull();
    expect(festiveSeason(190)).toBe('lebaran');
  });
});

describe('weather effects', () => {
  it('rain harder in a downpour and not at all when dry', () => {
    expect(rainCount('cerah')).toBe(0);
    expect(rainCount('berawan')).toBe(0);
    expect(rainCount('hujanDeras')).toBeGreaterThan(rainCount('hujan'));
  });

  it('wraps falling streaks back to the top', () => {
    expect(fallen(5, 1)).toBe(4);
    expect(fallen(0.5, 1)).toBeCloseTo(WEATHER_FX.rainTop - 0.5);
  });

  it('raise the flood water toward the floors as the deadline nears', () => {
    const deadline = 10_000;
    const warning = FLOOD.warnMinutes * SECONDS_PER_MINUTE;
    const flood = { deadline, lifted: false };
    expect(floodLevel(null, deadline)).toBe(0);
    expect(floodLevel(flood, deadline - warning)).toBe(0);
    expect(floodLevel(flood, deadline - warning / 2)).toBeCloseTo(WEATHER_FX.floodTop / 2);
    expect(floodLevel(flood, deadline + 50)).toBe(WEATHER_FX.floodTop);
  });

  it('keeps the lamps dark in a power cut', () => {
    const night = 20 * 60;
    expect(lightingAt(night, WEATHER_LOOK.cerah).lamps).toBeGreaterThan(0);
    expect(lightingAt(night, WEATHER_LOOK.cerah, false).lamps).toBe(0);
  });
});

describe('Pak Darmo’s sarung', () => {
  it('changes colour for the sarung kotak', () => {
    const plain = buildPakDarmo();
    const kotak = buildPakDarmo('sarungKotak');
    expect(kotak.getAttribute('position').count).toBe(plain.getAttribute('position').count);
    expect(colorsOf(kotak)).not.toEqual(colorsOf(plain));
    plain.dispose();
    kotak.dispose();
  });
});
