'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const A='../app/src/main/assets/',load=n=>require(A+n),D=load('tcg-classic-battle-data'),T=load('tcg-classic-tournaments'),B=load('tcg-classic-tournament-battle'),C=load('tcgp-battle-core'),AI=load('tcgp-battle-ai'),U=load('tcgp-battle-ui');
const DB=load('tcg-classic-deck-builder');
const fixture=require('../docs/CLASSIC_RANDOM_CHALLENGES_v0.69.1214ew.json').results[0];
const rows=D.CARDS.filter(c=>c.setId==='base1'&&c.battleEnabled&&c.deckEligible&&!c.basicEnergy).map(c=>({gameplayId:c.id,quantity:4}));
const input={id:'fg-cup',name:'Base Set Cup',seed:fixture.seed,ruleset:fixture.ruleset,player:fixture.witness,ownedRows:rows,opponentType:fixture.types[0]||fixture.witness.energyTypes[0]};
function cardIds(s){return [...s.deck,...s.hand,...s.prizes].map(r=>r.cardId).sort();}
function browser(real={tcgpBattle:{decks:[]},tcgClassicBattle:{decks:[],opponentSets:['base1']},profile:{coins:100},cards:{}}){
 const noop=()=>{},listeners={},elements={};for(const id of ['tcgpBattleEntry','tcgpBattleContent','tcgpBattleView','tcgpBattleBack','tcgpBattleInfo','tcgpBattleHelp','packHome','packStage'])elements[id]={innerHTML:'',hidden:false,addEventListener:(type,fn)=>{if(id==='tcgpBattleContent')listeners[type]=fn;},querySelector:()=>null,querySelectorAll:()=>[],classList:{add:noop,remove:noop}};
 const document={readyState:'complete',body:{classList:{add:noop,remove:noop}},getElementById:id=>elements[id]||null,addEventListener:noop};
 let ticket;
 let disk=JSON.parse(JSON.stringify(real)),failSave=false,confirmed=true;const messages=[];const context={document,state:real,console,Date,Math:Object.assign(Object.create(Math),{random:()=>17/0x100000000}),Set,Map,WeakMap,Array,Object,Number,String,JSON,RegExp,Promise,setTimeout:()=>1,clearTimeout:noop,addEventListener:noop,confirm:()=>confirmed,
 LuckyDexTCGPBattleLayout:load('tcgp-battle-layout'),LuckyDexTCGPBattleData:load('tcgp-battle-data'),LuckyDexTCGPBattleDecks:load('tcgp-battle-decks'),LuckyDexTCGPBattleCore:C,LuckyDexTCGPBattleAI:AI,LuckyDexTCGPBattleSolo:load('tcgp-battle-solo'),LuckyDexTCGPBattleProgress:load('tcgp-battle-progress'),LuckyDexTCGPDeckWorkspace:load('tcgp-deck-workspace'),LuckyDexClassicTCGDecks:load('tcg-classic-decks'),LuckyDexClassicTCGOpponents:load('tcg-classic-opponents'),LuckyDexClassicSetPicker:load('tcg-classic-set-picker'),LuckyDexClassicTCGBattleData:D,LuckyDexTCGPBattleEffects:load('tcgp-battle-effects'),LuckyDexTCGTestLabDecks:load('tcg-test-lab-decks'),LuckyDexClassicTCGDeckBuilder:DB,LuckyDexClassicTCGTournaments:T,LuckyDexClassicTCGRulesets:load('tcg-classic-rulesets'),LuckyDexClassicTournamentBattle:{...B,begin:(...args)=>(ticket=B.begin(...args))},LuckyDexTCGPBattlePlanning:load('tcgp-battle-planning'),LuckyDexTCGPDeckEditor:{close:noop},LuckyDexClassicTCGDeckEditor:{close:noop},showToast:msg=>messages.push(msg),save:()=>{if(failSave)return false;disk=JSON.parse(JSON.stringify(real));return true;}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,A,'tcgp-battle-ui.js'),'utf8'),context);
 const click=(action,id)=>{const btn={dataset:{tcgpAction:action,id},closest:s=>s==='[data-tcgp-action]'?btn:null};return listeners.click({target:btn});};
 const ui=context.LuckyDexTCGPBattleUI;ui.open();click('format-classic');const normalHtml=elements.tcgpBattleContent.innerHTML;
 return {ui,real,click,normalHtml,confirm:v=>{confirmed=v;},html:()=>elements.tcgpBattleContent.innerHTML,ticket:()=>ticket,disk:()=>structuredClone(disk),fail:value=>{failSave=value;},messages};
}
const R=load('tcg-classic-rulesets'),L=load('tcg-test-lab-decks');
const savedDeck={id:'owned-test',name:'Grass <test>',cards:fixture.witness.cards,energyTypes:fixture.witness.energyTypes,energyMode:'generated'};
function saved(){return {tcgpBattle:{decks:[]},tcgClassicBattle:{decks:[],opponentSets:['base1']},profile:{coins:100},cards:{},[L.SAVE_KEY]:{schema:2,pocket:{decks:[]},classic:{decks:[savedDeck,{...savedDeck,id:'bad',name:'Incomplete',cards:savedDeck.cards.slice(0,2)}],activeDeckId:savedDeck.id,opponent:{opponentSets:['base1']},rulePresets:[{schema:1,id:'custom-1',name:'Custom <cup>',ruleset:fixture.ruleset}]}}};}


function ownedSave(){
 const r=saved(),counts={};for(const id of savedDeck.cards)counts[id]=(counts[id]||0)+1;
 for(const [id,count] of Object.entries(counts)){const c=D.cardById(id),n=id.split('-').at(-1);r.cards[id]={id:'BS-'+n,name:c.name,source:'tcg',setId:'library:BS',setName:'Base Set',setTotal:102,localId:n,count,_librarySetKey:'BS',_libraryCanonicalId:'BS-'+n};}
 r.tcgClassicBattle={decks:[structuredClone(savedDeck)],activeDeckId:savedDeck.id,opponentSets:['base1'],rulePresets:[{schema:1,id:'custom-2',name:'Owned challenge',ruleset:fixture.ruleset}]};return r;
}
function preview(x){x.click('classic-cup-preset','custom-2');x.click('classic-cup-type',input.opponentType);x.click('classic-cup-preview');assert.match(x.html(),/ROSTER READY/);}
function play(b,active='player'){
 let turn=-1,count=0,sideBefore=null,steps=0;
 while(b.phase!=='finished'&&steps++<4000){
  const side=b.phase==='setup'?b.setupSide:b.phase==='promote'?b.promotionSide:b.phase==='effectChoice'?b.choiceSide:b.activeSide;
  const menu=C.legalActions(b,side);assert.ok(menu.length,`${b.phase} ${side}`);
  if(b.turnNumber!==turn||side!==sideBefore){count=0;turn=b.turnNumber;sideBefore=side;}
  let a;
  if(b.phase==='setup')a=menu.find(x=>x.type==='setupReady')||menu[0];
  else if(side===active)a=AI.chooseAction(b,side,'Intermediate',count);
  else if(b.phase==='battle')a=menu.find(x=>x.type==='endTurn');
  a??=menu.find(x=>x.type==='endTurn')||menu[0];C.applyAction(b,side,a);count++;
 }
 assert.equal(b.phase,'finished',`steps ${steps}`);return {winner:b.winner,reason:b.reason,turns:b.turnNumber,steps};
}

// Reward tests use the real tournament checkpoint and the existing browser harness.
const newCup=(id,formatId='classic')=>{const r=T.create({...input,id,formatId});assert.ok(r.ok,JSON.stringify(r));return r.state;};
const key=T.OWNED_SAVE_KEY;
function settle(save,state,winner,scope=key){const a=T.startRound(state,rows);T.checkpoint(save,a.state,scope);const next=T.recordResult(a.state,{matchId:a.match.matchId,winner});T.checkpoint(save,next,scope);return next;}
function champion(save,state,scope=key){while(T.view(state).status==='ready')state=settle(save,state,'player',scope);assert.equal(T.view(state).status,'champion');return state;}
test('owned payouts vary by tier, final round and first format clear; identical checkpoints cannot pay twice',()=>{
 const save={profile:{coins:100,dust:7,rank:2}};let s=newCup('reward-first');
 s=settle(save,s,'player');assert.equal(save.profile.coins,125);assert.equal(save.profile.dust,12);
 const before=structuredClone(save);T.checkpoint(save,s,key);assert.deepEqual(save,before);
 s=champion(save,s);assert.equal(save.profile.coins,1055);assert.equal(save.profile.dust,187);assert.equal(save.profile.rank,2);assert.equal(save[key].payouts.length,4);
 const last=T.rewardForResult(save,s,s.events.at(-1).matchId,key);assert.deepEqual(last,{matchId:s.events.at(-1).matchId,tier:'Expert',coins:830,dust:150,champion:true,firstFormat:true});
 const restored=T.recover(structuredClone(save),rows,key);assert.ok(restored.ok,restored.error);T.checkpoint(save,restored.state,key);assert.equal(save.profile.coins,1055);
 const second=champion(save,newCup('reward-repeat'));assert.equal(save.profile.coins,1760);assert.equal(save.profile.dust,317);assert.equal(T.rewardForResult(save,second,second.events.at(-1).matchId,key).firstFormat,false);
 assert.equal(T.historySummary(save,key).championships,2);
});
test('Test Lab, draws, interrupts, defeats, abandonment and stale checkpoints never award additional currency',()=>{
 const save={profile:{coins:100,dust:7}};let s=newCup('lab');champion(save,s,T.TEST_SAVE_KEY);assert.deepEqual(save.profile,{coins:100,dust:7});assert.equal(save[T.TEST_SAVE_KEY].payouts,undefined);
 s=newCup('second','second-chance');s=settle(save,s,'draw');s=settle(save,s,'opponent');assert.equal(T.view(s).livesRemaining,1);assert.deepEqual(save.profile,{coins:100,dust:7});
 const a=T.startRound(s,rows);T.checkpoint(save,a.state,key);const interrupted=T.interrupt(a.state,a.match.matchId);T.checkpoint(save,interrupted,key);assert.deepEqual(save.profile,{coins:100,dust:7});
 const won=settle(save,interrupted,'player');const snapshot=structuredClone(save);assert.throws(()=>T.checkpoint(save,interrupted,key),/Stale/);assert.deepEqual(save,snapshot);
 T.checkpoint(save,T.abandon(won),key);assert.deepEqual(save.profile,{coins:125,dust:12});
});
test('older completed cups do not pay retroactively and count toward first format completion',()=>{
 const save={profile:{coins:100,dust:7}};let s=newCup('legacy');while(T.view(s).status==='ready'){const a=T.startRound(s,rows);s=T.recordResult(a.state,{matchId:a.match.matchId,winner:'player'});}
 save[key]={schema:1,tournament:structuredClone(s)};const recovered=T.recover(save,rows,key);assert.ok(recovered.ok);T.checkpoint(save,recovered.state,key);assert.deepEqual(save.profile,{coins:100,dust:7});
 champion(save,newCup('post-migration'));assert.deepEqual(save.profile,{coins:805,dust:137});
});
test('real owned engine victory checkpoints reward; failed save retry and reload do not double-pay',()=>{
 const x=browser(ownedSave());preview(x);x.click('classic-cup-start');assert.equal(play(x.ticket().battle,'player').winner,'player');
 x.fail(true);x.click('close-hand-reveal');assert.equal(x.disk().profile.coins,100);assert.equal(x.real.profile.coins,125);assert.match(x.html(),/SAVE PENDING/);
 x.fail(false);x.click('home');assert.equal(x.disk().profile.coins,125);assert.equal(x.disk().profile.dust,5);assert.equal(x.disk()[key].payouts.length,1);
 const y=browser(x.disk());assert.equal(y.disk().profile.coins,125);y.click('hub-section','events');assert.match(y.html(),/RESUME TOURNAMENT/);y.click('classic-tournament-resume');assert.equal(y.ticket().match.round,2);assert.equal(y.disk().profile.coins,125);
});
test('real Test Lab engine victory stays reward-free even with owned progress',()=>{
 const x=browser(ownedSave());x.click('open-sandbox');x.click('classic-cup-preset','custom-1');x.click('classic-cup-type',input.opponentType);x.click('classic-cup-preview');x.click('classic-cup-start');assert.equal(play(x.ticket().battle,'player').winner,'player');x.click('close-hand-reveal');assert.match(x.html(),/TOURNAMENT TEST · NO REWARDS/);assert.equal(x.disk().profile.coins,100);assert.equal(x.disk()[key],undefined);
});

test('real final round awards first championship once; save failure retains atomic result and payout',()=>{
 const initial=ownedSave();let s=newCup('real-owned-final');for(let i=0;i<3;i++)s=settle(initial,s,'player');
 const x=browser(initial);x.click('classic-tournament-resume');assert.equal(x.ticket().match.difficulty,'Expert');assert.equal(play(x.ticket().battle,'player').winner,'player');
 x.fail(true);x.click('close-hand-reveal');assert.match(x.html(),/SAVE PENDING/);assert.equal(x.disk().profile.coins,225);assert.equal(T.historySummary(x.disk(),key).championships,0);assert.equal(x.real.profile.coins,1055);
 x.fail(false);x.click('home');assert.equal(x.disk().profile.coins,1055);assert.equal(x.disk().profile.dust,180);assert.equal(T.historySummary(x.disk(),key).championships,1);
 const y=browser(x.disk());assert.equal(y.disk().profile.coins,1055);assert.equal(T.historySummary(y.disk(),key).championships,1);
});
test('receipt corruption is reported without mutating saved data or balances',()=>{
 const save={profile:{coins:100,dust:7}};const s=settle(save,newCup('corrupt'),'player');save[key].payouts[0].coins=999;const copy=structuredClone(save);
 const result=T.recover(save,rows,key);assert.equal(result.ok,false);assert.match(result.error,/Invalid tournament payout amount/);assert.throws(()=>T.checkpoint(save,s,key),/Invalid tournament payout amount/);assert.deepEqual(save,copy);
});
test('first format bonus is independent of other format championships, not preset names',()=>{
 const save={profile:{coins:0,dust:0}};champion(save,newCup('classic-first'));const before=structuredClone(save.profile);const s=champion(save,newCup('expert-first','expert-gauntlet'));
 assert.equal(save.profile.coins-before.coins,1540);assert.equal(save.profile.dust-before.dust,255);assert.equal(T.rewardForResult(save,s,s.events.at(-1).matchId,key).firstFormat,true);
});

test('result-screen Retry save refreshes the same reward receipt without paying twice or advancing the round',()=>{
 const x=browser(ownedSave());preview(x);x.click('classic-cup-start');assert.equal(play(x.ticket().battle,'player').winner,'player');
 x.fail(true);x.click('close-hand-reveal');assert.match(x.html(),/SAVE PENDING/);assert.equal(x.disk().profile.coins,100);assert.match(x.html(),/\+25/);const state=x.ui.getTournamentState();
 x.click('classic-tournament-save');assert.match(x.html(),/SAVE PENDING/);assert.equal(x.real.profile.coins,125);
 x.fail(false);x.click('classic-tournament-save');assert.doesNotMatch(x.html(),/SAVE PENDING/);assert.match(x.html(),/\+25/);assert.equal(x.disk().profile.coins,125);assert.equal(x.disk()[key].payouts.length,1);assert.equal(x.ui.getTournamentState(),state);assert.match(x.html(),/NEXT ROUND/);
 x.click('classic-tournament-next');assert.equal(x.ticket().match.round,2);assert.equal(x.disk().profile.coins,125);
});

test('owned entry displays updated reward totals and Test Lab does not advertise prizes',()=>{const x=browser(ownedSave());x.click('hub-section','events');assert.match(x.html(),/first championship total: 2345 coins \/ 365 Dust · repeat championship total: 1845 coins \/ 265 Dust/);assert.match(x.html(),/Mystery Cup first championship: 1105–2245 coins/);preview(x);assert.match(x.html(),/first championship total: 955 coins \/ 180 Dust/);const y=browser(ownedSave());y.click('open-sandbox');y.click('hub-section','events');assert.doesNotMatch(y.html(),/first championship total:|Mystery Cup first championship:/);});
