import type { FishId } from '../content/fish';
import type { NpcId } from '../content/npcs';
import type { UpgradeId } from '../content/upgrades';
import type { TextKey, TextVars } from '../i18n';
import type { Rupiah } from './money';
import type { DayIndex, DayReport, EntityId, GameState, Weather } from './state';

export type ToastKey = Extract<TextKey, `toast.${string}`>;
export type ToastTone = 'info' | 'good' | 'warn';

export type RejectReason = 'price' | 'stockout' | 'patience' | 'credit';

export type DayEndCause = 'sleep' | 'dozeOff' | 'faint';

/** Everything the sim reports back to the UI, audio and save layers. */
export type SimEvent =
  | {
      readonly type: 'toast';
      readonly key: ToastKey;
      readonly tone: ToastTone;
      readonly vars?: TextVars;
    }
  | {
      readonly type: 'day/ended';
      readonly day: DayIndex;
      readonly cause: DayEndCause;
      readonly report: DayReport;
    }
  | { readonly type: 'weather/changed'; readonly weather: Weather }
  | {
      readonly type: 'sale';
      readonly customerId: EntityId;
      readonly amount: Rupiah;
      readonly stars: number;
    }
  | {
      readonly type: 'customer/rejected';
      readonly customerId: EntityId;
      readonly reason: RejectReason;
    }
  | { readonly type: 'customer/atCounter'; readonly customerId: EntityId }
  | { readonly type: 'delivery/arrived'; readonly orderId: EntityId }
  /** A chat started: the UI opens the dialogue sheet on this node. */
  | { readonly type: 'dialogue'; readonly npcId: NpcId; readonly nodeId: string }
  /** A resident's reply inside an open chat. */
  | { readonly type: 'npc/said'; readonly npcId: NpcId; readonly key: TextKey }
  /** The warung moved up a level: time to celebrate. */
  | { readonly type: 'level/up'; readonly level: number }
  | { readonly type: 'upgrade/bought'; readonly upgradeId: UpgradeId }
  /** A fish took the bait: time for the reel mini-game. */
  | { readonly type: 'fishing/bite'; readonly fish: FishId }
  /** Every semester paid and the kiosk owned. */
  | { readonly type: 'game/won' };

export interface SimResult {
  readonly state: GameState;
  readonly events: readonly SimEvent[];
}

export const toast = (key: ToastKey, tone: ToastTone, vars?: TextVars): SimEvent =>
  vars ? { type: 'toast', key, tone, vars } : { type: 'toast', key, tone };

/** A result that changes nothing and only explains why. */
export const refuse = (state: GameState, key: ToastKey, vars?: TextVars): SimResult => ({
  state,
  events: [toast(key, 'info', vars)],
});

/** Runs systems one after another, threading the state and collecting their events. */
export function pipe(
  state: GameState,
  ...systems: readonly ((s: GameState) => SimResult)[]
): SimResult {
  let current = state;
  const events: SimEvent[] = [];
  for (const system of systems) {
    const result = system(current);
    current = result.state;
    events.push(...result.events);
  }
  return { state: current, events };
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
