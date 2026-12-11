import { describe, expect, it } from 'vitest';
import { PROGRESSION, TUITION } from '../../config/game';
import { t, type TextKey } from '../../i18n';
import { ITEMS } from '../items';
import { LEVELS, levelDef } from '../levels';
import { MISSION_LIST, SIDE_MISSIONS } from '../missions';
import {
  BEATS,
  BEAT_IDS,
  MESSAGE_IDS,
  beatForSemester,
  messageText,
  semesterMessages,
} from '../story';
import { UPGRADE_LIST, UPGRADES } from '../upgrades';

/** A key that resolves to real text, not to itself. */
const resolves = (key: TextKey): boolean => t(key) !== key && t(key).length > 0;

describe('levels', () => {
  it('run from 1 to the top level, each but the last with tasks', () => {
    expect(LEVELS.map((l) => l.level)).toEqual(
      Array.from({ length: PROGRESSION.maxLevel }, (_, i) => i + 1),
    );
    for (const level of LEVELS.slice(0, -1)) expect(level.tasks.length).toBeGreaterThan(0);
    expect(levelDef(99).level).toBe(PROGRESSION.maxLevel);
  });

  it('only ask for renovations that are already open at that level', () => {
    for (const level of LEVELS) {
      for (const task of level.tasks) {
        if (task.kind === 'ownUpgrade') {
          expect(UPGRADES[task.upgradeId].level, task.upgradeId).toBeLessThanOrEqual(level.level);
        }
      }
    }
  });
});

describe('renovations', () => {
  it('cost money and open between level 1 and the top', () => {
    for (const u of UPGRADE_LIST) {
      expect(u.cost).toBeGreaterThan(0);
      expect(u.level).toBeGreaterThanOrEqual(1);
      expect(u.level).toBeLessThanOrEqual(PROGRESSION.maxLevel);
    }
  });
});

describe('missions', () => {
  it('ask for goods that can be stocked and have rewards', () => {
    for (const mission of MISSION_LIST) {
      expect(mission.steps.length, mission.id).toBeGreaterThan(0);
      expect(mission.rewards.length, mission.id).toBeGreaterThan(0);
      for (const step of mission.steps) {
        if (step.kind === 'deliver') expect(ITEMS[step.itemId].category).not.toBe('digital');
      }
    }
  });

  it('come from a resident when they are side-stories', () => {
    for (const mission of SIDE_MISSIONS) expect(mission.giver, mission.id).not.toBeNull();
  });
});

describe('story', () => {
  it('has one scene per semester, in order', () => {
    expect(BEAT_IDS).toHaveLength(TUITION.semesters);
    for (let s = 1; s <= TUITION.semesters; s += 1) expect(beatForSemester(s)?.semester).toBe(s);
    expect(beatForSemester(TUITION.semesters + 1)).toBeNull();
  });

  it('has text for every line of every scene and message', () => {
    for (const id of BEAT_IDS) {
      for (const line of [...BEATS[id].lines.normal, ...BEATS[id].lines.sad]) {
        expect(resolves(line.key), line.key).toBe(true);
      }
      expect(resolves(`story.beatTitle.${id}`)).toBe(true);
    }
    for (const id of MESSAGE_IDS) {
      for (const tone of ['warm', 'worried'] as const) {
        expect(resolves(messageText(id, tone)), `${id}.${tone}`).toBe(true);
      }
    }
  });

  it('gives Raka two messages for each semester', () => {
    for (let s = 1; s <= TUITION.semesters; s += 1) expect(semesterMessages(s)).toHaveLength(2);
  });
});
