export const DEFAULT_RULES={maxStealsPerGift:0,maxStealsInitiatedPerPlayer:0,maxTimesStolenFromPerPlayer:0,maxStealsPerTurn:2,maxStealsSameGiftPerChain:0,maxOwnershipChangesPerGift:0,giftProtectionTurns:0,minimumGiftHoldTurns:0,maxBonusChainSteals:3,enforcePreviousOwnership:true,enforceChainLimit:true,playerOneBonus:true,allowVoluntaryTrades:true,allowSameGiftMultipleTimesPerChain:true,preventSameVictimTwicePerChain:false};
export const normalizeRules=r=>({...DEFAULT_RULES,...r});
export const cloneGame=g=>JSON.parse(JSON.stringify(g));
export const getPlayer=(g,id)=>g.players.find(p=>p.id===id);
export const getGift=(g,id)=>g.gifts.find(x=>x.id===id);
export const getHeldGift=(g,id)=>g.gifts.find(x=>x.ownerId===id&&x.status==='held');
export const getWrappedGifts=g=>g.gifts.filter(x=>x.status==='wrapped');
export const getOpenedGifts=g=>g.gifts.filter(x=>x.status!=='wrapped');
export const currentActorId=g=>g?.phase==='complete'?null:(g?.responderId||g?.players[g.turnIndex]?.id||null);
export function isForcedToChoose(g){if(!g||!g.rules.enforceChainLimit)return false;const n=g.phase==='bonus'?g.rules.maxBonusChainSteals:g.rules.maxStealsPerTurn;return n>0&&g.chain.steals>=n}
export function createGame(names,labels,rules=DEFAULT_RULES,order='listed'){
 if(!names.length||names.length!==labels.length)throw Error('Enter the same non-zero number of players and gifts.');
 if(new Set(names.map(x=>x.toLowerCase())).size!==names.length)throw Error('Player names must be unique.');
 if(new Set(labels.map(x=>x.toLowerCase())).size!==labels.length)throw Error('Gift labels must be unique.');
 const players=names.map((name,i)=>({id:'p'+(i+1),name,number:i+1,stealsInitiated:0,timesStolenFrom:0,everHeld:[]}));
 if(order==='random')players.sort(()=>Math.random()-.5);players.forEach((p,i)=>p.number=i+1);
 return{version:1,players,gifts:labels.map((label,i)=>({id:'g'+(i+1),label,status:'wrapped',ownerId:null,stealCount:0,ownershipChanges:0,history:[],lastTransferTurn:-99})),rules:normalizeRules(rules),phase:'regular',turnIndex:0,turnNumber:1,responderId:null,chain:{steals:0,giftIds:[],victimIds:[]},totalSteals:0,events:[],bonusReleasedGiftId:null,bonusStarted:false};
}
export function availableStealTargets(g,actorId=currentActorId(g)){
 if(!actorId||isForcedToChoose(g))return[];const actor=getPlayer(g,actorId),r=g.rules;
 return g.gifts.filter(x=>x.status==='held'&&x.ownerId!==actorId&&(!r.enforcePreviousOwnership||!actor.everHeld.includes(x.id))&&(!r.maxStealsPerGift||x.stealCount<r.maxStealsPerGift)&&(!r.maxStealsInitiatedPerPlayer||actor.stealsInitiated<r.maxStealsInitiatedPerPlayer)&&(!r.maxTimesStolenFromPerPlayer||getPlayer(g,x.ownerId).timesStolenFrom<r.maxTimesStolenFromPerPlayer)&&(!r.maxStealsSameGiftPerChain||g.chain.giftIds.filter(id=>id===x.id).length<r.maxStealsSameGiftPerChain)&&(r.allowSameGiftMultipleTimesPerChain||!g.chain.giftIds.includes(x.id))&&(!r.preventSameVictimTwicePerChain||!g.chain.victimIds.includes(x.ownerId))&&(!r.maxOwnershipChangesPerGift||x.ownershipChanges<r.maxOwnershipChangesPerGift)&&(!r.giftProtectionTurns||g.turnNumber-x.lastTransferTurn>r.giftProtectionTurns)&&(!r.minimumGiftHoldTurns||g.turnNumber-x.lastTransferTurn>=r.minimumGiftHoldTurns));
}
export const canStealGift=(g,id,actorId=currentActorId(g))=>availableStealTargets(g,actorId).some(x=>x.id===id);
function log(g,type,actorId,giftId,detail=''){g.events.unshift({type,actorId,giftId,detail,turn:g.turnNumber,time:new Date().toISOString()})}
function advance(g){
 g.responderId=null;g.chain={steals:0,giftIds:[],victimIds:[]};
 if(!getWrappedGifts(g).length){if(g.rules.playerOneBonus&&!g.bonusStarted){g.phase='bonus';g.bonusStarted=true;g.turnIndex=0;g.turnNumber=g.players.length+1}else g.phase='complete'}
 else{g.turnIndex=(g.turnIndex+1)%g.players.length;g.turnNumber++}
}
export function openNewGift(g,id,giftName='',actorId=currentActorId(g)){
 if(g.phase!=='regular'||isForcedToChoose(g))throw Error('Resolve the current steal chain first.');
 const gift=getGift(g,id),actor=getPlayer(g,actorId);
 if(!gift||gift.status!=='wrapped')throw Error('That gift is not available to open.');
 if(getHeldGift(g,actorId))throw Error('You already hold a gift.');
 gift.status='held';gift.ownerId=actorId;gift.displayName=String(giftName||'').trim()||('Gift #'+gift.label.replace(/\\D/g,''));gift.history.push({playerId:actorId,kind:'opened',turn:g.turnNumber});actor.everHeld.push(id);log(g,'opened',actorId,id);advance(g);return g;
}
function transfer(g,gift,actor){
 const previous=getPlayer(g,gift.ownerId);if(previous)previous.timesStolenFrom++;
 gift.ownerId=actor.id;gift.status='held';gift.stealCount++;gift.ownershipChanges++;gift.lastTransferTurn=g.turnNumber;actor.everHeld.push(gift.id);gift.history.push({playerId:actor.id,kind:'stolen',turn:g.turnNumber});
 actor.stealsInitiated++;g.totalSteals++;g.chain.steals++;g.chain.giftIds.push(gift.id);g.chain.victimIds.push(previous?.id);log(g,'stolen',actor.id,gift.id,previous?.name||'');g.responderId=previous?.id||null;
}
export function stealGift(g,id,actorId=currentActorId(g)){
 if(!canStealGift(g,id,actorId))throw Error('That gift cannot be stolen under the current rules.');
 const gift=getGift(g,id),actor=getPlayer(g,actorId);
 if(g.phase==='bonus'&&!g.responderId){const own=getHeldGift(g,actorId);if(!own)throw Error('Player #1 has no gift to release.');own.ownerId=null;own.status='released';g.bonusReleasedGiftId=own.id}
 transfer(g,gift,actor);return g;
}
export function claimReleasedBonusGift(g,actorId=currentActorId(g)){
 if(g.phase!=='bonus'||!g.responderId||!g.bonusReleasedGiftId)throw Error('No released bonus gift is available.');
 if(!isForcedToChoose(g)&&availableStealTargets(g,actorId).length)throw Error('You may steal an eligible gift or continue the chain.');
 const gift=getGift(g,g.bonusReleasedGiftId),actor=getPlayer(g,actorId);gift.status='held';gift.ownerId=actorId;gift.history.push({playerId:actorId,kind:'bonus-claim',turn:g.turnNumber});actor.everHeld.push(gift.id);log(g,'bonus-claim',actorId,gift.id);g.phase='complete';g.responderId=null;return g;
}
export function keepBonusGift(g){if(g.phase!=='bonus'||g.responderId)throw Error('The bonus turn is not available.');log(g,'bonus-kept',g.players[0].id,getHeldGift(g,g.players[0].id)?.id);g.phase='complete';return g}
export function tradeGifts(g,a,b){
 if(g.phase!=='complete'||!g.rules.allowVoluntaryTrades)throw Error('Trades are not available.');
 const ga=getHeldGift(g,a),gb=getHeldGift(g,b);if(!ga||!gb||a===b)throw Error('Choose two different players who each hold a gift.');
 ga.ownerId=b;gb.ownerId=a;ga.ownershipChanges++;gb.ownershipChanges++;ga.history.push({playerId:b,kind:'trade',turn:g.turnNumber});gb.history.push({playerId:a,kind:'trade',turn:g.turnNumber});log(g,'trade',a,ga.id,getPlayer(g,b).name);log(g,'trade',b,gb.id,getPlayer(g,a).name);return g;
}
export function exportGame(g){return JSON.stringify({format:'white-elephant-game',game:g},null,2)}
export function importGame(text){const d=JSON.parse(text),g=d.game||d;if(!Array.isArray(g.players)||!Array.isArray(g.gifts)||!g.rules)throw Error('This file is not a valid White Elephant backup.');return g}
