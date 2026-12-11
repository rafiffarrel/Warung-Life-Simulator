import type { Action } from './actions';
import type { SimResult } from './events';
import type { GameState } from './state';
import { petCat } from './systems/cat';
import {
  answerCredit,
  askExact,
  bagAdd,
  bagRemove,
  changeAdd,
  changeRemove,
  confirmCheckout,
  startCheckout,
} from './systems/checkout';
import { requestSleep } from './systems/dayEnd';
import { collectDebt, forgiveDebt } from './systems/debt';
import { placeOrder } from './systems/market';
import { buyMeal, eatFromStock, startRest, stopRest } from './systems/needs';
import { setPlayerPosition } from './systems/player';
import { setPrice } from './systems/pricing';
import {
  enterCounter,
  exchangeMoney,
  leaveCounter,
  sweep,
  toggleOpen,
  unpackBoxes,
} from './systems/shop';
import { chooseReply, giveGift, talkTo } from './systems/social';

/** Validates and applies one player action. Invalid actions leave the state unchanged. */
export function applyAction(state: GameState, action: Action): SimResult {
  switch (action.type) {
    case 'player/sleep':
      return requestSleep(state);
    case 'player/setPosition':
      return setPlayerPosition(state, action.pos, action.facing);
    case 'player/eat':
      return eatFromStock(state, action.itemId);
    case 'player/buyMeal':
      return buyMeal(state);
    case 'player/rest':
      return startRest(state);
    case 'player/wake':
      return stopRest(state);
    case 'cat/pet':
      return petCat(state);
    case 'npc/talk':
      return talkTo(state, action.npcId);
    case 'npc/choose':
      return chooseReply(state, action.npcId, action.choice);
    case 'npc/gift':
      return giveGift(state, action.npcId, action.itemId);
    case 'debt/collect':
      return collectDebt(state, action.npcId, action.tone);
    case 'debt/forgive':
      return forgiveDebt(state, action.debtId);
    case 'shop/toggleOpen':
      return toggleOpen(state);
    case 'shop/setPrice':
      return setPrice(state, action.itemId, action.price);
    case 'market/order':
      return placeOrder(state, action.lines, action.method);
    case 'stock/unpack':
      return unpackBoxes(state);
    case 'shop/sweep':
      return sweep(state);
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
    case 'checkout/credit':
      return answerCredit(state, action.accept);
    case 'checkout/confirm':
      return confirmCheckout(state);
    case 'money/exchange':
      return exchangeMoney(state, action.at);
  }
}
