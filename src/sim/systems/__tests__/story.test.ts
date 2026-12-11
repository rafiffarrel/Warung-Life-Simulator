import { describe, expect, it } from 'vitest';
import { STORY, TUITION } from '../../../config/game';
import { bareState } from '../../__tests__/support/fixtures';
import type { GameState, TuitionPayment } from '../../state';
import { addMessage, finishScene, morningMessages, rakaTone, readMessage } from '../story';

const onDay = (day: number): GameState => {
  const state = bareState();
  return { ...state, clock: { ...state.clock, day } };
};

const paid = (state: GameState, payment: Partial<TuitionPayment>): GameState => ({
  ...state,
  bills: {
    ...state.bills,
    tuitionPaid: [{ semester: 1, day: 20, amount: 1, late: false, coop: false, ...payment }],
  },
});

describe('messages', () => {
  it('arrive unread with the sender of their content', () => {
    const state = addMessage(onDay(4), 'sewaSurat', 'warm');
    expect(state.story.messages.at(-1)).toEqual({
      id: 'sewaSurat',
      from: 'hajiRohman',
      day: 4,
      tone: 'warm',
      read: false,
    });
  });

  it('come from Raka on fixed days of each semester, once each', () => {
    const [first = 0, second = 0] = STORY.messageDays;
    expect(morningMessages(onDay(first - 1)).events).toEqual([]);
    const a = morningMessages(onDay(first));
    expect(a.state.story.messages.at(-1)?.id).toBe('s1a');
    expect(a.events).toEqual([expect.objectContaining({ key: 'toast.message.new' })]);
    expect(morningMessages(a.state).events).toEqual([]);
    const b = morningMessages(onDay(TUITION.everyDays + second));
    expect(b.state.story.messages.at(-1)?.id).toBe('s2b');
  });

  it('sound worried after a late or koperasi-paid UKT', () => {
    expect(rakaTone(onDay(5))).toBe('warm');
    expect(rakaTone(paid(onDay(5), {}))).toBe('warm');
    expect(rakaTone(paid(onDay(5), { late: true }))).toBe('worried');
    expect(rakaTone(paid(onDay(5), { coop: true }))).toBe('worried');
    const [first = 0] = STORY.messageDays;
    const worried = morningMessages(paid(onDay(TUITION.everyDays + first), { coop: true }));
    expect(worried.state.story.messages.at(-1)?.tone).toBe('worried');
  });

  it('are marked read once opened', () => {
    const state = addMessage(onDay(4), 's1a', 'warm');
    const read = readMessage(state, 's1a').state;
    expect(read.story.messages.at(-1)?.read).toBe(true);
    expect(readMessage(read, 's1a').state).toBe(read);
  });
});

describe('scenes', () => {
  it('close the pending beat, then the ending once the game is won', () => {
    const start = onDay(30);
    const pending = {
      ...start,
      story: { ...start.story, pending: { beat: 'diterima' as const, variant: 'normal' as const } },
    };
    const seen = finishScene(pending).state;
    expect(seen.story).toMatchObject({ pending: null, seen: ['diterima'] });
    expect(finishScene(seen).state).toBe(seen);
    const won = finishScene({ ...seen, won: true }).state;
    expect(won.story.endingSeen).toBe(true);
    expect(finishScene(won).state).toBe(won);
  });
});
