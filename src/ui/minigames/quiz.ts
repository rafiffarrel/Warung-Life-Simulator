/**
 * Helping Fikri's study group (plan §11): five sums for primary-school
 * children, four choices each, ten seconds a question. Pure, so it can be tested.
 */
import { MINIGAMES } from '../../config/game';
import type { Random } from './reel';

const Q = MINIGAMES.quiz;

export type Operator = '+' | '−' | '×';

export interface Question {
  readonly a: number;
  readonly b: number;
  readonly op: Operator;
  readonly answer: number;
  readonly choices: readonly number[];
}

export interface QuizState {
  readonly questions: readonly Question[];
  /** Whether each answered question was right. */
  readonly answers: readonly boolean[];
  /** Seconds spent on the current question. */
  readonly time: number;
}

const between = (random: Random, min: number, max: number): number =>
  min + Math.floor(random() * (max - min + 1));

function shuffle<T>(list: readonly T[], random: Random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const a = out[i];
    const b = out[j];
    if (a !== undefined && b !== undefined) {
      out[i] = b;
      out[j] = a;
    }
  }
  return out;
}

export function makeQuestion(random: Random): Question {
  const op = (['+', '−', '×'] as const)[Math.floor(random() * 3)] ?? '+';
  let a: number;
  let b: number;
  if (op === '×') {
    a = between(random, 2, 9);
    b = between(random, 2, 9);
  } else {
    a = between(random, 11, 60);
    b = between(random, 5, 40);
    if (op === '−' && b > a) [a, b] = [b, a];
  }
  const answer = op === '+' ? a + b : op === '−' ? a - b : a * b;
  const wrong = new Set<number>();
  const offsets = [1, 2, 10, -1, -2, -10, 3, -3];
  for (const offset of shuffle(offsets, random)) {
    const choice = answer + offset;
    if (choice >= 0 && wrong.size < Q.choices - 1) wrong.add(choice);
  }
  return { a, b, op, answer, choices: shuffle([answer, ...wrong], random) };
}

export function createQuiz(random: Random): QuizState {
  return {
    questions: Array.from({ length: Q.questions }, () => makeQuestion(random)),
    answers: [],
    time: 0,
  };
}

export const quizDone = (s: QuizState): boolean => s.answers.length >= s.questions.length;

export const currentQuestion = (s: QuizState): Question | null =>
  s.questions[s.answers.length] ?? null;

export function answerQuiz(s: QuizState, choice: number): { state: QuizState; correct: boolean } {
  const q = currentQuestion(s);
  if (!q) return { state: s, correct: false };
  const correct = choice === q.answer;
  return { state: { ...s, answers: [...s.answers, correct], time: 0 }, correct };
}

/** Moves time on; a question left too long counts as wrong. */
export function advanceQuiz(s: QuizState, dt: number): QuizState {
  if (quizDone(s)) return s;
  const time = s.time + dt;
  return time >= Q.seconds ? { ...s, answers: [...s.answers, false], time: 0 } : { ...s, time };
}

export const quizScore = (s: QuizState): number =>
  s.answers.filter(Boolean).length / s.questions.length;
