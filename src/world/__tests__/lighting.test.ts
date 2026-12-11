import { describe, expect, it } from 'vitest';
import { LIGHTING, WEATHER_LOOK } from '../../config/game';
import {
  blendLook,
  lampLevel,
  lightingAt,
  mixColor,
  overcastOf,
  sampleSky,
  smoothstep,
  sunDirection,
} from '../lighting';

describe('colour helpers', () => {
  it('smoothstep clamps and eases', () => {
    expect(smoothstep(0, 10, -5)).toBe(0);
    expect(smoothstep(0, 10, 5)).toBeCloseTo(0.5);
    expect(smoothstep(0, 10, 50)).toBe(1);
  });

  it('mixColor blends per channel', () => {
    expect(mixColor(0x000000, 0xffffff, 0)).toBe(0x000000);
    expect(mixColor(0x000000, 0xffffff, 1)).toBe(0xffffff);
    expect(mixColor(0xff0000, 0x0000ff, 0.5)).toBe(0x800080);
  });

  it('overcastOf keeps the brightness but drains the colour', () => {
    const grey = overcastOf(0x3366cc);
    const r = (grey >> 16) & 0xff;
    const g = (grey >> 8) & 0xff;
    expect(r).toBe(g);
    expect(overcastOf(0x000000)).toBe(0x000000);
  });
});

describe('sky cycle', () => {
  it('keyframes span the whole day in order', () => {
    const minutes = LIGHTING.keyframes.map((k) => k.minute);
    expect(minutes[0]).toBe(0);
    expect(minutes.at(-1)).toBe(1440);
    expect([...minutes].sort((a, b) => a - b)).toEqual(minutes);
  });

  it('hits each keyframe exactly and is brightest around midday', () => {
    for (const frame of LIGHTING.keyframes.slice(0, -1)) {
      expect(sampleSky(frame.minute).sky).toBe(frame.sky);
    }
    expect(sampleSky(720).sunIntensity).toBeGreaterThan(sampleSky(1320).sunIntensity);
    expect(sampleSky(1440 + 720)).toEqual(sampleSky(720));
  });

  it('puts the sun high at noon, low in the east at dawn and the moon up at night', () => {
    const noon = sunDirection(720);
    expect(noon[1]).toBeGreaterThan(0.9);
    const morning = sunDirection(LIGHTING.sunrise + 60);
    expect(morning[0]).toBeGreaterThan(0.5);
    const night = sunDirection(60);
    expect(night[1]).toBeGreaterThan(0.5);
    for (const dir of [noon, morning, night]) expect(Math.hypot(...dir)).toBeCloseTo(1);
  });

  it('switches lamps on at dusk and off after dawn', () => {
    expect(lampLevel(720)).toBe(0);
    expect(lampLevel(LIGHTING.lampsOn + LIGHTING.lampFade)).toBe(1);
    expect(lampLevel(120)).toBe(1);
    expect(lampLevel(LIGHTING.lampsOff)).toBe(0);
    const fading = lampLevel(LIGHTING.lampsOn + LIGHTING.lampFade / 2);
    expect(fading).toBeGreaterThan(0);
    expect(fading).toBeLessThan(1);
  });
});

describe('weather looks', () => {
  it('blend linearly', () => {
    const half = blendLook(WEATHER_LOOK.cerah, WEATHER_LOOK.hujanDeras, 0.5);
    expect(half.light).toBeCloseTo((WEATHER_LOOK.cerah.light + WEATHER_LOOK.hujanDeras.light) / 2);
    expect(blendLook(WEATHER_LOOK.cerah, WEATHER_LOOK.hujan, 1)).toEqual(WEATHER_LOOK.hujan);
  });

  it('make rainy days darker, greyer and foggier', () => {
    const clear = lightingAt(720, WEATHER_LOOK.cerah);
    const storm = lightingAt(720, WEATHER_LOOK.hujanDeras);
    expect(storm.sunIntensity).toBeLessThan(clear.sunIntensity);
    expect(storm.hemiIntensity).toBeLessThan(clear.hemiIntensity);
    expect(storm.fogFar).toBeLessThan(clear.fogFar);
    expect(storm.sky).not.toBe(clear.sky);
    expect(clear.sky).toBe(sampleSky(720).sky);
  });
});
