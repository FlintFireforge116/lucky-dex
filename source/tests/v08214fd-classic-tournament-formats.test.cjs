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
 const ui=context.LuckyDexTCGPBattleUI;ui.open();click('format-classic');const normalHtml=elements.tcgpBattleContent.innerHTML;click('open-sandbox');
 return {ui,real,click,normalHtml,confirm:v=>{confirmed=v;},html:()=>elements.tcgpBattleContent.innerHTML,ticket:()=>ticket,disk:()=>structuredClone(disk),fail:value=>{failSave=value;},messages};
}
const R=load('tcg-classic-rulesets'),L=load('tcg-test-lab-decks');
const savedDeck={id:'owned-test',name:'Grass <test>',cards:fixture.witness.cards,energyTypes:fixture.witness.energyTypes,energyMode:'generated'};
function saved(){return {tcgpBattle:{decks:[]},tcgClassicBattle:{decks:[],opponentSets:['base1']},profile:{coins:100},cards:{},[L.SAVE_KEY]:{schema:2,pocket:{decks:[]},classic:{decks:[savedDeck,{...savedDeck,id:'bad',name:'Incomplete',cards:savedDeck.cards.slice(0,2)}],activeDeckId:savedDeck.id,opponent:{opponentSets:['base1']},rulePresets:[{schema:1,id:'custom-1',name:'Custom <cup>',ruleset:fixture.ruleset}]}}};}
function select(x){x.click('classic-cup-preset','custom-1');x.click('classic-cup-type',input.opponentType);}
function preview(x){select(x);x.click('classic-cup-preview');assert.match(x.html(),/ROSTER READY/);}

const plans=[['expert-gauntlet',['Expert','Expert','Expert']],['endurance',['Beginner','Intermediate','Advanced','Advanced','Expert','Expert']]];
function win(s){const a=T.startRound(s,rows);return T.recordResult(a.state,{matchId:a.match.matchId,winner:'player'});}
const entries=new Map();function formatEntry(formatId){if(!entries.has(formatId)){const r=T.create({...input,id:'fd-'+formatId,formatId});assert.ok(r.ok,JSON.stringify(r));entries.set(formatId,r.state);}return entries.get(formatId);}
test('new formats generate full legal rosters, advance through every round, and restore exactly',()=>{
 for(const [id,tiers] of plans){let s=formatEntry(id);assert.deepEqual(s.opponents.map(o=>o.difficulty),tiers);assert.equal(s.formatId,id);assert.ok(Object.isFrozen(s.opponents));
  const save={};for(let i=0;i<tiers.length;i++){const a=B.begin(s,rows);assert.equal(a.match.round,i+1);assert.equal(a.match.difficulty,tiers[i]);assert.equal(a.match.opponent,s.opponents[i]);assert.equal(a.battle.format,'classic');T.checkpoint(save,a.state);const recovered=T.recover(structuredClone(save),rows);assert.ok(recovered.ok);assert.ok(recovered.interrupted);assert.deepEqual(recovered.state.opponents,s.opponents);const retry=T.startRound(recovered.state,rows);assert.notEqual(retry.match.matchId,a.match.matchId);s=T.recordResult(retry.state,{matchId:retry.match.matchId,winner:'player'});assert.equal(T.view(s).status,i===tiers.length-1?'champion':'ready');T.checkpoint(save,s);s=T.recover(structuredClone(save),rows).state;}
  const h=T.historySummary(save);assert.equal(h.championships,1);assert.equal(h.roundsWon,tiers.length);assert.equal(h.runs[0].totalRounds,tiers.length);assert.equal(h.runs[0].formatId,id);assert.throws(()=>T.startRound(s,rows),/not ready/);
 }
});
test('legacy FC tournament and archive without format ID restore as four-round Classic Cup',()=>{
 let s=fresh();for(let i=0;i<4;i++)s=win(s);const save={};T.checkpoint(save,s);const raw=structuredClone(save);delete raw[T.TEST_SAVE_KEY].tournament.formatId;delete raw[T.TEST_SAVE_KEY].history[0].formatId;
 const r=T.recover(raw,rows);assert.ok(r.ok);assert.equal(r.state.formatId,'classic');assert.equal(T.view(r.state).status,'champion');assert.equal(T.historySummary(raw).runs[0].totalRounds,4);T.checkpoint(raw,r.state);assert.equal(T.historySummary(raw).total,1);
});
test('invalid formats and incomplete or misordered rosters are rejected; no partial tournament',()=>{
 assert.equal(T.create({...input,formatId:'bogus'}).ok,false);assert.equal(T.create({...input,formatId:'__proto__'}).ok,false);assert.equal(T.create({...input,formatId:null}).ok,false);
 const s=formatEntry('endurance');for(const change of [r=>r.formatId='classic',r=>r.opponents.pop(),r=>r.opponents[2].difficulty='Expert',r=>r.formatId='invalid']){const r=structuredClone(s);change(r);assert.throws(()=>T.restore(r,rows));}
 let calls=0;const result=T.create({...input,formatId:'endurance'},()=>{calls++;return {ok:false,error:'no deck'};});assert.equal(result.ok,false);assert.equal(result.state,undefined);assert.equal(calls,1);
});
test('draw retries, loss eliminates, and archives keep the actual round count',()=>{
 let s=formatEntry('endurance');s=win(s);const draw=T.startRound(s,rows);s=T.recordResult(draw.state,{matchId:draw.match.matchId,winner:'draw'});assert.equal(T.view(s).round,2);const loss=T.startRound(s,rows);s=T.recordResult(loss.state,{matchId:loss.match.matchId,winner:'opponent'});assert.equal(T.view(s).status,'eliminated');const save={};T.checkpoint(save,s);assert.equal(T.historySummary(save).runs[0].totalRounds,6);
});
test('actual UI format choice invalidates roster previews and launches selected schedule',()=>{
 const x=browser(saved());select(x);assert.match(x.html(),/Expert Gauntlet · 3 rounds/);assert.match(x.html(),/Endurance Cup · 6 rounds/);x.click('classic-cup-format','expert-gauntlet');x.click('classic-cup-preview');assert.match(x.html(),/ROSTER READY/);assert.match(x.html(),/Round 3: Expert · 30 cards/);assert.doesNotMatch(x.html(),/Round 4: Expert · 30 cards/);x.click('classic-cup-format','endurance');assert.doesNotMatch(x.html(),/ROSTER READY/);x.click('classic-cup-start');assert.equal(x.ticket(),undefined);x.click('classic-cup-preview');assert.match(x.html(),/Round 6: Expert · 30 cards/);x.click('classic-cup-start');assert.equal(x.ticket().match.difficulty,'Beginner');assert.equal(x.disk()[T.TEST_SAVE_KEY].tournament.formatId,'endurance');const y=browser(x.disk());assert.match(y.html(),/0\/6 wins/);assert.equal(y.ui.getTournamentState().opponents.length,6);
});

test('three genuine battle-core victories complete Expert Gauntlet against passive opponents',()=>{
 let s=formatEntry('expert-gauntlet');for(let i=0;i<3;i++){const ticket=B.begin(s,rows);assert.equal(ticket.match.difficulty,'Expert');const result=play(ticket.battle);assert.equal(result.winner,'player',JSON.stringify(result));s=B.complete(ticket.state,ticket,ticket.battle);assert.equal(T.view(s).status,i===2?'champion':'ready');}
});
