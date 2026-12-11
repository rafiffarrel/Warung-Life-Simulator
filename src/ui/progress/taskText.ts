import type { TaskSpec } from '../../content/tasks';
import { t } from '../../i18n';
import type { GameState, Since } from '../../sim/state';
import { taskProgress, type TaskProgress } from '../../sim/systems/tasks';
import { formatRupiah, itemName, npcName, upgradeName } from '../format';

/** What a goal asks for, in words. */
export function taskLabel(task: TaskSpec): string {
  switch (task.kind) {
    case 'serve':
    case 'fiveStars':
    case 'talks':
    case 'gifts':
    case 'sweeps':
    case 'fish':
    case 'jobs':
    case 'joined':
      return t(`tasks.${task.kind}`, { target: task.count });
    case 'profit':
      return t('tasks.profit', { amount: formatRupiah(task.amount) });
    case 'distinctStocked':
      return t('tasks.distinctStocked', { target: task.count });
    case 'reputation':
      return t('tasks.reputation', { target: task.min });
    case 'ownUpgrade':
      return t('tasks.ownUpgrade', { upgrade: upgradeName(task.upgradeId) });
    case 'affinity':
      return t('tasks.affinity', { name: npcName(task.npcId), target: task.min });
    case 'talkTo':
      return t('tasks.talkTo', { name: npcName(task.npcId) });
    case 'deliver':
      return t('tasks.deliver', {
        qty: task.qty,
        item: itemName(task.itemId),
        name: npcName(task.npcId),
      });
  }
}

/** Progress as shown next to a goal: "12/40", Rupiah for profit, nothing for yes/no goals. */
export function progressText(task: TaskSpec, progress: TaskProgress): string | null {
  if (progress.done) return t('tasks.done');
  if (task.kind === 'ownUpgrade' || task.kind === 'talkTo' || task.kind === 'deliver') {
    return null;
  }
  if (task.kind === 'profit') {
    return t('tasks.progress', {
      current: formatRupiah(Math.max(0, progress.current)),
      target: formatRupiah(progress.target),
    });
  }
  return t('tasks.progress', {
    current: Math.max(0, Math.min(progress.current, progress.target)),
    target: progress.target,
  });
}

export interface TaskRow {
  readonly label: string;
  readonly progress: string | null;
  readonly done: boolean;
  /** 0..1 for a bar. */
  readonly fraction: number;
}

export function taskRow(state: GameState, task: TaskSpec, from: Since): TaskRow {
  const p = taskProgress(state, task, from);
  return {
    label: taskLabel(task),
    progress: progressText(task, p),
    done: p.done,
    fraction: p.target > 0 ? Math.max(0, Math.min(1, p.current / p.target)) : 1,
  };
}
