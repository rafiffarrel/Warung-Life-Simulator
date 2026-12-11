import { STORY, TUITION } from '../../config/game';
import { MESSAGES, semesterMessages, type MessageId, type Tone } from '../../content/story';
import { toast, type SimResult } from '../events';
import type { GameState } from '../state';

/** Puts a message in the Pesan app, unread. */
export function addMessage(state: GameState, id: MessageId, tone: Tone): GameState {
  const entry = { id, from: MESSAGES[id].from, day: state.clock.day, tone, read: false };
  return { ...state, story: { ...state.story, messages: [...state.story.messages, entry] } };
}

/** Raka sounds worried after a UKT that came late or through the koperasi. */
export function rakaTone(state: GameState): Tone {
  const last = state.bills.tuitionPaid.at(-1);
  return last && (last.late || last.coop) ? 'worried' : 'warm';
}

/** Raka writes twice a semester, on fixed days into it (STORY.messageDays). */
export function morningMessages(state: GameState): SimResult {
  const { day } = state.clock;
  const semester = Math.ceil(day / TUITION.everyDays);
  const into = day - (semester - 1) * TUITION.everyDays;
  const index = STORY.messageDays.findIndex((d) => d === into);
  const id = semesterMessages(semester)[index];
  if (index < 0 || !id || state.story.messages.some((m) => m.id === id)) {
    return { state, events: [] };
  }
  return {
    state: addMessage(state, id, rakaTone(state)),
    events: [toast('toast.message.new', 'info')],
  };
}

/** Marks a message as read. */
export function readMessage(state: GameState, id: MessageId): SimResult {
  if (!state.story.messages.some((m) => m.id === id && !m.read)) return { state, events: [] };
  const messages = state.story.messages.map((m) => (m.id === id ? { ...m, read: true } : m));
  return { state: { ...state, story: { ...state.story, messages } }, events: [] };
}

/** Closes the scene on screen: a story beat, or else the ending once the game is won. */
export function finishScene(state: GameState): SimResult {
  const { pending, seen } = state.story;
  if (pending) {
    const story = { ...state.story, pending: null, seen: [...seen, pending.beat] };
    return { state: { ...state, story }, events: [] };
  }
  if (state.won && !state.story.endingSeen) {
    return { state: { ...state, story: { ...state.story, endingSeen: true } }, events: [] };
  }
  return { state, events: [] };
}
