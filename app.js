import * as E from './game-engine.js';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const key='white-elephant-game-v4';
const previousKey='white-elephant-game-v3';
let game=null,rules={...E.DEFAULT_RULES},undo=[],selected=null,order='listed',pendingGiftId=null;
const defs=[
['maxStealsPerGift','Steals allowed per gift',0,10,'steals','0 = unlimited'],
['maxStealsInitiatedPerPlayer','Steals initiated per player',0,10,'steals','0 = unlimited'],
['maxTimesStolenFromPerPlayer','Times a player may be stolen from',0,10,'times','0 = unlimited'],
['maxStealsPerTurn','Maximum steals in one chain',1,10,'steals','Default 2 follows Rule 7'],
['maxStealsSameGiftPerChain','Same gift steals in one chain',0,5,'times','0 = unlimited'],
['maxOwnershipChangesPerGift','Ownership changes per gift',0,15,'changes','0 = unlimited'],
['giftProtectionTurns','Gift protection after a transfer',0,10,'turns','0 = no protection'],
['minimumGiftHoldTurns','Minimum turns held before stealing',0,10,'turns','0 = no minimum'],
['maxBonusChainSteals','Steals in Player #1 bonus chain',1,10,'steals','Maximum final chain length']
];
const switches=[
['enforcePreviousOwnership','Enforce previous ownership restriction','A player cannot steal a gift they have possessed before.'],
['enforceChainLimit','Enforce chain limit (Rule 7)','Require a new gift when the chain limit is reached.'],
['playerOneBonus','Player #1 final bonus turn','Player #1 gets one final choice after all gifts are opened.'],
['allowVoluntaryTrades','Allow voluntary trades after the bonus','Enable trades after the game is complete.'],
['allowSameGiftMultipleTimesPerChain','Allow same gift to be stolen repeatedly in a chain','Overrides the same-gift chain slider.'],
['preventSameVictimTwicePerChain','Prevent the same player being targeted twice in one chain','A player cannot be targeted twice in the same chain.']
];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const name=id=>game?.players.find(p=>p.id===id)?.name||'—';
const gift=id=>game?.gifts.find(g=>g.id===id);
const displayGift=g=>g?.displayName||'Not yet revealed';
const held=id=>game?.gifts.find(g=>g.ownerId===id&&g.status==='held');
const actor=()=>E.currentActorId(game);
function toast(s){const t=$('#toast');t.textContent=s;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2600)}
function save(){localStorage.setItem(key,JSON.stringify({game,rules,undo}));$('#save-status').textContent='Saved on this device'}
function snapshot(){undo.push(JSON.stringify(game));if(undo.length>50)undo.shift()}
function setTab(tab){$$('.tab-button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));$$('.view').forEach(v=>v.classList.toggle('active',v.id==='view-'+tab));if(tab==='game')render();if(tab==='history')history();save()}
function buildRules(){
 let group='';$('#rule-sliders').innerHTML=defs.map(([k,t,min,max,unit,help])=>{const g=k==='maxBonusChainSteals'?'FINAL BONUS':(k==='giftProtectionTurns'||k==='minimumGiftHoldTurns')?'PROTECTION & TIMING':'STEAL LIMITS';let h=g!==group?'<div class="rule-category">'+g+'</div>':'';group=g;return h+`<div class="rule-control"><div class="rule-control-head"><div><label for="r-${k}">${t}</label><p>${help}</p></div><output id="o-${k}">${rules[k]===0?'Off':rules[k]+' '+unit}</output></div><input id="r-${k}" type="range" min="${min}" max="${max}" value="${rules[k]}" data-rule="${k}"><div class="range-ends"><span>${min}</span><span>${max}</span></div></div>`}).join('');
 $('#rule-switches').innerHTML=switches.map(([k,t,h])=>`<label class="switch-row"><span><b>${t}</b><small>${h}</small></span><input type="checkbox" data-switch="${k}" ${rules[k]?'checked':''}><span class="switch-ui"></span></label>`).join('');
 $$('[data-rule]').forEach(i=>i.oninput=()=>{rules[i.dataset.rule]=+i.value;let d=defs.find(x=>x[0]===i.dataset.rule);$('#o-'+d[0]).textContent=+i.value===0?'Off':i.value+' '+d[4];save()});
 $$('[data-switch]').forEach(i=>i.onchange=()=>{rules[i.dataset.switch]=i.checked;save()});
}
function lines(id){return $(id).value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)}
function counts(){let p=lines('#players-input').length;$('#players-count').textContent=p+' players';$('#gifts-count').textContent=p+' gifts';$('#setup-count-warning').classList.add('hidden');$('#order-summary').textContent=lines('#players-input').map((n,i)=>(i+1)+'. '+n).join(' · ')||'Add players to preview the order.';$('#gift-pool-preview').innerHTML=Array.from({length:p},(_,i)=>'<span class="pool-number">#'+(i+1)+'</span>').join('')||'<span class="muted">Gift numbers will appear here.</span>'}
function start(){try{let players=lines('#players-input');game=E.createGame(players,players.map((_,i)=>'Gift #'+(i+1)),rules,order);game.gifts.forEach(g=>g.displayName=null);undo=[];selected=null;render();setTab('game');toast('Game started. Player #1 is up.')}catch(e){$('#setup-error').textContent=e.message;$('#setup-error').classList.remove('hidden')}}
function showGiftNameEntry(){pendingGiftId=$('#open-gift-select').value;if(!pendingGiftId)return;$('#gift-name-entry').classList.remove('hidden');$('#gift-name-input').value='';$('#gift-name-input').focus()}
function confirmOpenGift(){const label=$('#gift-name-input').value.trim();if(!label){toast('Enter the revealed gift name first.');return}const id=pendingGiftId;act(()=>E.openNewGift(game,id,label));pendingGiftId=null;$('#gift-name-entry').classList.add('hidden')}
function render(){
 if(!game)return;
 const a=actor(),p=game.players.find(x=>x.id===a),forced=E.isForcedToChoose(game),targets=E.availableStealTargets(game,a),wrapped=E.getWrappedGifts(game),opened=E.getOpenedGifts(game).length,bonus=game.phase==='bonus',done=game.phase==='complete';
 $('#game-progress-label').textContent=wrapped.length+' gifts remaining in pool · '+opened+' revealed';$('#game-progress-percent').textContent=Math.round(opened/game.gifts.length*100)+'%';$('#game-progress-bar').style.width=(opened/game.gifts.length*100)+'%';
 $('#turn-eyebrow').textContent=done?'GAME COMPLETE':bonus?'FINAL BONUS':game.responderId?'STEAL CHAIN':'TURN '+game.turnNumber+' OF '+game.players.length;
 $('#turn-title').textContent=done?'All gifts have been assigned':p?(game.responderId?p.name+' has been stolen from':p.name+' is up'):'Waiting for a player';
 $('#turn-description').textContent=done?'The exchange is complete.':forced?'Chain limit reached: take a new gift.':game.responderId?'Choose an eligible gift to steal, or take a new gift if one remains.':bonus?'Player #1 may keep their gift or start one final steal chain.':'Choose a numbered gift from the pool or steal an opened gift.';
 $('#turn-number').textContent=bonus?'★':done?'✓':'#'+game.turnNumber;$('#turn-number-label').textContent=bonus?'BONUS':done?'DONE':'TURN';
 $('#turn-player-avatar').textContent=p?.name?.[0]?.toUpperCase()||'—';$('#turn-player-name').textContent=p?.name||'No active player';$('#turn-player-detail').textContent=game.responderId?'Responding to a steal':bonus?'Player #1 final turn':'Scheduled player';
 $('#chain-chip').textContent=game.chain.steals+' steals in this chain';$('#chain-chip').classList.toggle('hidden',!game.chain.steals);$('#forced-chip').classList.toggle('hidden',!forced);
 const mayOpen=!done&&!bonus&&wrapped.length>0;
 $('#new-gift-action').classList.toggle('hidden',!mayOpen);
 $('#open-gift-select').innerHTML=wrapped.map(g=>`<option value="${g.id}">${esc(g.label)}</option>`).join('');
 $('#steal-action-wrap').classList.toggle('hidden',!(!done&&targets.length));
 $('#steal-target-select').innerHTML=targets.map(g=>`<option value="${g.id}">${esc(g.label)} — ${esc(displayGift(g))} — held by ${esc(name(g.ownerId))}</option>`).join('');
 if(!targets.some(g=>g.id===selected))selected=targets[0]?.id||null;
 if(selected)$('#steal-target-select').value=selected;
 $('#steal-action').classList.toggle('hidden',!(!done&&targets.length));$('#steal-action').disabled=!selected;
 $('#selected-target-name').textContent=selected?gift(selected).label+' · '+displayGift(gift(selected))+' · '+name(gift(selected).ownerId):'No eligible gifts available';
 $('#keep-bonus-action').classList.toggle('hidden',!(bonus&&!game.responderId));
 $('#claim-released-action').classList.toggle('hidden',!(bonus&&game.responderId&&game.bonusReleasedGiftId&&(forced||targets.length===0)));
 $('#current-action-note').textContent=done?'No further actions are available.':forced?'A new gift is required by the chain limit.':game.responderId?'The player who lost their gift now takes over this turn.':bonus?'Keep your gift or begin the final steal chain.':'Choose an action to continue.';
 $('#action-rule-note').textContent='Every steal is checked against the rules, including previous ownership and gift limits.';
 $('#gift-board').innerHTML=game.gifts.map(g=>{let target=targets.some(t=>t.id===g.id);return `<button class="gift-card ${g.status} ${selected===g.id?'selected':''} ${target?'eligible':''}" data-gift="${g.id}" ${g.status==='wrapped'?'disabled':''}><div class="gift-card-top"><b>${esc(g.label)}</b><span class="gift-state">${g.status==='wrapped'?'IN POOL':g.status==='released'?'RELEASED':'OPEN'}</span></div><div class="gift-revealed-name">${g.status==='wrapped'?'Waiting to be unwrapped':esc(displayGift(g))}</div><div class="gift-card-bottom">${g.status==='wrapped'?'Unopened':g.status==='released'?'Bonus replacement':'Held by '+esc(name(g.ownerId))} · ${g.stealCount} steals</div></button>`}).join('');
 $$('[data-gift]').forEach(b=>b.onclick=()=>{let g=gift(b.dataset.gift);if(targets.some(t=>t.id===g.id)){selected=selected===g.id?null:g.id;$('#steal-target-select').value=selected||'';render()}else if(g.status==='wrapped'){$('#open-gift-select').value=g.id;showGiftNameEntry()}else toast('That gift is not eligible under the current rules.')});
 $('#player-board').innerHTML=game.players.map(x=>`<div class="player-row"><span class="player-number">${x.number}</span><div class="player-row-main"><b>${esc(x.name)}</b><small>${held(x.id)?esc(held(x.id).label)+' · '+esc(displayGift(held(x.id))):'No gift yet'}</small></div><div class="player-mini-stats"><span>${x.stealsInitiated} steals</span><span>${x.timesStolenFrom} times stolen from</span></div></div>`).join('');
 $('#stat-opened').textContent=opened+'/'+game.gifts.length;$('#stat-steals').textContent=game.totalSteals;$('#stat-chain').textContent=game.chain.steals+' current chain';$('#undo-button').disabled=!undo.length;
 $('#game-complete-banner').classList.toggle('hidden',!done);$('#game-complete-banner').textContent=done?'Game complete — every player has a gift.':'';$('#trade-panel').classList.toggle('hidden',!(done&&game.rules.allowVoluntaryTrades));
 if(done)tradeOptions();save();
}
function act(fn){try{snapshot();fn();selected=null;pendingGiftId=null;render()}catch(e){undo.pop();toast(e.message)}}
function tradeOptions(){let opts=game.players.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('');['#trade-player-a','#trade-player-a-history'].forEach(s=>$(s).innerHTML=opts);['#trade-player-b','#trade-player-b-history'].forEach(s=>$(s).innerHTML=opts)}
function history(){if(!game){$('#history-events').textContent='No game yet.';return}
 $('#history-events').innerHTML=game.events.map(e=>`<div class="history-event"><b>${esc(e.type.replaceAll('-',' '))}</b><span>${esc(name(e.actorId))} · ${esc(gift(e.giftId)?.label||'')} ${gift(e.giftId)?.displayName?'· '+esc(displayGift(gift(e.giftId))):''} ${e.detail?'· '+esc(e.detail):''}</span></div>`).join('')||'No activity yet.';
 $('#history-ledger').innerHTML=game.gifts.map(g=>`<div class="ledger-row"><b>${esc(g.label)} · ${esc(displayGift(g))}</b><span>${g.status==='wrapped'?'In gift pool':g.status==='released'?'Released':esc(name(g.ownerId))}</span><small>${g.history.map(h=>esc(name(h.playerId))).join(' → ')||'Not yet opened'}</small></div>`).join('');
 $('#history-stats').innerHTML=game.players.map(p=>`<div class="player-row"><b>${esc(p.name)}</b><span>${p.stealsInitiated} steals · ${p.timesStolenFrom} times stolen from</span></div>`).join('');if(game.phase==='complete'&&game.rules.allowVoluntaryTrades)tradeOptions();
}
function doTrade(a,b){act(()=>E.tradeGifts(game,a,b));history()}
function exportBackup(){if(!game)return toast('No game to export.');let blob=new Blob([E.exportGame(game)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='white-elephant-game.json';a.click();URL.revokeObjectURL(url)}
function importBackup(file){let reader=new FileReader();reader.onload=()=>{try{game=E.importGame(reader.result);game.gifts.forEach((g,i)=>{if(!g.label)g.label='Gift #'+(i+1);if(g.displayName===undefined)g.displayName=g.history?.length?g.label:null});undo=[];render();setTab('game');toast('Game imported.')}catch(e){toast(e.message)}};reader.readAsText(file)}
function toggleTV(on){document.body.classList.toggle('tv-mode',on);$('#tv-mode-button').textContent=on?'Exit TV mode':'TV mode';$('#tv-exit-button').classList.toggle('hidden',!on);$('#tv-mode-indicator').classList.toggle('hidden',!on);if(on){setTab('game');if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{});}else if(document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen().catch(()=>{});}
$('#players-input').value='';$('#gifts-input')?.remove();
try{let s=JSON.parse(localStorage.getItem(key)||localStorage.getItem(previousKey)||'null');if(s){game=s.game;rules={...E.DEFAULT_RULES,...s.rules};undo=s.undo||[];if(game)$('#players-input').value=game.players.map(p=>p.name).join('\n')}}catch{}
buildRules();counts();$('#players-input').oninput=counts;
$('#order-select').onchange=e=>{order=e.target.value;counts()};
$('#load-example').onclick=()=>{$('#players-input').value='Alex\nBlake\nCasey\nDevon\nEmerson\nFinley';counts()};
$('#start-game').onclick=start;$('#reset-rules').onclick=()=>{rules={...E.DEFAULT_RULES};buildRules();save()};
$$('.tab-button').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
$('#open-gift-button').onclick=showGiftNameEntry;$('#confirm-open-gift').onclick=confirmOpenGift;$('#cancel-open-gift').onclick=()=>{$('#gift-name-entry').classList.add('hidden');pendingGiftId=null};
$('#gift-name-input').onkeydown=e=>{if(e.key==='Enter')confirmOpenGift()};
$('#steal-target-select').onchange=e=>{selected=e.target.value;$('#selected-target-name').textContent=selected?gift(selected).label+' · '+displayGift(gift(selected))+' · '+name(gift(selected).ownerId):'No eligible gifts available';$('#steal-action').disabled=!selected};
$('#steal-action').onclick=()=>act(()=>E.stealGift(game,selected));
$('#keep-bonus-action').onclick=()=>act(()=>E.keepBonusGift(game));$('#claim-released-action').onclick=()=>act(()=>E.claimReleasedBonusGift(game));
$('#undo-button').onclick=()=>{if(undo.length){game=JSON.parse(undo.pop());selected=null;render();toast('Last action undone.')}};
$('#export-game-button').onclick=$('#export-history-button').onclick=exportBackup;
$('#import-button').onclick=$('#import-button-history').onclick=()=>$('#import-file').click();
$('#import-file').onchange=e=>{if(e.target.files[0])importBackup(e.target.files[0]);e.target.value=''};
$('#open-setup-from-game').onclick=()=>setTab('setup');$('#go-game-from-history').onclick=()=>setTab('game');
$('#reset-game-button').onclick=()=>{if(confirm('Clear the current game and start over?')){game=null;undo=[];localStorage.removeItem(key);setTab('setup');toast('Game cleared.')}};
$('#trade-button').onclick=()=>doTrade($('#trade-player-a').value,$('#trade-player-b').value);$('#trade-button-history').onclick=()=>doTrade($('#trade-player-a-history').value,$('#trade-player-b-history').value);
$('#tv-mode-button').onclick=()=>toggleTV(!document.body.classList.contains('tv-mode'));$('#tv-exit-button').onclick=$('#tv-exit-floating').onclick=()=>toggleTV(false);
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js').catch(()=>{}));
if(game){$('#players-input').value=game.players.map(p=>p.name).join('\n');render();setTab('game')}else setTab('setup');
