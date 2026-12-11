import { describe, expect, it } from 'vitest';
import { ADU_LARIS, MINIGAMES } from '../../../config/game';
import { createRng } from '../../../sim/rng';
import { createReel, onFish, stepReel, type ReelState } from '../reel';
import {
  advanceRhythm,
  createRhythm,
  nextBeat,
  rhythmDone,
  rhythmScore,
  tapRhythm,
} from '../rhythm';
import {
  advanceQuiz,
  answerQuiz,
  createQuiz,
  currentQuestion,
  makeQuestion,
  quizDone,
  quizScore,
} from '../quiz';
import {
  SPRINT_GOODS,
  advanceSprint,
  createSprint,
  secondsLeft,
  sprintDone,
  sprintResult,
  starsFor,
  tapSprint,
  type SprintState,
} from '../sprint';
import {
  advanceTiming,
  createTiming,
  needleAt,
  tapTiming,
  timingDone,
  timingScore,
} from '../timing';

const random = (seed = 1): (() => number) => {
  const rng = createRng(seed);
  return () => rng.next();
};

const DT = 1 / 60;

describe('reel', () => {
  it('makes the box smaller and the fish faster for harder fish', () => {
    const easy = createReel(0, random());
    const hard = createReel(1, random());
    expect(hard.boxSize).toBeLessThan(easy.boxSize);
    expect(hard.fishSpeed).toBeGreaterThan(easy.fishSpeed);
    expect(createReel(5, random()).boxSize).toBe(hard.boxSize);
  });

  it('lands a fish when the box follows it', () => {
    const rnd = random(3);
    let s: ReelState = createReel(0.3, rnd);
    for (let i = 0; i < 60 * 30 && !s.outcome; i += 1) {
      s = stepReel(s, DT, s.box < s.fish, rnd);
    }
    expect(s.outcome).toBe('landed');
    expect(stepReel(s, DT, true, rnd)).toBe(s);
  });

  it('loses it when the box is left at the bottom away from the fish', () => {
    const rnd = (): number => 0.95;
    let s: ReelState = createReel(0.3, rnd);
    for (let i = 0; i < 60 * 30 && !s.outcome; i += 1) s = stepReel(s, DT, false, rnd);
    expect(s.outcome).toBe('lost');
  });

  it('keeps the box on the bar', () => {
    const rnd = random();
    let s = createReel(0, rnd);
    for (let i = 0; i < 300; i += 1) s = stepReel(s, DT, true, rnd);
    expect(s.box).toBeLessThanOrEqual(1 - s.boxSize / 2);
    expect(onFish({ ...s, fish: s.box })).toBe(true);
  });
});

describe('rhythm', () => {
  it('grades taps by how close they are to the beat', () => {
    const r = MINIGAMES.rhythm;
    let s = createRhythm();
    expect(tapRhythm(s).grade).toBeNull();
    s = advanceRhythm(s, r.lead);
    let tap = tapRhythm(s);
    expect(tap.grade).toBe('perfect');
    s = advanceRhythm(tap.state, r.interval - 0.2);
    tap = tapRhythm(s);
    expect(tap.grade).toBe('good');
    s = advanceRhythm(tap.state, r.interval - 0.1);
    tap = tapRhythm(s);
    expect(tap.grade).toBe('miss');
  });

  it('misses seedlings that pass untouched and ends after the last', () => {
    let s = createRhythm();
    s = advanceRhythm(s, MINIGAMES.rhythm.lead + MINIGAMES.rhythm.good + 0.01);
    expect(s.grades[0]).toBe('miss');
    expect(nextBeat(s)).toBe(1);
    s = advanceRhythm(s, 60);
    expect(rhythmDone(s)).toBe(true);
    expect(rhythmScore(s)).toBe(0);
    expect(tapRhythm(s)).toEqual({ state: s, grade: null });
  });

  it('scores a perfect run as 1', () => {
    let s = createRhythm();
    for (const beat of s.beats) {
      s = tapRhythm(advanceRhythm(s, beat - s.time)).state;
    }
    expect(rhythmScore(s)).toBe(1);
  });
});

describe('timing', () => {
  it('sweeps the needle back and forth across the bar', () => {
    const s = createTiming(random());
    const speed = MINIGAMES.timing.speed;
    expect(needleAt(s)).toBe(0);
    expect(needleAt(advanceTiming(s, 0.5 / speed))).toBeCloseTo(0.5);
    expect(needleAt(advanceTiming(s, 1.5 / speed))).toBeCloseTo(0.5);
    expect(needleAt(advanceTiming(s, 1 / speed))).toBeCloseTo(1);
  });

  it('pays full for the zone, half beside it, nothing far off', () => {
    const s = { ...createTiming(random()), zone: 0.5 };
    const speed = MINIGAMES.timing.speed;
    expect(tapTiming(advanceTiming(s, 0.5 / speed), random()).result).toBe(1);
    const beside = 0.5 + MINIGAMES.timing.zone / 2 + MINIGAMES.timing.near / 2;
    expect(tapTiming(advanceTiming(s, beside / speed), random()).result).toBe(0.5);
    expect(tapTiming(s, random()).result).toBe(0);
  });

  it('runs five tubes and averages them', () => {
    const rnd = random();
    let s = createTiming(rnd);
    for (let i = 0; i < MINIGAMES.timing.tubes; i += 1) s = tapTiming(s, rnd).state;
    expect(timingDone(s)).toBe(true);
    expect(advanceTiming(s, 1)).toBe(s);
    expect(tapTiming(s, rnd)).toEqual({ state: s, result: 0 });
    expect(timingScore(s)).toBeGreaterThanOrEqual(0);
    expect(timingScore({ ...s, results: [1, 1, 1, 1, 1] })).toBe(1);
  });
});

describe('quiz', () => {
  it('asks sums with four different choices, one of them right', () => {
    const rnd = random(9);
    for (let i = 0; i < 200; i += 1) {
      const q = makeQuestion(rnd);
      const expected = q.op === '+' ? q.a + q.b : q.op === '−' ? q.a - q.b : q.a * q.b;
      expect(q.answer).toBe(expected);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(new Set(q.choices).size).toBe(MINIGAMES.quiz.choices);
      expect(q.choices).toContain(q.answer);
      expect(q.choices.every((c) => c >= 0)).toBe(true);
    }
  });

  it('scores right answers and counts a timeout as wrong', () => {
    let s = createQuiz(random());
    const first = currentQuestion(s);
    s = answerQuiz(s, first?.answer ?? 0).state;
    s = answerQuiz(s, -1).state;
    s = advanceQuiz(s, MINIGAMES.quiz.seconds / 2);
    expect(s.answers).toHaveLength(2);
    s = advanceQuiz(s, MINIGAMES.quiz.seconds / 2);
    expect(s.answers).toEqual([true, false, false]);
    while (!quizDone(s)) s = answerQuiz(s, currentQuestion(s)?.answer ?? 0).state;
    expect(quizScore(s)).toBeCloseTo(3 / 5);
    expect(currentQuestion(s)).toBeNull();
    expect(advanceQuiz(s, 1)).toBe(s);
    expect(answerQuiz(s, 1)).toEqual({ state: s, correct: false });
  });
});

describe('sprint', () => {
  /** Serves whoever is waiting with exactly what they want. */
  function serveAll(s: SprintState): SprintState {
    let next = s;
    for (const item of next.customer?.wants ?? []) next = tapSprint(next, item).state;
    return next;
  }

  it('greets the first customer with 1 to 3 different goods', () => {
    const rnd = random();
    for (let i = 0; i < 50; i += 1) {
      const wants = createSprint(rnd).customer?.wants ?? [];
      expect(wants.length).toBeGreaterThanOrEqual(1);
      expect(wants.length).toBeLessThanOrEqual(MINIGAMES.sprint.maxLines);
      expect(new Set(wants).size).toBe(wants.length);
      for (const w of wants) expect(SPRINT_GOODS).toContain(w);
    }
  });

  it('serves a quick, clean customer for five stars and brings the next one', () => {
    const rnd = random();
    const s = serveAll(createSprint(rnd));
    expect(s.served).toBe(1);
    expect(s.stars).toBe(5);
    expect(s.customer).toBeNull();
    const later = advanceSprint(s, MINIGAMES.sprint.gap + 0.01, rnd);
    expect(later.customer).not.toBeNull();
    expect(advanceSprint(s, MINIGAMES.sprint.gap / 2, rnd).customer).toBeNull();
  });

  it('takes stars off for waiting and for wrong goods', () => {
    const rnd = random();
    const s = createSprint(rnd);
    const c = s.customer;
    if (!c) throw new Error('expected a customer');
    expect(starsFor({ ...c, waited: MINIGAMES.sprint.starEvery * 2 })).toBe(3);
    expect(starsFor({ ...c, waited: 99, mistakes: 9 })).toBe(1);
    const wrong = SPRINT_GOODS.find((g) => !c.wants.includes(g)) ?? 'roti';
    const tapped = tapSprint(s, wrong);
    expect(tapped.ok).toBe(false);
    expect(tapped.state.customer?.mistakes).toBe(1);
    const first = c.wants[0] ?? 'roti';
    const twice = tapSprint(tapSprint(s, first).state, first);
    expect(twice.ok).toBe(false);
  });

  it('ends after a minute and reports served and average stars', () => {
    const rnd = random();
    let s = createSprint(rnd);
    while (!sprintDone(s)) {
      s = serveAll(s);
      s = advanceSprint(s, 0.5, rnd);
    }
    expect(secondsLeft(s)).toBe(0);
    expect(s.time).toBe(ADU_LARIS.seconds);
    const result = sprintResult(s);
    expect(result.served).toBeGreaterThan(20);
    expect(result.avgStars).toBe(5);
    expect(advanceSprint(s, 1, rnd)).toBe(s);
    expect(tapSprint(s, 'roti').ok).toBe(false);
    expect(sprintResult(createSprint(rnd))).toEqual({ served: 0, avgStars: 0 });
  });
});
