import type { TextKey } from '../i18n';
import type { DayIndex, GameState, Weather } from './state';

export type ToastKey = Extract<TextKey, `toast.${string}`>;

/** Everything the sim reports back to the UI, audio and save layers. */
export type SimEvent =
  | { readonly type: 'toast'; readonly key: ToastKey; readonly tone: 'info' | 'good' | 'warn' }
  | { readonly type: 'day/ended'; readonly day: DayIndex; readonly cause: 'sleep' | 'dozeOff' }
  | { readonly type: 'weather/changed'; readonly weather: Weather };

export type SimEventType = SimEvent['type'];

export interface SimResult {
  readonly state: GameState;
  readonly events: readonly SimEvent[];
}

type Handler<E> = (event: E) => void;

export interface EventBus<E extends { readonly type: string }> {
  emit(event: E): void;
  /** Subscribes to one event type; returns an unsubscribe function. */
  on<K extends E['type']>(type: K, handler: Handler<Extract<E, { readonly type: K }>>): () => void;
}

export function createEventBus<E extends { readonly type: string }>(): EventBus<E> {
  const handlers = new Map<string, Set<Handler<E>>>();
  return {
    emit(event) {
      for (const handler of handlers.get(event.type) ?? []) handler(event);
    },
    on(type, handler) {
      const set = handlers.get(type) ?? new Set<Handler<E>>();
      const wrapped = handler as Handler<E>;
      set.add(wrapped);
      handlers.set(type, set);
      return () => {
        set.delete(wrapped);
      };
    },
  };
}
