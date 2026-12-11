import { describe, expect, it } from 'vitest';
import { INTERACTABLES, type InteractableDef } from '../../content/village';
import { id } from '../../i18n/id';
import { t } from '../../i18n';
import { createInitialState } from '../../sim/state';
import {
  INTERACTION_LABEL,
  actionFor,
  interactableById,
  isAvailable,
  nearestInteractable,
} from '../interactables';

const a: InteractableDef = { id: 'a', kind: 'bed', pos: { x: 0, z: 0 }, radius: 2 };
const b: InteractableDef = { id: 'b', kind: 'bed', pos: { x: 3, z: 0 }, radius: 2 };

describe('nearestInteractable', () => {
  it('finds nothing out of reach', () => {
    expect(nearestInteractable({ x: 10, z: 10 }, [a, b])).toBeNull();
  });

  it('picks the closest one in range', () => {
    expect(nearestInteractable({ x: 1.2, z: 0 }, [a, b])?.id).toBe('a');
    expect(nearestInteractable({ x: 1.8, z: 0 }, [a, b])?.id).toBe('b');
  });

  it('offers the bed when Pak Darmo wakes up', () => {
    const bed = INTERACTABLES.find((i) => i.kind === 'bed');
    expect(bed && nearestInteractable({ x: bed.pos.x + 0.5, z: bed.pos.z })?.id).toBe(bed?.id);
  });
});

describe('interactions', () => {
  it('turn a bed into a sleep request with a Tidur label', () => {
    expect(actionFor(a)).toEqual({ type: 'player/sleep' });
    expect(t(INTERACTION_LABEL.bed)).toBe(id.action.bed);
  });

  it('map the shop spots to their actions', () => {
    const byKind = (kind: InteractableDef['kind']): InteractableDef[] =>
      INTERACTABLES.filter((i) => i.kind === kind);
    expect(byKind('counter').map(actionFor)).toEqual([{ type: 'counter/enter' }]);
    expect(byKind('boxes').map(actionFor)).toEqual([{ type: 'stock/unpack' }]);
    expect(byKind('exchange').map(actionFor)).toEqual([
      { type: 'money/exchange', at: 'masjid' },
      { type: 'money/exchange', at: 'tetangga' },
    ]);
    for (const def of INTERACTABLES) expect(t(INTERACTION_LABEL[def.kind])).not.toContain('.');
  });

  it('offer the boxes only when a delivery is waiting and the counter only when free', () => {
    const state = createInitialState(1);
    const boxes = INTERACTABLES.find((i) => i.kind === 'boxes');
    const counter = INTERACTABLES.find((i) => i.kind === 'counter');
    if (!boxes || !counter) throw new Error('missing shop interactables');
    expect(isAvailable(boxes, state)).toBe(false);
    expect(isAvailable(boxes, { ...state, boxes: [{ id: 1, lines: [] }] })).toBe(true);
    expect(isAvailable(counter, state)).toBe(true);
    const serving = { ...state, player: { ...state.player, activity: 'counter' as const } };
    expect(isAvailable(counter, serving)).toBe(false);
    expect(isAvailable(a, serving)).toBe(true);
  });

  it('look interactables up by id', () => {
    const first = INTERACTABLES[0];
    expect(first && interactableById(first.id)).toBe(first);
    expect(interactableById('nope')).toBeNull();
  });
});
