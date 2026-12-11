import { describe, expect, it } from 'vitest';
import { PLAYER } from '../../config/game';
import { rect } from '../../content/village';
import { stepPlayer } from '../playerController';

const none = [] as const;

describe('stepPlayer', () => {
  it('stands still without input or time', () => {
    const start = { x: 1, z: 2 };
    expect(stepPlayer(start, 0.5, { x: 0, z: 0 }, 0.1, 4, none)).toEqual({
      pos: start,
      facing: 0.5,
      moving: false,
      travelled: 0,
    });
    expect(stepPlayer(start, 0.5, { x: 1, z: 0 }, 0, 4, none).moving).toBe(false);
  });

  it('walks at full speed and faces the direction of travel', () => {
    const step = stepPlayer({ x: 0, z: 0 }, 0, { x: 1, z: 0 }, 0.5, 4, none);
    expect(step.pos.x).toBeCloseTo(2);
    expect(step.facing).toBeCloseTo(Math.PI / 2);
    expect(step.travelled).toBeCloseTo(2);
    expect(stepPlayer({ x: 0, z: 0 }, 0, { x: 0, z: 1 }, 0.5, 4, none).facing).toBeCloseTo(0);
  });

  it('is no faster on diagonals', () => {
    const step = stepPlayer({ x: 0, z: 0 }, 0, { x: 1, z: -1 }, 1, 4, none);
    expect(step.travelled).toBeCloseTo(4);
  });

  it('walks slower with a half-tilted joystick', () => {
    expect(stepPlayer({ x: 0, z: 0 }, 0, { x: 0.5, z: 0 }, 1, 4, none).travelled).toBeCloseTo(2);
  });

  it('stops at a wall instead of tunnelling through it on a slow frame', () => {
    const wall = [rect(1, -5, 1.25, 5)];
    const step = stepPlayer({ x: 0, z: 0 }, 0, { x: 1, z: 0 }, 1, 10, wall);
    expect(step.pos.x).toBeCloseTo(1 - PLAYER.radius);
  });

  it('slides along a wall when walking into it at an angle', () => {
    const wall = [rect(1, -5, 1.25, 5)];
    const step = stepPlayer({ x: 0.6, z: 0 }, 0, { x: 1, z: 1 }, 0.5, 4, wall);
    expect(step.pos.x).toBeCloseTo(1 - PLAYER.radius);
    expect(step.pos.z).toBeGreaterThan(1);
  });
});
