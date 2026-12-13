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
 let disk=JSON.parse(JSON.stringify(real)),failSave=false;const messages=[];const context={document,state:real,console,Date,Math,Set,Map,WeakMap,Array,Object,Number,String,JSON,RegExp,Promise,setTimeout:()=>1,clearTimeout:noop,addEventListener:noop,confirm:()=>true,
 LuckyDexTCGPBattleLayout:load('tcgp-battle-layout'),LuckyDexTCGPBattleData:load('tcgp-battle-data'),LuckyDexTCGPBattleDecks:load('tcgp-battle-decks'),LuckyDexTCGPBattleCore:C,LuckyDexTCGPBattleAI:AI,LuckyDexTCGPBattleSolo:load('tcgp-battle-solo'),LuckyDexTCGPBattleProgress:load('tcgp-battle-progress'),LuckyDexTCGPDeckWorkspace:load('tcgp-deck-workspace'),LuckyDexClassicTCGDecks:load('tcg-classic-decks'),LuckyDexClassicTCGOpponents:load('tcg-classic-opponents'),LuckyDexClassicSetPicker:load('tcg-classic-set-picker'),LuckyDexClassicTCGBattleData:D,LuckyDexTCGPBattleEffects:load('tcgp-battle-effects'),LuckyDexTCGTestLabDecks:load('tcg-test-lab-decks'),LuckyDexClassicTCGTournaments:T,LuckyDexClassicTournamentBattle:{...B,begin:(...args)=>(ticket=B.begin(...args)),resume:(...args)=>(ticket=B.resume(...args))},LuckyDexTCGPBattlePlanning:load('tcgp-battle-planning'),LuckyDexTCGPDeckEditor:{close:noop},LuckyDexClassicTCGDeckEditor:{close:noop},showToast:msg=>messages.push(msg),save:()=>{if(failSave)return false;disk=JSON.parse(JSON.stringify(real));return true;}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,A,'tcgp-battle-ui.js'),'utf8'),context);
 const click=(action,id)=>{const btn={dataset:{tcgpAction:action,id},closest:s=>s==='[data-tcgp-action]'?btn:null};listeners.click({target:btn});};
 const ui=context.LuckyDexTCGPBattleUI;ui.open();click('open-sandbox');click('format-classic');click('hub-section','events');
 return {ui,real,click,html:()=>elements.tcgpBattleContent.innerHTML,ticket:()=>ticket,disk:()=>structuredClone(disk),fail:value=>{failSave=value;},messages};
}
const snapshot=s=>JSON.parse(JSON.stringify(s));
test('checkpoint stores only canonical tournament state, separate from owned game records',()=>{
 const save={profile:{coins:100},tcgClassicBattle:{stats:{wins:3}}},entry=fresh(),a=B.begin(entry,rows);T.checkpoint(save,a.state);
 assert.deepEqual(save.profile,{coins:100});assert.deepEqual(save.tcgClassicBattle,{stats:{wins:3}});
 assert.deepEqual(save[T.TEST_SAVE_KEY].tournament,snapshot(a.state));assert.equal(save[T.TEST_SAVE_KEY].tournament.battle,undefined);
 assert.throws(()=>T.checkpoint(save,structuredClone(a.state)),/Restore/);
 const b=T.recover(snapshot(save),rows);assert.equal(b.ok,true);assert.equal(b.interrupted,true);assert.equal(T.view(b.state).status,'ready');assert.equal(b.state.events.at(-1).kind,'interrupt');assert.deepEqual(b.state.opponents,entry.opponents);assert.deepEqual(b.state.player,entry.player);assert.deepEqual(b.state.ruleset,entry.ruleset);assert.notEqual(B.begin(b.state,rows).match.matchId,a.match.matchId);
 T.checkpoint(save,b.state);assert.equal(T.recover(snapshot(save),rows).interrupted,false);
});
test('completed wins, draws, losses and championship survive serialization without duplicate events',()=>{
 const save={};let s=fresh();for(const difficulty of T.TIERS){const a=B.begin(s,rows);assert.equal(a.match.difficulty,difficulty);assert.equal(play(a.battle).winner,'player');s=B.complete(a.state,a,a.battle);T.checkpoint(save,s);const r=T.recover(snapshot(save),rows);assert.equal(r.interrupted,false);assert.deepEqual(r.state,s);s=r.state;}
 assert.equal(T.view(s).status,'champion');assert.equal(T.view(s).wins,4);
 const a=B.begin(T.restore({...snapshot(fresh()),id:'fa-loss'},rows),rows);assert.equal(play(a.battle,'opponent').winner,'opponent');T.checkpoint(save,B.complete(a.state,a,a.battle));assert.equal(T.view(T.recover(snapshot(save),rows).state).status,'eliminated');
 const draw=B.begin(T.restore({...snapshot(fresh()),id:'fa-draw'},rows),rows);T.checkpoint(save,T.recordResult(draw.state,{matchId:draw.match.matchId,winner:'draw'}));assert.equal(T.view(T.recover(snapshot(save),rows).state).status,'ready');assert.equal(T.recover(snapshot(save),rows).state.events.at(-1).winner,'draw');
});
test('corrupt or unsupported save is not erased, accepted or silently regenerated',()=>{
 const save={};assert.equal(T.recover(save,rows).state,null);T.checkpoint(save,fresh());for(const corrupt of [s=>{s.schema=2;},s=>{s.tournament.opponents.pop();},s=>{s.tournament.events.push({kind:'result',matchId:'bad',winner:'player'});}]){
  const x=snapshot(save);corrupt(x[T.TEST_SAVE_KEY]);const before=snapshot(x);const r=T.recover(x,rows);assert.equal(r.ok,false);assert.equal(r.state,null);assert.deepEqual(x,before);
 }
 assert.equal(T.recover(save,[]).ok,false);
});
test('browser restarts after abrupt interruption, resumes exact round, and records a real win across restart',()=>{
 const first=browser();first.ui.startTournamentRound(fresh());const a=first.ticket();const second=browser(first.disk());assert.equal(T.view(second.ui.getTournamentState()).status,'in-match');assert.match(second.html(),/RESUME BATTLE/);assert.equal(second.disk()[T.TEST_SAVE_KEY].tournament.events.at(-1).kind,'begin');second.click('classic-tournament-resume');const b=second.ticket();assert.deepEqual(b.match.opponent,a.match.opponent);assert.equal(b.match.matchId,a.match.matchId);assert.equal(play(b.battle).winner,'player');second.click('close-hand-reveal');const third=browser(second.disk());assert.equal(T.view(third.ui.getTournamentState()).wins,1);assert.match(third.html(),/Round 2 · Intermediate/);third.click('classic-tournament-resume');assert.equal(third.ticket().match.difficulty,'Intermediate');third.ui.close();const fourth=browser(third.disk());assert.equal(T.view(fourth.ui.getTournamentState()).wins,1);assert.equal(T.view(fourth.ui.getTournamentState()).status,'in-match');assert.equal(fourth.real.profile.coins,100);assert.equal(Number(fourth.real.tcgClassicBattle.stats?.matches||0),0);
});
test('failed launch checkpoint leaves saved state and UI intact; failed result can retry',()=>{
 const x=browser();x.fail(true);assert.throws(()=>x.ui.startTournamentRound(fresh()),/could not be written/);assert.equal(x.real[T.TEST_SAVE_KEY],undefined);assert.equal(x.ui.getTournamentState(),null);assert.match(x.html(),/Classic TCG Battle/);x.fail(false);x.ui.startTournamentRound(fresh());assert.equal(play(x.ticket().battle).winner,'player');x.fail(true);x.click('close-hand-reveal');assert.equal(T.view(x.ui.getTournamentState()).wins,1);assert.match(x.html(),/SAVE PENDING/);assert.equal(x.disk()[T.TEST_SAVE_KEY].tournament.events.at(-1).kind,'begin');x.fail(false);x.ui.close();assert.equal(T.view(T.recover(x.disk(),rows).state).wins,1);
});
test('corrupt browser save is preserved and does not expose a resume action',()=>{
 const x=browser({tcgpBattle:{decks:[]},tcgClassicBattle:{decks:[],opponentSets:['base1']},cards:{},profile:{coins:100},[T.TEST_SAVE_KEY]:{schema:99}});assert.match(x.html(),/could not be restored/);assert.doesNotMatch(x.html(),/RESUME TOURNAMENT/);assert.throws(()=>x.ui.startTournamentRound(fresh()),/existing data preserved/);assert.deepEqual(x.real[T.TEST_SAVE_KEY],{schema:99});
});
test('terminal player action checkpoints the real outcome before presentation callbacks run',()=>{
 const x=browser();x.ui.startTournamentRound(fresh());const b=x.ticket().battle;let turn=-1,count=0,priorSide=null,steps=0;
 while(b.phase!=='finished'&&steps++<4000){
  const side=b.phase==='setup'?b.setupSide:b.phase==='promote'?b.promotionSide:b.phase==='effectChoice'?b.choiceSide:b.activeSide;
  const menu=C.legalActions(b,side);if(b.turnNumber!==turn||side!==priorSide){count=0;turn=b.turnNumber;priorSide=side;}
  let a=b.phase==='setup'?(menu.find(x=>x.type==='setupReady')||menu[0]):side==='player'?AI.chooseAction(b,side,'Intermediate',count):b.phase==='battle'?menu.find(x=>x.type==='endTurn'):null;
  a??=menu.find(x=>x.type==='endTurn')||menu[0];
  const predicted=structuredClone(b);C.applyAction(predicted,side,a);
  if(predicted.phase==='finished'&&side==='player'){
   x.ui._test.setCurrentBattleForTests(b,[a]);assert.equal(x.ui._test.applyActionIndex(0),true);assert.equal(b.phase,'finished');assert.equal(x.disk()[T.TEST_SAVE_KEY].tournament.events.at(-1).kind,'result');assert.equal(x.disk()[T.TEST_SAVE_KEY].tournament.events.at(-1).winner,b.winner);return;
  }
  C.applyAction(b,side,a);count++;
 }
 assert.fail('Expected a terminal player action');
});
