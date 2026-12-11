import { describe, expect, it } from 'vitest';
import { INTERACTABLES, type InteractableDef } from '../../content/village';
import { id } from '../../i18n/id';
import { t } from '../../i18n';
import {
  INTERACTION_LABEL,
  actionFor,
  interactableById,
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
    expect(actionFor('bed')).toEqual({ type: 'player/sleep' });
    expect(t(INTERACTION_LABEL.bed)).toBe(id.action.bed);
  });

  it('look interactables up by id', () => {
    const first = INTERACTABLES[0];
    expect(first && interactableById(first.id)).toBe(first);
    expect(interactableById('nope')).toBeNull();
  });
});
