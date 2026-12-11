import type { Action } from './actions';
import type { SimResult } from './events';
import type { GameState } from './state';
import {
  askExact,
  bagAdd,
  bagRemove,
  changeAdd,
  changeRemove,
  confirmCheckout,
  startCheckout,
} from './systems/checkout';
import { requestSleep } from './systems/dayEnd';
import { placeOrder } from './systems/market';
import { setPlayerPosition } from './systems/player';
import { setPrice } from './systems/pricing';
import { enterCounter, exchangeMoney, leaveCounter, toggleOpen, unpackBoxes } from './systems/shop';

/** Validates and applies one player action. Invalid actions leave the state unchanged. */
export function applyAction(state: GameState, action: Action): SimResult {
  switch (action.type) {
    case 'player/sleep':
      return requestSleep(state);
    case 'player/setPosition':
      return setPlayerPosition(state, action.pos, action.facing);
    case 'shop/toggleOpen':
      return toggleOpen(state);
    case 'shop/setPrice':
      return setPrice(state, action.itemId, action.price);
    case 'market/order':
      return placeOrder(state, action.lines, action.method);
    case 'stock/unpack':
      return unpackBoxes(state);
    case 'counter/enter': {
      const entered = enterCounter(state);
      return { state: startCheckout(entered.state), events: entered.events };
    }
    case 'counter/leave':
      return leaveCounter(state);
    case 'checkout/bagAdd':
      return bagAdd(state, action.itemId, action.qty);
    case 'checkout/bagRemove':
      return bagRemove(state, action.itemId, action.qty);
    case 'checkout/changeAdd':
      return changeAdd(state, action.denom);
    case 'checkout/changeRemove':
      return changeRemove(state, action.denom);
    case 'checkout/askExact':
      return askExact(state);
    case 'checkout/confirm':
      return confirmCheckout(state);
    case 'money/exchange':
      return exchangeMoney(state, action.at);
  }
}
