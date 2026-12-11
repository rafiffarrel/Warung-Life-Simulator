import { describe, expect, it } from 'vitest';
import { SIDE_JOB } from '../../../config/game';
import { SIDE_JOBS, type SideJobId } from '../../../content/sideJobs';
import { COUNTER_SPOT, LOCATIONS } from '../../../content/village';
import { bareState } from '../../__tests__/support/fixtures';
import { atTime, runSim } from '../../__tests__/support/run';
import type { GameState } from '../../state';
import { SECONDS_PER_MINUTE } from '../../time';
import { updateAway } from '../away';
import { finishSideJob, jobDoneToday, jobWindowOpen, sideJobProblem, wageFor } from '../sideJobs';

/** At the job's spot at hh:mm of day 1, rested. */
function atJob(id: SideJobId, hour: number, minute = 0): GameState {
  const base = bareState();
  return atTime(
    {
      ...base,
      player: {
        ...base.player,
        pos: LOCATIONS[SIDE_JOBS[id].at],
        needs: { ...base.player.needs, energi: 80 },
      },
    },
    hour,
    minute,
  );
}

describe('side job windows and checks', () => {
  it('opens each job only inside its windows', () => {
    const sawah = SIDE_JOBS.sawah;
    expect(jobWindowOpen(sawah, 5 * 60)).toBe(true);
    expect(jobWindowOpen(sawah, 6 * 60 + 30)).toBe(false);
    expect(jobWindowOpen(sawah, 17 * 60)).toBe(true);
    expect(jobWindowOpen(sawah, 12 * 60)).toBe(false);
  });

  it('lets the job start at the right place and time', () => {
    expect(sideJobProblem(atJob('les', 19, 30), 'les')).toBeNull();
    expect(sideJobProblem(atJob('sawah', 5, 15), 'sawah')).toBeNull();
  });

  it('names what is in the way', () => {
    const ready = atJob('gas', 20);
    expect(
      sideJobProblem({ ...ready, player: { ...ready.player, activity: 'counter' } }, 'gas'),
    ).toBe('toast.job.busy');
    expect(sideJobProblem(atJob('gas', 12), 'gas')).toBe('toast.job.closed');
    expect(
      sideJobProblem({ ...ready, player: { ...ready.player, pos: COUNTER_SPOT } }, 'gas'),
    ).toBe('toast.job.far');
    const tired = {
      ...ready,
      player: {
        ...ready.player,
        needs: { ...ready.player.needs, energi: SIDE_JOBS.gas.energi + SIDE_JOB.energiMargin - 1 },
      },
    };
    expect(sideJobProblem(tired, 'gas')).toBe('toast.job.tired');
  });
});

describe('wageFor', () => {
  it('pays half for showing up and the rest for the score, in Rp 500 steps', () => {
    const les = SIDE_JOBS.les;
    expect(wageFor(les, 0)).toBe(les.wage * SIDE_JOB.baseShare);
    expect(wageFor(les, 1)).toBe(les.wage);
    expect(wageFor(les, 0.5) % 500).toBe(0);
    expect(wageFor(les, 0.5)).toBeGreaterThan(wageFor(les, 0));
  });

  it('clamps scores out of range and treats nonsense as zero', () => {
    const gas = SIDE_JOBS.gas;
    expect(wageFor(gas, 3)).toBe(gas.wage);
    expect(wageFor(gas, -1)).toBe(wageFor(gas, 0));
    expect(wageFor(gas, Number.NaN)).toBe(wageFor(gas, 0));
  });
});

describe('finishSideJob', () => {
  it('pays into savings, costs Energi, pleases the resident and sends him off for the work', () => {
    const start = atJob('les', 19);
    const def = SIDE_JOBS.les;
    const { state, events } = finishSideJob(start, 'les', 1);
    expect(state.wallet.savings).toBe(start.wallet.savings + def.wage);
    expect(state.player.needs.energi).toBe(80 - def.energi);
    expect(state.npcs.fikri.affinity).toBe(start.npcs.fikri.affinity + SIDE_JOB.affinity);
    expect(state.stats.today.sideIncome).toBe(def.wage);
    expect(state.stats.today.jobs).toBe(1);
    expect(state.player.activity).toBe('away');
    expect(state.player.away).toEqual({
      reason: { kind: 'job', id: 'les' },
      until: start.clock.t + def.minutes * SECONDS_PER_MINUTE,
    });
    expect(jobDoneToday(state, 'les')).toBe(true);
    expect(events).toEqual([
      {
        type: 'toast',
        key: 'toast.job.paid',
        tone: 'good',
        vars: { amount: def.wage, npc: 'fikri' },
      },
    ]);
  });

  it('does each job once a day, but another job the same day still counts', () => {
    const done = finishSideJob(atJob('les', 19), 'les', 1).state;
    const back: GameState = {
      ...done,
      player: { ...done.player, activity: 'free', away: null, pos: LOCATIONS.posRonda },
    };
    expect(finishSideJob(back, 'les', 1).events[0]).toMatchObject({ key: 'toast.job.doneToday' });
    const atGas = { ...back, player: { ...back.player, pos: LOCATIONS.pangkalan } };
    const both = finishSideJob(atGas, 'gas', 0.5).state;
    expect(both.world.jobsDone.ids).toEqual(['les', 'gas']);
    const tomorrow = { ...back, clock: { ...back.clock, day: back.clock.day + 1 } };
    expect(jobDoneToday(tomorrow, 'les')).toBe(false);
  });

  it('refuses with the problem and changes nothing', () => {
    const closed = atJob('gas', 9);
    const { state, events } = finishSideJob(closed, 'gas', 1);
    expect(state).toBe(closed);
    expect(events[0]).toMatchObject({ key: 'toast.job.closed' });
  });

  it('brings him back once the work is over, on the fast away clock', () => {
    const away = finishSideJob(atJob('les', 19), 'les', 1).state;
    expect(updateAway(away).events).toEqual([]);
    const ran = runSim(away, 150, () => []);
    expect(ran.state.player.activity).toBe('free');
    expect(ran.state.player.away).toBeNull();
    expect(ran.events).toContainEqual({ type: 'toast', key: 'toast.job.done', tone: 'good' });
  });
});
