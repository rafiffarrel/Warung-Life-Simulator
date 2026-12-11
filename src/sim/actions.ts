import type { ItemId } from '../content/items';
import type { MissionId } from '../content/missions';
import type { NpcId } from '../content/npcs';
import type { MessageId } from '../content/story';
import type { UpgradeId } from '../content/upgrades';
import type { ExchangePlace } from '../content/village';
import type { Denom, Rupiah } from './money';
import type { DeliveryMethod, EntityId, OrderLine, Vec2 } from './state';

/** Asking for a debt: "halus" (gently) or "tegas" (firmly). */
export type CollectTone = 'halus' | 'tegas';

/** Every player intent the sim understands. The UI may only change the game through these. */
export type Action =
  // player
  | { readonly type: 'player/sleep' }
  | { readonly type: 'player/setPosition'; readonly pos: Vec2; readonly facing: number }
  | { readonly type: 'player/eat'; readonly itemId: ItemId }
  | { readonly type: 'player/buyMeal' }
  | { readonly type: 'player/rest' }
  | { readonly type: 'player/wake' }
  // village
  | { readonly type: 'cat/pet' }
  | { readonly type: 'npc/talk'; readonly npcId: NpcId }
  | { readonly type: 'npc/choose'; readonly npcId: NpcId; readonly choice: number }
  | { readonly type: 'npc/gift'; readonly npcId: NpcId; readonly itemId: ItemId }
  | { readonly type: 'debt/collect'; readonly npcId: NpcId; readonly tone: CollectTone }
  | { readonly type: 'debt/forgive'; readonly debtId: EntityId }
  // shop & stock
  | { readonly type: 'shop/toggleOpen' }
  | { readonly type: 'shop/setPrice'; readonly itemId: ItemId; readonly price: Rupiah }
  | {
      readonly type: 'market/order';
      readonly lines: readonly OrderLine[];
      readonly method: DeliveryMethod;
    }
  | { readonly type: 'stock/unpack' }
  | { readonly type: 'shop/sweep' }
  // counter & checkout
  | { readonly type: 'counter/enter' }
  | { readonly type: 'counter/leave' }
  | { readonly type: 'checkout/bagAdd'; readonly itemId: ItemId; readonly qty: number }
  | { readonly type: 'checkout/bagRemove'; readonly itemId: ItemId; readonly qty: number }
  | { readonly type: 'checkout/changeAdd'; readonly denom: Denom }
  | { readonly type: 'checkout/changeRemove'; readonly denom: Denom }
  | { readonly type: 'checkout/askExact' }
  | { readonly type: 'checkout/credit'; readonly accept: boolean }
  | { readonly type: 'checkout/confirm' }
  | { readonly type: 'checkout/digitalSend'; readonly input: string }
  | { readonly type: 'money/exchange'; readonly at: ExchangePlace }
  | { readonly type: 'digital/topUp'; readonly amount: Rupiah }
  // progression & bills
  | { readonly type: 'level/up' }
  | { readonly type: 'upgrade/buy'; readonly upgradeId: UpgradeId }
  | { readonly type: 'kiosk/buy' }
  | { readonly type: 'rent/pay' }
  | { readonly type: 'tuition/pay' }
  | { readonly type: 'coop/repay'; readonly amount: Rupiah }
  | { readonly type: 'jar/deposit'; readonly amount: Rupiah }
  | { readonly type: 'jar/withdraw'; readonly amount: Rupiah }
  // story & missions
  | { readonly type: 'story/seen' }
  | { readonly type: 'message/read'; readonly id: MessageId }
  | { readonly type: 'mission/deliver'; readonly missionId: MissionId };
