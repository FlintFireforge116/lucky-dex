'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const A='../app/src/main/assets/',load=n=>require(A+n),D=load('tcg-classic-battle-data'),T=load('tcg-classic-tournaments'),B=load('tcg-classic-tournament-battle'),C=load('tcgp-battle-core'),AI=load('tcgp-battle-ai'),U=load('tcgp-battle-ui');
const fixture=require('../docs/CLASSIC_RANDOM_CHALLENGES_v0.69.1214ew.json').results[0];
const rows=D.CARDS.filter(c=>c.setId==='base1'&&c.battleEnabled&&c.deckEligible&&!c.basicEnergy).map(c=>({gameplayId:c.id,quantity:4}));
const input={id:'ez-cup',name:'Base Set Cup',seed:fixture.seed,ruleset:fixture.ruleset,player:fixture.witness,ownedRows:rows,opponentType:fixture.types[0]||fixture.witness.energyTypes[0]};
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
test('real core receives exact locked decks, Energy Zones and standard opening setup',()=>{
 const s=fresh(),ticket=B.begin(s,rows),b=ticket.battle;
 assert.equal(b.phase,'setup');assert.equal(b.format,'classic');assert.equal(b.openingToss.stage,'choose');
 for(const [side,deck] of [['player',s.player],['opponent',s.opponents[0]]]){assert.deepEqual(cardIds(b.sides[side]),deck.cards.slice().sort());assert.deepEqual(b.sides[side].energyTypes,deck.energyTypes);assert.equal(b.sides[side].birthdayVirtual,true);}
 assert.equal(T.view(ticket.state).status,'in-match');assert.throws(()=>B.begin(s,[]),/ownership/);
 assert.throws(()=>B.complete(ticket.state,ticket,b),/not finished/);
 assert.throws(()=>B.complete(ticket.state,ticket,structuredClone(b)),/instance/);
 assert.throws(()=>B.complete(s,ticket,b),/Stale/);
});
test('actual engine result is recorded once, not from a caller-supplied winner',()=>{
 const s=fresh(),ticket=B.begin(s,rows),b=ticket.battle;const result=play(b);assert.ok(['player','opponent','draw'].includes(result.winner));
 const next=B.complete(ticket.state,ticket,b);assert.equal(T.view(next).wins,result.winner==='player'?1:0);assert.equal(next.events.at(-1).winner,result.winner);assert.throws(()=>B.complete(ticket.state,ticket,b),/closed/);
 console.log('Real engine result:',JSON.stringify(result));
});
test('interruption retains the exact roster, advances the attempt ID and rejects old callbacks',()=>{
 const a=B.begin(fresh(),rows),ready=B.leave(a.state,a,a.battle),b=B.begin(ready,rows);
 assert.equal(T.view(ready).wins,0);assert.equal(a.match.opponent,b.match.opponent);assert.notEqual(a.match.matchId,b.match.matchId);
 assert.throws(()=>B.complete(a.state,a,a.battle),/closed/);assert.throws(()=>B.leave(b.state,b,a.battle),/instance/);
 const result=play(b.battle,'opponent');const next=B.leave(b.state,b,b.battle);assert.equal(next.events.at(-1).kind,'result');assert.equal(next.events.at(-1).winner,result.winner);assert.equal(result.winner,'opponent');assert.equal(T.view(next).status,'eliminated');console.log('Real engine result on exit:',JSON.stringify(result));
});
test('a phase/winner without a matching engine finish event cannot progress',()=>{
 const a=B.begin(fresh(),rows),b=a.battle;b.phase='finished';b.winner='player';b.reason='prizes';assert.throws(()=>B.complete(a.state,a,b),/terminal engine event/);
});
test('tournament result controls cannot start an ordinary random rematch',()=>{
 const s=fresh(),a=B.begin(s,rows);assert.equal(U._test.resultActionsModel({tournament:true},true).canRematch,false);assert.equal(U._test.resultActionsModel({},true).canRematch,true);
 const draw=T.recordResult(a.state,{matchId:a.match.matchId,winner:'draw'}),win=T.recordResult(a.state,{matchId:a.match.matchId,winner:'player'}),loss=T.recordResult(a.state,{matchId:a.match.matchId,winner:'opponent'});
 assert.match(U._test.tournamentResultHtml(draw),/RETRY ROUND/);assert.match(U._test.tournamentResultHtml(win),/NEXT ROUND/);assert.match(U._test.tournamentResultHtml(loss),/ELIMINATED/);assert.doesNotMatch(U._test.tournamentResultHtml(loss),/NEXT ROUND/);
});
test('browser battle bridge is loaded after both dependencies',()=>{
 const context={LuckyDexClassicTCGTournaments:T,LuckyDexTCGPBattleCore:C};vm.runInNewContext(fs.readFileSync(path.join(__dirname,A,'tcg-classic-tournament-battle.js'),'utf8'),context);assert.equal(typeof context.LuckyDexClassicTournamentBattle.begin,'function');
 const html=fs.readFileSync(path.join(__dirname,A,'index.html'),'utf8');assert.ok(html.indexOf('src="tcgp-battle-core.js"')<html.indexOf('src="tcg-classic-tournament-battle.js"'));assert.ok(html.indexOf('src="tcg-classic-tournament-battle.js"')<html.indexOf('src="tcgp-battle-ui.js"'));
});
test('actual engine victories carry all four locked rosters through to a champion against a passive opponent',()=>{
 let s=fresh();const results=[];
 for(const tier of T.TIERS){const ticket=B.begin(s,rows);assert.equal(ticket.match.difficulty,tier);const result=play(ticket.battle);assert.equal(result.winner,'player',JSON.stringify({tier,result}));s=B.complete(ticket.state,ticket,ticket.battle);results.push({tier,...result});}
 assert.equal(T.view(s).status,'champion');assert.equal(T.view(s).wins,4);console.log('Four live core rounds (passive opponents):',JSON.stringify(results));
});
test('mock browser UI launches the locked round, pauses safely, records a real terminal outcome and starts next round',()=>{
 const noop=()=>{},listeners={},elements={};for(const id of ['tcgpBattleEntry','tcgpBattleContent','tcgpBattleView','tcgpBattleBack','tcgpBattleInfo','tcgpBattleHelp','packHome','packStage'])elements[id]={innerHTML:'',hidden:false,addEventListener:(type,fn)=>{if(id==='tcgpBattleContent')listeners[type]=fn;},querySelector:()=>null,querySelectorAll:()=>[],classList:{add:noop,remove:noop}};
 const document={readyState:'complete',body:{classList:{add:noop,remove:noop}},getElementById:id=>elements[id]||null,addEventListener:noop};
 const real={tcgpBattle:{decks:[]},tcgClassicBattle:{decks:[],opponentSets:['base1']},profile:{coins:100},cards:{}};let ticket;
 const context={document,state:real,console,Date,Math,Set,Map,WeakMap,Array,Object,Number,String,JSON,RegExp,Promise,setTimeout:()=>1,clearTimeout:noop,addEventListener:noop,confirm:()=>true,
 LuckyDexTCGPBattleLayout:load('tcgp-battle-layout'),LuckyDexTCGPBattleData:load('tcgp-battle-data'),LuckyDexTCGPBattleDecks:load('tcgp-battle-decks'),LuckyDexTCGPBattleCore:C,LuckyDexTCGPBattleAI:AI,LuckyDexTCGPBattleSolo:load('tcgp-battle-solo'),LuckyDexTCGPBattleProgress:load('tcgp-battle-progress'),LuckyDexTCGPDeckWorkspace:load('tcgp-deck-workspace'),LuckyDexClassicTCGDecks:load('tcg-classic-decks'),LuckyDexClassicTCGOpponents:load('tcg-classic-opponents'),LuckyDexClassicSetPicker:load('tcg-classic-set-picker'),LuckyDexClassicTCGBattleData:D,LuckyDexTCGPBattleEffects:load('tcgp-battle-effects'),LuckyDexTCGTestLabDecks:load('tcg-test-lab-decks'),LuckyDexClassicTCGTournaments:T,LuckyDexClassicTournamentBattle:{...B,begin:(...args)=>(ticket=B.begin(...args)),resume:(...args)=>(ticket=B.resume(...args))},LuckyDexTCGPBattlePlanning:load('tcgp-battle-planning'),LuckyDexTCGPDeckEditor:{close:noop},LuckyDexClassicTCGDeckEditor:{close:noop},showToast:noop,save:noop};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,A,'tcgp-battle-ui.js'),'utf8'),context);
 const click=action=>{const btn={dataset:{tcgpAction:action},closest:s=>s==='[data-tcgp-action]'?btn:null};listeners.click({target:btn});};
 const ui=context.LuckyDexTCGPBattleUI;ui.open();assert.throws(()=>ui.startTournamentRound(fresh()),/Test Lab/);click('open-sandbox');click('format-classic');
 const initial=ui.startTournamentRound(fresh());assert.equal(T.view(initial).status,'in-match');assert.equal(ticket.battle.classicOpponent.tacticalDifficulty,'Beginner');assert.match(elements.tcgpBattleContent.innerHTML,/OPENING COIN TOSS/);
 ui.back();const ready=ui.getTournamentState();assert.equal(T.view(ready).status,'in-match');assert.equal(ready.events.at(-1).kind,'begin');assert.throws(()=>ui.startTournamentRound(fresh()),/latest/);
 const beforeId=ticket.match.matchId;ui.startTournamentRound(ready);assert.equal(ticket.match.matchId,beforeId);const result=play(ticket.battle);assert.equal(result.winner,'player');
 // Re-enter the normal hand-reveal completion path with the real terminal engine state.
 click('close-hand-reveal');const won=ui.getTournamentState();assert.equal(T.view(won).wins,1);assert.match(elements.tcgpBattleContent.innerHTML,/NEXT ROUND/);assert.doesNotMatch(elements.tcgpBattleContent.innerHTML,/data-tcgp-action="rematch"/);assert.match(elements.tcgpBattleContent.innerHTML,/Test Lab cup|TOURNAMENT TEST · NO REWARDS/);
 click('close-hand-reveal');assert.equal(ui.getTournamentState(),won);click('classic-tournament-next');assert.equal(T.view(ui.getTournamentState()).round,2);assert.equal(ticket.battle.classicOpponent.tacticalDifficulty,'Intermediate');assert.equal(ticket.battle.classicOpponent.tacticalProfile,'calibrated');
 ui.close();assert.equal(ui.getTournamentState(),null);assert.equal(T.view(T.recover(real,rows).state).status,'in-match');assert.equal(real.profile.coins,100);assert.equal(Number(real.tcgClassicBattle.stats?.matches||0),0);
});
