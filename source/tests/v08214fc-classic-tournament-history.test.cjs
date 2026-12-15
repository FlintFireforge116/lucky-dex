'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const A='../app/src/main/assets/',load=n=>require(A+n),D=load('tcg-classic-battle-data'),T=load('tcg-classic-tournaments'),B=load('tcg-classic-tournament-battle'),C=load('tcgp-battle-core'),AI=load('tcgp-battle-ai'),U=load('tcgp-battle-ui');
const fixture=require('../docs/CLASSIC_RANDOM_CHALLENGES_v0.69.1214ew.json').results[0];
const rows=D.CARDS.filter(c=>c.setId==='base1'&&c.battleEnabled&&c.deckEligible&&!c.basicEnergy).map(c=>({gameplayId:c.id,quantity:4}));
const input={id:'fa-cup',name:'Base Set Cup',seed:fixture.seed,ruleset:fixture.ruleset,player:fixture.witness,ownedRows:rows,opponentType:fixture.types[0]||fixture.witness.energyTypes[0]};
let entry;function fresh(){if(!entry){const r=T.create(input);assert.ok(r.ok,JSON.stringify(r));entry=r.state;}return entry;}
function cardIds(s){return [...s.deck,...s.hand,...s.prizes].map(r=>r.cardId).sort();}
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
function browser(real={tcgpBattle:{decks:[]},tcgClassicBattle:{decks:[],opponentSets:['base1']},profile:{coins:100},cards:{}}){
 const noop=()=>{},listeners={},elements={};for(const id of ['tcgpBattleEntry','tcgpBattleContent','tcgpBattleView','tcgpBattleBack','tcgpBattleInfo','tcgpBattleHelp','packHome','packStage'])elements[id]={innerHTML:'',hidden:false,addEventListener:(type,fn)=>{if(id==='tcgpBattleContent')listeners[type]=fn;},querySelector:()=>null,querySelectorAll:()=>[],classList:{add:noop,remove:noop}};
 const document={readyState:'complete',body:{classList:{add:noop,remove:noop}},getElementById:id=>elements[id]||null,addEventListener:noop};
 let ticket;
 let disk=JSON.parse(JSON.stringify(real)),failSave=false,confirmed=true;const messages=[];const context={document,state:real,console,Date,Math:Object.assign(Object.create(Math),{random:()=>fixture.seed/0x100000000}),Set,Map,WeakMap,Array,Object,Number,String,JSON,RegExp,Promise,setTimeout:()=>1,clearTimeout:noop,addEventListener:noop,confirm:()=>confirmed,
 LuckyDexTCGPBattleLayout:load('tcgp-battle-layout'),LuckyDexTCGPBattleData:load('tcgp-battle-data'),LuckyDexTCGPBattleDecks:load('tcgp-battle-decks'),LuckyDexTCGPBattleCore:C,LuckyDexTCGPBattleAI:AI,LuckyDexTCGPBattleSolo:load('tcgp-battle-solo'),LuckyDexTCGPBattleProgress:load('tcgp-battle-progress'),LuckyDexTCGPDeckWorkspace:load('tcgp-deck-workspace'),LuckyDexClassicTCGDecks:load('tcg-classic-decks'),LuckyDexClassicTCGOpponents:load('tcg-classic-opponents'),LuckyDexClassicSetPicker:load('tcg-classic-set-picker'),LuckyDexClassicTCGBattleData:D,LuckyDexTCGPBattleEffects:load('tcgp-battle-effects'),LuckyDexTCGTestLabDecks:load('tcg-test-lab-decks'),LuckyDexClassicTCGTournaments:T,LuckyDexClassicTCGRulesets:load('tcg-classic-rulesets'),LuckyDexClassicTournamentBattle:{...B,begin:(...args)=>(ticket=B.begin(...args))},LuckyDexTCGPBattlePlanning:load('tcgp-battle-planning'),LuckyDexTCGPDeckEditor:{close:noop},LuckyDexClassicTCGDeckEditor:{close:noop},showToast:msg=>messages.push(msg),save:()=>{if(failSave)return false;disk=JSON.parse(JSON.stringify(real));return true;}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,A,'tcgp-battle-ui.js'),'utf8'),context);
 const click=(action,id)=>{const btn={dataset:{tcgpAction:action,id},closest:s=>s==='[data-tcgp-action]'?btn:null};listeners.click({target:btn});};
 const ui=context.LuckyDexTCGPBattleUI;ui.open();click('format-classic');click('hub-section','records');const normalHtml=elements.tcgpBattleContent.innerHTML;click('open-sandbox');
 return {ui,real,click,normalHtml,confirm:v=>{confirmed=v;},html:()=>elements.tcgpBattleContent.innerHTML,ticket:()=>ticket,disk:()=>structuredClone(disk),fail:value=>{failSave=value;},messages};
}
const R=load('tcg-classic-rulesets'),L=load('tcg-test-lab-decks');
const savedDeck={id:'owned-test',name:'Grass <test>',cards:fixture.witness.cards,energyTypes:fixture.witness.energyTypes,energyMode:'generated'};
function saved(){return {tcgpBattle:{decks:[]},tcgClassicBattle:{decks:[],opponentSets:['base1']},profile:{coins:100},cards:{},[L.SAVE_KEY]:{schema:2,pocket:{decks:[]},classic:{decks:[savedDeck,{...savedDeck,id:'bad',name:'Incomplete',cards:savedDeck.cards.slice(0,2)}],activeDeckId:savedDeck.id,opponent:{opponentSets:['base1']},rulePresets:[{schema:1,id:'custom-1',name:'Custom <cup>',ruleset:fixture.ruleset}]}}};}
function select(x){x.click('classic-cup-preset','custom-1');x.click('classic-cup-type',input.opponentType);}
function preview(x){select(x);x.click('classic-cup-preview');assert.match(x.html(),/ROSTER READY/);}
function distinct(id){return T.restore({...structuredClone(fresh()),id,name:'Cup <'+id+'>'},rows);}
function outcome(s,winner){const a=T.startRound(s,rows);return T.recordResult(a.state,{matchId:a.match.matchId,winner});}
function champ(s){for(const tier of T.TIERS)s=outcome(s,'player');return s;}
const summary=save=>T.historySummary(save);
test('terminal archive is idempotent and survives replacement; statistics are derived from events',()=>{
 const save={profile:{coins:100},tcgClassicBattle:{stats:{wins:8}}};
 let a=distinct('champ-a');a=outcome(a,'draw');const attempt=T.startRound(a,rows);a=T.interrupt(attempt.state,attempt.match.matchId);a=champ(a);
 T.checkpoint(save,a);T.checkpoint(save,a);T.checkpoint(save,T.recover(structuredClone(save),rows).state);
 assert.equal(summary(save).total,1);assert.equal(summary(save).championships,1);assert.equal(summary(save).draws,1);assert.equal(summary(save).interruptions,1);
 const b=champ(distinct('champ-b'));T.checkpoint(save,b);assert.equal(summary(save).bestStreak,2);assert.equal(summary(save).conqueredFormats,1);
 const c=outcome(outcome(distinct('loss'),'player'),'opponent');T.checkpoint(save,c);
 const d=T.abandon(outcome(distinct('abandon'),'player'));T.checkpoint(save,d);
 const e=champ(distinct('champ-c'));T.checkpoint(save,e);T.checkpoint(save,distinct('active'));
 const h=summary(structuredClone(save));assert.equal(h.total,5);assert.equal(h.championships,3);assert.equal(h.eliminations,1);assert.equal(h.abandoned,1);assert.equal(h.roundsWon,14);assert.equal(h.roundLosses,1);assert.equal(h.currentStreak,1);assert.equal(h.bestStreak,2);
 assert.deepEqual(save.profile,{coins:100});assert.deepEqual(save.tcgClassicBattle,{stats:{wins:8}});assert.equal(save[T.TEST_SAVE_KEY].history[0].player,undefined);assert.equal(save[T.TEST_SAVE_KEY].history[0].opponents,undefined);
});
test('old terminal save migrates without losing the completed run, including direct replacement',()=>{
 const a=champ(distinct('legacy'));const initial={...saved(),[T.TEST_SAVE_KEY]:{schema:1,tournament:structuredClone(a)}};
 const direct=structuredClone(initial);T.checkpoint(direct,distinct('replacement'));assert.equal(summary(direct).championships,1);
 assert.equal(T.recover(initial,rows).historyPending,true);const x=browser(initial);x.click('hub-section','records');assert.match(x.html(),/Tournament history/);assert.match(x.html(),/Cup &lt;legacy&gt;/);assert.equal(summary(x.disk()).championships,1);assert.equal(T.recover(x.disk(),rows).historyPending,false);assert.match(x.normalHtml,/Owned-play records only/);assert.doesNotMatch(x.normalHtml,/Cup &lt;legacy&gt;/);
 const y=browser(x.disk());assert.equal(summary(y.disk()).championships,1);
});
test('conflicting IDs, active replacement and corrupt archive fail without mutating save',()=>{
 const save={};const a=distinct('same');T.checkpoint(save,a);assert.throws(()=>T.checkpoint(save,distinct('other')),/active saved/);T.checkpoint(save,champ(a));
 const before=structuredClone(save);assert.throws(()=>T.checkpoint(save,a),/already archived/);assert.throws(()=>T.checkpoint(save,outcome(a,'opponent')),/Conflicting/);assert.deepEqual(save,before);
 for(const corrupt of [h=>h.push(h[0]),h=>h[0].events.pop(),h=>h[0].name='',h=>h[0].events[1].winner='unknown']){const x=structuredClone(save);corrupt(x[T.TEST_SAVE_KEY].history);const b=structuredClone(x);assert.equal(T.recover(x,rows).ok,false);assert.throws(()=>summary(x));assert.deepEqual(x,b);}
});
test('failed abandonment checkpoint rolls back both history and current run; retry records once',()=>{
 const initial=saved();T.checkpoint(initial,distinct('abandon-ui'));const x=browser(initial);x.fail(true);x.click('classic-tournament-abandon');assert.equal(summary(x.real).total,0);assert.equal(summary(x.disk()).total,0);assert.equal(T.view(x.ui.getTournamentState()).status,'ready');x.fail(false);x.click('classic-tournament-abandon');assert.equal(summary(x.disk()).abandoned,1);x.click('hub-section','records');assert.match(x.html(),/Cup &lt;abandon-ui&gt;.*Abandoned/);const y=browser(x.disk());assert.equal(summary(y.disk()).total,1);
});
test('real terminal championship is archived with the result, including save retry and restart',()=>{
 const initial=saved();let s=distinct('real-final');for(let i=0;i<3;i++)s=outcome(s,'player');T.checkpoint(initial,s);const x=browser(initial);x.click('classic-tournament-resume');assert.equal(x.ticket().match.difficulty,'Expert');assert.equal(play(x.ticket().battle).winner,'player');x.fail(true);x.click('close-hand-reveal');assert.equal(T.view(x.ui.getTournamentState()).status,'champion');assert.equal(summary(x.disk()).championships,0);assert.match(x.html(),/SAVE PENDING/);x.fail(false);x.ui.close();assert.equal(summary(x.disk()).championships,1);const y=browser(x.disk());y.click('hub-section','records');assert.match(y.html(),/Cup &lt;real-final&gt;.*Champion/);assert.equal(summary(y.disk()).championships,1);assert.equal(y.disk().profile.coins,100);assert.equal(Number(y.disk().tcgClassicBattle.stats?.matches||0),0);
});
