export const DEFAULT_RULES = {
  maxStealsPerGift:0,maxStealsInitiatedPerPlayer:0,maxTimesStolenFromPerPlayer:0,
  maxStealsPerTurn:2,maxStealsSameGiftPerChain:0,maxOwnershipChangesPerGift:0,
  giftProtectionTurns:0,minimumGiftHoldTurns:0,maxBonusChainSteals:3,
  enforcePreviousOwnership:true,enforceChainLimit:true,playerOneBonus:true,
  allowVoluntaryTrades:true,allowSameGiftMultipleTimesPerChain:false,
  preventSameVictimTwicePerChain:false
};
export function normalizeRules(r={}) { return {...DEFAULT_RULES,...r}; }
export const cloneGame = g => JSON.parse(JSON.stringify(g));
export const getPlayer = (g,id) => g.players.find(p=>p.id===id);
export const getGift = (g,id) => g.gifts.find(x=>x.id===id);
export const getHeldGift = (g,id) => g.gifts.find(x=>x.ownerId===id && x.status==='held');
export const getWrappedGifts = g => g.gifts.filter(x=>x.status==='wrapped');
export const getOpenedGifts = g => g.gifts.filter(x=>x.status!=='wrapped');
export function currentActorId(g) { return g?.phase==='complete'?null:(g?.responderId || g?.players[g.turnIndex]?.id || null); }
export function isForcedToChoose(g) {
  if (!g || !g.rules.enforceChainLimit) return false;
  const limit=g.phase==='bonus'?g.rules.maxBonusChainSteals:g.rules.maxStealsPerTurn;
  return limit>0 && g.chain.steals>=limit;
}
export function createGame(names,labels,rules=DEFAULT_RULES,order='listed') {
  if (!names.length || names.length!==labels.length) throw new Error('Enter the same non-zero number of players and gifts.');
  if (new Set(names.map(x=>x.toLowerCase())).size!==names.length) throw new Error('Player names must be unique.');
  if (new Set(labels.map(x=>x.toLowerCase())).size!==labels.length) throw new Error('Gift labels must be unique.');
  const players=names.map((name,i)=>({id:'p'+(i+1),name,number:i+1,stealsInitiated:0,timesStolenFrom:0,everHeld:[]}));
  if(order==='random') players.sort(()=>Math.random()-.5);
  players.forEach((p,i)=>p.number=i+1);
  return {version:1,players,gifts:labels.map((label,i)=>({id:'g'+(i+1),label,status:'wrapped',ownerId:null,stealCount:0,ownershipChanges:0,history:[],lastTransferTurn:-99})),rules:normalizeRules(rules),phase:'regular',turnIndex:0,turnNumber:1,responderId:null,chain:{steals:0,giftIds:[],victimIds:[]},totalSteals:0,events:[],bonusReleasedGiftId:null,bonusStarted:false};
}
export function availableStealTargets(g,actorId=currentActorId(g)) {
  if(!actorId || isForcedToChoose(g)) return [];
  const actor=getPlayer(g,actorId),r=g.rules;
  return g.gifts.filter(x=>x.status==='held' && x.ownerId!==actorId &&
    (!r.enforcePreviousOwnership || !actor.everHeld.includes(x.id)) &&
    (!r.maxStealsPerGift || x.stealCount<r.maxStealsPerGift) &&
    (!r.maxStealsInitiatedPerPlayer || actor.stealsInitiated<r.maxStealsInitiatedPerPlayer) &&
    (!r.maxTimesStolenFromPerPlayer || getPlayer(g,x.ownerId).timesStolenFrom<r.maxTimesStolenFromPerPlayer) &&
    (!r.maxStealsSameGiftPerChain || g.chain.giftIds.filter(id=>id===x.id).length<r.maxStealsSameGiftPerChain) &&
    (r.allowSameGiftMultipleTimesPerChain || !g.chain.giftIds.includes(x.id)) &&
    (!r.preventSameVictimTwicePerChain || !g.chain.victimIds.includes(x.ownerId)) &&
    (!r.maxOwnershipChangesPerGift || x.ownershipChanges<r.maxOwnershipChangesPerGift) &&
    (!r.giftProtectionTurns || g.turnNumber-x.lastTransferTurn>r.giftProtectionTurns) &&
    (!r.minimumGiftHoldTurns || g.turnNumber-x.lastTransferTurn>=r.minimumGiftHoldTurns)
  );
}
export function canStealGift(g,giftId,actorId=currentActorId(g)) { return availableStealTargets(g,actorId).some(x=>x.id===giftId); }
function event(g,type,actorId,giftId,detail='') { g.events.unshift({type,actorId,giftId,detail,turn:g.turnNumber,time:new Date().toISOString()}); }
function transfer(g,gift,newOwner,actor,kind) {
  const previous=getPlayer(g,gift.ownerId);
  if(previous) previous.timesStolenFrom++;
  gift.ownerId=newOwner.id;gift.status='held';gift.stealCount++;gift.ownershipChanges++;gift.lastTransferTurn=g.turnNumber;
  newOwner.everHeld.push(gift.id);
  gift.history.push({playerId:newOwner.id,kind,turn:g.turnNumber});
  actor.stealsInitiated++;g.totalSteals++;
  g.chain.steals++;g.chain.giftIds.push(gift.id);g.chain.victimIds.push(previous?.id);
  event(g,kind,actor.id,gift.id,previous?.name||'');
  g.responderId=previous?.id||null;
}
export function openNewGift(g,giftId,actorId=currentActorId(g)) {
  if(g.phase!=='regular' || g.responderId || isForcedToChoose(g)) throw new Error('You must resolve the current steal chain first.');
  if(getHeldGift(g,actorId)) throw new Error('You already hold a gift.');
  const gift=getGift(g,giftId),actor=getPlayer(g,actorId);
  if(!gift || gift.status!=='wrapped') throw new Error('That gift is not available to open.');
  gift.status='held';gift.ownerId=actorId;gift.history.push({playerId:actorId,kind:'opened',turn:g.turnNumber});actor.everHeld.push(giftId);
  event(g,'opened',actorId,giftId);
  advance(g);return g;
}
function advance(g) {
  g.responderId=null;g.chain={steals:0,giftIds:[],victimIds:[]};
  if(getWrappedGifts(g).length===0) {
    if(g.rules.playerOneBonus && !g.bonusStarted) {g.phase='bonus';g.bonusStarted=true;g.turnIndex=0;g.turnNumber=g.players.length+1;}
    else g.phase='complete';
  } else {g.turnIndex++;g.turnNumber++;if(g.turnIndex>=g.players.length) g.turnIndex=0;}
}
export function stealGift(g,giftId,actorId=currentActorId(g)) {
  if(!canStealGift(g,giftId,actorId)) throw new Error('That gift cannot be stolen under the current rules.');
  const gift=getGift(g,giftId),actor=getPlayer(g,actorId);
  if(g.phase==='bonus' && !g.responderId) {
    const own=getHeldGift(g,actorId);
    if(!own) throw new Error('Player #1 has no gift to release.');
    own.ownerId=null;own.status='released';g.bonusReleasedGiftId=own.id;
  }
  transfer(g,gift,actor,actor,'stolen');return g;
}
export function claimReleasedBonusGift(g,actorId=currentActorId(g)) {
  if(g.phase!=='bonus'||!g.responderId||!g.bonusReleasedGiftId) throw new Error('No released bonus gift is available.');
  if(!isForcedToChoose(g) && availableStealTargets(g,actorId).length) throw new Error('You may steal an eligible gift or continue the chain.');
  const gift=getGift(g,g.bonusReleasedGiftId),actor=getPlayer(g,actorId);
  gift.status='held';gift.ownerId=actorId;gift.history.push({playerId:actorId,kind:'bonus-claim',turn:g.turnNumber});actor.everHeld.push(gift.id);
  event(g,'bonus-claim',actorId,gift.id);g.phase='complete';g.responderId=null;return g;
}
export function keepBonusGift(g) {
  if(g.phase!=='bonus'||g.responderId) throw new Error('The bonus turn is not available.');
  event(g,'bonus-kept',g.players[0].id,getHeldGift(g,g.players[0].id)?.id);
  g.phase='complete';return g;
}
export function tradeGifts(g,a,b) {
  if(g.phase!=='complete'||!g.rules.allowVoluntaryTrades) throw new Error('Trades are not available.');
  const ga=getHeldGift(g,a),gb=getHeldGift(g,b);if(!ga||!gb||a===b) throw new Error('Choose two different players who each hold a gift.');
  ga.ownerId=b;gb.ownerId=a;ga.ownershipChanges++;gb.ownershipChanges++;
  ga.history.push({playerId:b,kind:'trade',turn:g.turnNumber});gb.history.push({playerId:a,kind:'trade',turn:g.turnNumber});
  event(g,'trade',a,ga.id,playerName(g,b));event(g,'trade',b,gb.id,playerName(g,a));return g;
}
function playerName(g,id){return getPlayer(g,id)?.name||'';}
export function exportGame(g) { return JSON.stringify({format:'white-elephant-game',game:g},null,2); }
export function importGame(text) {
  const data=JSON.parse(text),g=data.game||data;
  if(!Array.isArray(g.players)||!Array.isArray(g.gifts)||!g.rules) throw new Error('This file is not a valid White Elephant backup.');
  return g;
}
