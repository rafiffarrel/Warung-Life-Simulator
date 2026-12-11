import type { Action } from './actions';
import type { SimResult } from './events';
import type { GameState } from './state';
import { finishAduLaris } from './systems/aduLaris';
import { petCat } from './systems/cat';
import {
  answerCredit,
  askExact,
  bagAdd,
  bagRemove,
  changeAdd,
  changeRemove,
  confirmCheckout,
  sendDigital,
  startCheckout,
} from './systems/checkout';
import {
  depositJar,
  payRent,
  payTuition,
  repayCoop,
  topUpDigital,
  withdrawJar,
} from './systems/bills';
import { claimReward, setOutfit } from './systems/dailyReward';
import { requestSleep, setSahur } from './systems/dayEnd';
import { collectDebt, forgiveDebt } from './systems/debt';
import { castLine, eatFish, resolveCatch, sellFish, stopFishing } from './systems/fishing';
import { placeOrder } from './systems/market';
import { deliverForMission, offerMissions } from './systems/missions';
import { buyMeal, eatFromStock, startRest, stopRest } from './systems/needs';
import { rescuePlayer, setPlayerPosition } from './systems/player';
import { setPrice } from './systems/pricing';
import { buyKiosk, buyUpgrade, levelUp } from './systems/progression';
import {
  enterCounter,
  exchangeMoney,
  leaveCounter,
  sweep,
  toggleOpen,
  unpackBoxes,
} from './systems/shop';
import { finishSideJob } from './systems/sideJobs';
import { chooseReply, giveGift, talkTo } from './systems/social';
import { finishScene, readMessage } from './systems/story';
import { skipTutorial } from './systems/tutorial';
import { joinEvent, liftGoods } from './systems/worldEvents';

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
    case 'player/rescue':
      return rescuePlayer(state);
    case 'cat/pet':
      return petCat(state);
    case 'npc/talk': {
      const talked = talkTo(state, action.npcId);
      if (!talked.events.some((e) => e.type === 'dialogue')) return talked;
      const offered = offerMissions(talked.state, action.npcId);
      return { state: offered.state, events: [...talked.events, ...offered.events] };
    }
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
    case 'checkout/digitalSend':
      return sendDigital(state, action.input);
    case 'money/exchange':
      return exchangeMoney(state, action.at);
    case 'digital/topUp':
      return topUpDigital(state, action.amount);
    case 'level/up':
      return levelUp(state);
    case 'upgrade/buy':
      return buyUpgrade(state, action.upgradeId);
    case 'kiosk/buy':
      return buyKiosk(state);
    case 'rent/pay':
      return payRent(state);
    case 'tuition/pay':
      return payTuition(state);
    case 'coop/repay':
      return repayCoop(state, action.amount);
    case 'jar/deposit':
      return depositJar(state, action.amount);
    case 'jar/withdraw':
      return withdrawJar(state, action.amount);
    case 'story/seen':
      return finishScene(state);
    case 'message/read':
      return readMessage(state, action.id);
    case 'mission/deliver':
      return deliverForMission(state, action.missionId);
    case 'flood/lift':
      return liftGoods(state);
    case 'event/join':
      return joinEvent(state, action.place);
    case 'ramadan/sahur':
      return setSahur(state, action.on);
    case 'sideJob/finish':
      return finishSideJob(state, action.jobId, action.score);
    case 'fishing/cast':
      return castLine(state);
    case 'fishing/resolve':
      return resolveCatch(state, action.success);
    case 'fishing/stop':
      return stopFishing(state);
    case 'fishing/sell':
      return sellFish(state);
    case 'player/eatFish':
      return eatFish(state, action.fishId);
    case 'player/outfit':
      return setOutfit(state, action.outfit);
    case 'reward/claim':
      return claimReward(state, action.realDate);
    case 'aduLaris/finish':
      return finishAduLaris(state, action.served, action.avgStars);
    case 'tutorial/skip':
      return skipTutorial(state);
  }
}
