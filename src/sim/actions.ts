import type { ItemId } from '../content/items';
import type { ExchangePlace } from '../content/village';
import type { Denom, Rupiah } from './money';
import type { DeliveryMethod, OrderLine, Vec2 } from './state';

/** Every player intent the sim understands. The UI may only change the game through these. */
export type Action =
  // player
  | { readonly type: 'player/sleep' }
  | { readonly type: 'player/setPosition'; readonly pos: Vec2; readonly facing: number }
  // shop & stock
  | { readonly type: 'shop/toggleOpen' }
  | { readonly type: 'shop/setPrice'; readonly itemId: ItemId; readonly price: Rupiah }
  | {
      readonly type: 'market/order';
      readonly lines: readonly OrderLine[];
      readonly method: DeliveryMethod;
    }
  | { readonly type: 'stock/unpack' }
  // counter & checkout
  | { readonly type: 'counter/enter' }
  | { readonly type: 'counter/leave' }
  | { readonly type: 'checkout/bagAdd'; readonly itemId: ItemId; readonly qty: number }
  | { readonly type: 'checkout/bagRemove'; readonly itemId: ItemId; readonly qty: number }
  | { readonly type: 'checkout/changeAdd'; readonly denom: Denom }
  | { readonly type: 'checkout/changeRemove'; readonly denom: Denom }
  | { readonly type: 'checkout/askExact' }
  | { readonly type: 'checkout/confirm' }
  | { readonly type: 'money/exchange'; readonly at: ExchangePlace };
