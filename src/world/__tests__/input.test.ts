import { afterEach, describe, expect, it } from 'vitest';
import { clampLength, inputState, joystickVector, keysToVector, readMoveInput } from '../input';

afterEach(() => {
  inputState.keys.clear();
  inputState.joystick = { x: 0, z: 0 };
});

describe('keysToVector', () => {
  it('maps WASD and arrows to screen directions (north is up)', () => {
    expect(keysToVector(new Set(['KeyW']))).toEqual({ x: 0, z: -1 });
    expect(keysToVector(new Set(['ArrowDown']))).toEqual({ x: 0, z: 1 });
    expect(keysToVector(new Set(['KeyA']))).toEqual({ x: -1, z: 0 });
    expect(keysToVector(new Set(['ArrowRight']))).toEqual({ x: 1, z: 0 });
  });

  it('normalises diagonals and cancels opposite keys', () => {
    const diagonal = keysToVector(new Set(['KeyW', 'KeyD']));
    expect(Math.hypot(diagonal.x, diagonal.z)).toBeCloseTo(1);
    expect(keysToVector(new Set(['KeyW', 'KeyS']))).toEqual({ x: 0, z: 0 });
    expect(keysToVector(new Set(['KeyW', 'ArrowUp']))).toEqual({ x: 0, z: -1 });
  });

  it('ignores other keys', () => {
    expect(keysToVector(new Set(['KeyQ', 'Space']))).toEqual({ x: 0, z: 0 });
  });
});

describe('joystickVector', () => {
  it('ignores small wobbles inside the dead zone', () => {
    expect(joystickVector(3, 2, 50, 0.12)).toEqual({ x: 0, z: 0 });
  });

  it('reaches full strength at the rim and never beyond', () => {
    const rim = joystickVector(50, 0, 50, 0.12);
    expect(rim.x).toBeCloseTo(1);
    const far = joystickVector(0, 200, 50, 0.12);
    expect(far.z).toBeCloseTo(1);
  });

  it('scales smoothly from the edge of the dead zone', () => {
    const half = joystickVector(0, -28, 50, 0.12);
    expect(half.z).toBeLessThan(0);
    expect(Math.abs(half.z)).toBeCloseTo((0.56 - 0.12) / 0.88);
  });
});

describe('readMoveInput', () => {
  it('combines keys and joystick but caps the length at 1', () => {
    inputState.keys.add('KeyD');
    inputState.joystick = { x: 0, z: 1 };
    const v = readMoveInput();
    expect(Math.hypot(v.x, v.z)).toBeCloseTo(1);
    expect(v.x).toBeCloseTo(v.z);
  });

  it('clampLength leaves short vectors alone', () => {
    expect(clampLength({ x: 0.3, z: 0.4 })).toEqual({ x: 0.3, z: 0.4 });
  });
});
