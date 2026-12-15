'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const A='../app/src/main/assets/',load=n=>require(A+n),D=load('tcg-classic-battle-data'),T=load('tcg-classic-tournaments'),B=load('tcg-classic-tournament-battle'),C=load('tcgp-battle-core'),AI=load('tcgp-battle-ai'),U=load('tcgp-battle-ui');
const fixture=require('../docs/CLASSIC_RANDOM_CHALLENGES_v0.69.1214ew.json').results[0];
const rows=D.CARDS.filter(c=>c.setId==='base1'&&c.battleEnabled&&c.deckEligible&&!c.basicEnergy).map(c=>({gameplayId:c.id,quantity:4}));
const input={id:'fg-cup',name:'Base Set Cup',seed:fixture.seed,ruleset:fixture.ruleset,player:fixture.witness,ownedRows:rows,opponentType:fixture.types[0]||fixture.witness.energyTypes[0]};
function cardIds(s){return [...s.deck,...s.hand,...s.prizes].map(r=>r.cardId).sort();}
function browser(real={tcgpBattle:{decks:[]},tcgClassicBattle:{decks:[],opponentSets:['base1']},profile:{coins:100},cards:{}}){
 const noop=()=>{},listeners={},elements={};for(const id of ['tcgpBattleEntry','tcgpBattleContent','tcgpBattleView','tcgpBattleBack','tcgpBattleInfo','tcgpBattleHelp','packHome','packStage'])elements[id]={innerHTML:'',hidden:false,addEventListener:(type,fn)=>{if(id==='tcgpBattleContent')listeners[type]=fn;},querySelector:()=>null,querySelectorAll:()=>[],classList:{add:noop,remove:noop}};
 const document={readyState:'complete',body:{classList:{add:noop,remove:noop}},getElementById:id=>elements[id]||null,addEventListener:noop};
 let ticket;
 let disk=JSON.parse(JSON.stringify(real)),failSave=false,confirmed=true;const messages=[];const context={document,state:real,console,Date,Math:Object.assign(Object.create(Math),{random:()=>fixture.seed/0x100000000}),Set,Map,WeakMap,Array,Object,Number,String,JSON,RegExp,Promise,setTimeout:()=>1,clearTimeout:noop,addEventListener:noop,confirm:()=>confirmed,
 LuckyDexTCGPBattleLayout:load('tcgp-battle-layout'),LuckyDexTCGPBattleData:load('tcgp-battle-data'),LuckyDexTCGPBattleDecks:load('tcgp-battle-decks'),LuckyDexTCGPBattleCore:C,LuckyDexTCGPBattleAI:AI,LuckyDexTCGPBattleSolo:load('tcgp-battle-solo'),LuckyDexTCGPBattleProgress:load('tcgp-battle-progress'),LuckyDexTCGPDeckWorkspace:load('tcgp-deck-workspace'),LuckyDexClassicTCGDecks:load('tcg-classic-decks'),LuckyDexClassicTCGOpponents:load('tcg-classic-opponents'),LuckyDexClassicSetPicker:load('tcg-classic-set-picker'),LuckyDexClassicTCGBattleData:D,LuckyDexTCGPBattleEffects:load('tcgp-battle-effects'),LuckyDexTCGTestLabDecks:load('tcg-test-lab-decks'),LuckyDexClassicTCGTournaments:T,LuckyDexClassicTCGRulesets:load('tcg-classic-rulesets'),LuckyDexClassicTournamentBattle:{...B,begin:(...args)=>(ticket=B.begin(...args))},LuckyDexTCGPBattlePlanning:load('tcgp-battle-planning'),LuckyDexTCGPDeckEditor:{close:noop},LuckyDexClassicTCGDeckEditor:{close:noop},showToast:msg=>messages.push(msg),save:()=>{if(failSave)return false;disk=JSON.parse(JSON.stringify(real));return true;}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,A,'tcgp-battle-ui.js'),'utf8'),context);
 const click=(action,id)=>{const btn={dataset:{tcgpAction:action,id},closest:s=>s==='[data-tcgp-action]'?btn:null};listeners.click({target:btn});};
 const ui=context.LuckyDexTCGPBattleUI;ui.open();click('format-classic');const normalHtml=elements.tcgpBattleContent.innerHTML;click('open-sandbox');
 return {ui,real,click,normalHtml,confirm:v=>{confirmed=v;},html:()=>elements.tcgpBattleContent.innerHTML,ticket:()=>ticket,disk:()=>structuredClone(disk),fail:value=>{failSave=value;},messages};
}
const R=load('tcg-classic-rulesets'),L=load('tcg-test-lab-decks');
const savedDeck={id:'owned-test',name:'Grass <test>',cards:fixture.witness.cards,energyTypes:fixture.witness.energyTypes,energyMode:'generated'};
function saved(){return {tcgpBattle:{decks:[]},tcgClassicBattle:{decks:[],opponentSets:['base1']},profile:{coins:100},cards:{},[L.SAVE_KEY]:{schema:2,pocket:{decks:[]},classic:{decks:[savedDeck,{...savedDeck,id:'bad',name:'Incomplete',cards:savedDeck.cards.slice(0,2)}],activeDeckId:savedDeck.id,opponent:{opponentSets:['base1']},rulePresets:[{schema:1,id:'custom-1',name:'Custom <cup>',ruleset:fixture.ruleset}]}}};}
function select(x){x.click('classic-cup-preset','custom-1');x.click('classic-cup-type',input.opponentType);}
function preview(x){select(x);x.click('classic-cup-preview');assert.match(x.html(),/ROSTER READY/);}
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
let entry;
function fresh(){if(!entry){const r=T.create({...input,formatId:'second-chance'});assert.ok(r.ok,JSON.stringify(r));entry=r.state;}return entry;}
function result(s,winner){const a=T.startRound(s,rows);return T.recordResult(a.state,{matchId:a.match.matchId,winner});}
test('first defeat retries exact opponent; second defeat eliminates',()=>{
 const s=fresh();assert.deepEqual(s.opponents.map(o=>o.difficulty),T.TIERS);assert.equal(T.view(s).livesRemaining,2);
 for(const o of s.opponents)assert.ok(R.validate(o.cards,s.ruleset,o.energyTypes).ok);
 const a=T.startRound(s,rows),lost=T.recordResult(a.state,{matchId:a.match.matchId,winner:'opponent'});assert.equal(T.view(lost).status,'ready');assert.equal(T.view(lost).round,1);assert.equal(T.view(lost).livesRemaining,1);assert.equal(T.view(lost).wins,0);
 const b=T.startRound(lost,rows);assert.notEqual(b.match.matchId,a.match.matchId);assert.deepEqual(b.match.opponent,a.match.opponent);assert.deepEqual(b.match.player,a.match.player);assert.throws(()=>T.recordResult(b.state,{matchId:a.match.matchId,winner:'opponent'}),/Stale/);
 const end=T.recordResult(b.state,{matchId:b.match.matchId,winner:'opponent'});assert.equal(T.view(end).status,'eliminated');assert.equal(T.view(end).livesRemaining,0);assert.throws(()=>T.startRound(end,rows),/not ready/);
 const save={};T.checkpoint(save,end);const h=T.historySummary(save);assert.equal(h.eliminations,1);assert.equal(h.roundLosses,2);assert.equal(h.runs[0].losses,2);assert.equal(T.recover(structuredClone(save),rows).state.formatId,'second-chance');
});
test('wins do not restore lives; draws and interruptions preserve lives; championship after loss',()=>{
 let s=result(fresh(),'player');s=result(s,'opponent');const save={};T.checkpoint(save,s);s=T.recover(structuredClone(save),rows).state;assert.equal(T.view(s).round,2);assert.equal(T.view(s).livesRemaining,1);
 s=result(s,'draw');const a=T.startRound(s,rows);T.checkpoint(save,a.state);const r=T.recover(structuredClone(save),rows);assert.ok(r.interrupted);s=r.state;assert.equal(T.view(s).livesRemaining,1);
 for(let i=0;i<3;i++){s=result(s,'player');assert.equal(T.view(s).livesRemaining,1);}
 assert.equal(T.view(s).status,'champion');T.checkpoint(save,s);T.checkpoint(save,s);const h=T.historySummary(save);assert.equal(h.championships,1);assert.equal(h.roundLosses,1);assert.equal(h.draws,1);assert.equal(h.interruptions,1);assert.equal(h.roundsWon,4);assert.equal(h.total,1);
});
test('second defeat eliminates even after victory; abandonment retains first defeat',()=>{
 let s=result(fresh(),'opponent');s=result(s,'player');let end=result(s,'opponent');assert.equal(T.view(end).status,'eliminated');assert.equal(T.view(end).wins,1);const save={};T.checkpoint(save,end);assert.equal(T.historySummary(save).roundLosses,2);
 const a=T.abandon(T.restore({...structuredClone(s),id:'fg-abandon',events:s.events.map(e=>e.matchId?{...e,matchId:e.matchId.replace('fg-cup','fg-abandon')}:e)},rows));T.checkpoint(save,a);assert.equal(T.historySummary(save).roundLosses,3);assert.equal(T.historySummary(save).abandoned,1);
});
test('Classic stays single elimination and save cannot inject extra lives',()=>{
 const classic=T.restore({...structuredClone(fresh()),formatId:'classic',lossLimit:99,livesRemaining:99},rows);assert.equal(T.view(result(classic,'opponent')).status,'eliminated');
 const s=result(fresh(),'opponent');const raw={...structuredClone(s),livesRemaining:99,losses:0};assert.equal(T.view(T.restore(raw,rows)).livesRemaining,1);
});
test('real battle defeats show retry then elimination and survive restart',()=>{
 const x=browser(saved());select(x);x.click('classic-cup-format','second-chance');assert.match(x.html(),/two lives/);x.click('classic-cup-preview');assert.match(x.html(),/ROSTER READY/);x.click('classic-cup-start');const first=x.ticket();assert.equal(play(first.battle,'opponent').winner,'opponent');x.click('close-hand-reveal');assert.match(x.html(),/RETRY ROUND/);assert.match(x.html(),/Lives remaining: 1/);assert.equal(T.view(x.ui.getTournamentState()).status,'ready');
 const y=browser(x.disk());y.click('hub-section','events');assert.match(y.html(),/Lives remaining: 1/);y.click('classic-tournament-resume');const second=y.ticket();assert.deepEqual(second.match.opponent,first.match.opponent);assert.notEqual(second.match.matchId,first.match.matchId);assert.equal(play(second.battle,'opponent').winner,'opponent');y.click('close-hand-reveal');assert.match(y.html(),/TOURNAMENT ELIMINATED/);assert.doesNotMatch(y.html(),/RETRY ROUND/);assert.equal(T.historySummary(y.disk()).roundLosses,2);assert.equal(y.real.profile.coins,100);
});
