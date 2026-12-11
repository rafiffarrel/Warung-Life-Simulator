import { describe, expect, it } from 'vitest';
import { id } from '../../i18n/id';
import { t } from '../../i18n';
import { NAV_GRID, cellAt, isWalkable } from '../../sim/spatial/navGrid';
import { findPath } from '../../sim/spatial/pathfinding';
import { spotOf } from '../../sim/systems/npcSchedule';
import { WEEKDAYS } from '../../sim/time';
import { DIALOGUE, MUST_SAY, dialogueNode } from '../dialogue';
import { FOOD, isEdible } from '../food';
import { ITEMS } from '../items';
import { ACTIVITIES, NPC_IDS, NPC_LIST, hm, isNpcId, type ScheduleSpot } from '../npcs';
import { CAT_NAP, CAT_SPOTS, LOCATIONS, buildingById, rectContains } from '../village';

describe('residents', () => {
  it('are twelve, each with a name, a role and a home that exists', () => {
    expect(NPC_IDS).toHaveLength(12);
    expect(NPC_LIST.map((n) => n.id)).toEqual([...NPC_IDS]);
    for (const npc of NPC_LIST) {
      expect(t(`npcs.names.${npc.id}`)).not.toContain('.');
      expect(t(`npcs.roles.${npc.id}`)).not.toContain('.');
      expect(buildingById(npc.home)).not.toBeNull();
      expect(isNpcId(npc.id)).toBe(true);
    }
    expect(isNpcId('pakMisran')).toBe(false);
  });

  it('have sensible personalities, preferences and debt habits', () => {
    for (const npc of NPC_LIST) {
      const p = npc.personality;
      expect(p.patience).toBeGreaterThan(0.4);
      expect(p.priceSensitivity).toBeGreaterThan(0.4);
      expect(p.chattiness).toBeGreaterThanOrEqual(0);
      expect(p.chattiness).toBeLessThanOrEqual(1);
      expect(p.honesty).toBeLessThanOrEqual(1);
      expect(npc.reliability).toBeGreaterThan(0);
      expect(npc.reliability).toBeLessThanOrEqual(1);
      expect(npc.creditChance).toBeLessThan(0.5);
      expect(npc.startAffinity).toBeGreaterThanOrEqual(0);
      expect(npc.prefs.length).toBeGreaterThan(0);
      for (const pref of npc.prefs) {
        expect(ITEMS[pref.itemId]).toBeDefined();
        expect(pref.weight).toBeGreaterThan(0);
      }
    }
  });

  it('keep schedules that start at midnight, run in order and use known activities', () => {
    for (const npc of NPC_LIST) {
      expect(npc.schedule[0]?.from).toBe(0);
      for (let i = 1; i < npc.schedule.length; i += 1) {
        expect(npc.schedule[i]?.from).toBeGreaterThanOrEqual(npc.schedule[i - 1]?.from ?? 0);
      }
      for (const entry of npc.schedule) {
        expect(ACTIVITIES).toContain(entry.activity);
        expect(entry.from).toBeLessThan(24 * 60);
        for (const day of entry.days ?? []) expect(WEEKDAYS).toContain(day);
      }
    }
    expect(hm('06:30')).toBe(390);
    expect(hm('')).toBe(0);
  });

  it('stand on walkable ground at every spot they go to, reachable from home', () => {
    for (const npc of NPC_LIST) {
      const spots = new Set<ScheduleSpot>(['home', ...npc.schedule.map((e) => e.at)]);
      if (npc.attendsJumatan) spots.add('masjid');
      for (const at of spots) {
        const spot = spotOf(npc.id, at);
        expect(isWalkable(NAV_GRID, cellAt(NAV_GRID, spot)), `${npc.id}@${at}`).toBe(true);
        expect(findPath(NAV_GRID, spotOf(npc.id, 'home'), spot), `${npc.id}→${at}`).not.toBeNull();
      }
    }
  });

  it('use original names only', () => {
    const names = Object.values(id.npcs.names).join(' ');
    for (const banned of ['Misran', 'Agus', 'Neo']) expect(names).not.toContain(banned);
  });
});

describe('dialogue', () => {
  it('points every line and choice at real text', () => {
    for (const node of DIALOGUE) {
      expect(t(node.line), node.id).not.toBe(node.line);
      for (const choice of node.choices ?? []) {
        expect(t(choice.text)).not.toBe(choice.text);
        expect(t(choice.reply)).not.toBe(choice.reply);
      }
    }
  });

  it('gives every resident a first meeting, a debt line and lines for each level of closeness', () => {
    for (const npc of NPC_IDS) {
      for (const kind of ['first', 'owe', 'rain', 'low', 'mid', 'high']) {
        expect(dialogueNode(`${npc}.${kind}`), `${npc}.${kind}`).not.toBeNull();
      }
      expect(dialogueNode(`${npc}.first`)?.priority).toBeGreaterThanOrEqual(MUST_SAY);
    }
    expect(DIALOGUE.filter((n) => n.npc === 'any')).toHaveLength(4);
    expect(new Set(DIALOGUE.map((n) => n.id)).size).toBe(DIALOGUE.length);
    expect(dialogueNode('nope')).toBeNull();
  });
});

describe('food and the village extras', () => {
  it('lists only real items, each restoring something', () => {
    for (const [itemId, effect] of Object.entries(FOOD)) {
      expect(ITEMS[itemId as keyof typeof ITEMS]).toBeDefined();
      expect(Object.values(effect).some((n) => n > 0)).toBe(true);
    }
    expect(isEdible('kopi_sachet')).toBe(true);
    expect(isEdible('sabun_mandi')).toBe(false);
  });

  it('puts named places and cat spots on walkable ground', () => {
    for (const p of [...Object.values(LOCATIONS), ...CAT_SPOTS]) {
      expect(isWalkable(NAV_GRID, cellAt(NAV_GRID, p))).toBe(true);
    }
    const counter = buildingById('warung');
    expect(counter && rectContains(counter.rect, CAT_NAP)).toBe(true);
  });
});
