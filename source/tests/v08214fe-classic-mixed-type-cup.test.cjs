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
const mixedInput={...input,id:'fe-cup',formatId:'mixed-type',opponentType:'Mixed'};
let mixed;
function mixedEntry(){if(!mixed){const r=T.create(mixedInput);assert.ok(r.ok,JSON.stringify(r));mixed=r.state;}return mixed;}
test('real mixed roster has four distinct supported types and all four difficulty tiers',()=>{
 const s=mixedEntry();assert.equal(s.opponentType,'Mixed');assert.deepEqual(s.opponents.map(o=>o.difficulty),T.TIERS);assert.equal(new Set(s.opponents.map(o=>o.type)).size,4);
 for(const o of s.opponents){assert.ok(o.energyTypes.includes(o.type));assert.ok(o.cards.some(id=>D.cardById(id)?.types?.includes(o.type)));assert.ok(R.validate(o.cards,s.ruleset,o.energyTypes).ok);assert.ok(Object.isFrozen(o));}
 console.log('Mixed roster:',s.opponents.map(o=>`${o.difficulty}: ${o.type}`).join(', '));
 const repeat=T.create(mixedInput);assert.ok(repeat.ok);assert.deepEqual(repeat.state,s);
});
test('mixed rounds preserve roster and battle deck through restart and history',()=>{
 let s=mixedEntry();const original=s.opponents,save={};
 for(let i=0;i<4;i++){const t=B.begin(s,rows);assert.deepEqual(t.match.opponent,original[i]);assert.deepEqual(cardIds(t.battle.sides.opponent),original[i].cards.slice().sort());assert.deepEqual(t.battle.sides.opponent.energyTypes,original[i].energyTypes);T.checkpoint(save,t.state);const recovered=T.recover(structuredClone(save),rows);assert.ok(recovered.ok);assert.deepEqual(recovered.state.opponents,original);const a=T.startRound(recovered.state,rows);s=T.recordResult(a.state,{matchId:a.match.matchId,winner:'player'});T.checkpoint(save,s);}
 const h=T.historySummary(save);assert.equal(h.runs[0].formatId,'mixed-type');assert.equal(h.runs[0].opponentType,'Mixed');assert.equal(h.runs[0].wins,4);assert.equal(T.view(s).status,'champion');
});
test('narrow formats and duplicate or unsupported declared types fail closed',()=>{
 let calls=0;const r=T.create({...mixedInput,ruleset:{...input.ruleset,allowedEnergyTypes:[input.player.energyTypes[0]]}},()=>{calls++;throw Error('should not generate');});assert.equal(r.ok,false);assert.match(r.errors.join(' '),/four permitted/);assert.equal(calls,0);
 const s=mixedEntry();for(const mutate of [x=>x.opponents[1].type=x.opponents[0].type,x=>delete x.opponents[0].type,x=>x.opponents[0].type='Colorless',x=>x.opponentType='Water']){const raw=structuredClone(s);mutate(raw);assert.throws(()=>T.restore(raw,rows));}
 assert.equal(T.create({...mixedInput,opponentType:'Grass'}).ok,false);
});
test('unavailable candidate falls through; exhausted candidates never return partial state',()=>{
 const O=load('tcg-classic-opponents');let first;const r=T.create(mixedInput,opts=>{if(!first){first=opts.type;return {ok:false,error:'fixture unavailable'};}return O.generate(opts);});assert.ok(r.ok,JSON.stringify(r));assert.notEqual(r.state.opponents[0].type,first);assert.equal(new Set(r.state.opponents.map(o=>o.type)).size,4);
 let n=0;const fail=T.create(mixedInput,()=>{n++;return {ok:false,error:'fixture unavailable'};});assert.equal(fail.ok,false);assert.equal(fail.state,undefined);assert.ok(n>=4&&n<=9);
});
test('mixed cup interface hides fixed-type chips, shows roster, starts the exact preview',()=>{
 const x=browser(saved());select(x);x.click('classic-cup-format','mixed-type');assert.match(x.html(),/Four distinct primary Energy types/);assert.doesNotMatch(x.html(),/data-tcgp-action="classic-cup-type"/);x.click('classic-cup-preview');assert.match(x.html(),/ROSTER READY/);assert.equal((x.html().match(/ primary · /g)||[]).length,4);x.click('classic-cup-format','classic');assert.doesNotMatch(x.html(),/ROSTER READY/);x.click('classic-cup-format','mixed-type');x.click('classic-cup-preview');x.click('classic-cup-start');assert.equal(x.ticket().state.formatId,'mixed-type');assert.equal(x.ticket().match.opponent.type,x.ticket().state.opponents[0].type);const y=browser(x.disk());assert.equal(y.ui.getTournamentState().opponents[0].type,x.ticket().match.opponent.type);
});
test('five additional seeds produce legal four-type Base Set rosters',()=>{
 const schedules=new Set();for(const seed of [1,17,42,101,104729]){const r=T.create({...mixedInput,seed});assert.ok(r.ok,JSON.stringify(r));const types=r.state.opponents.map(o=>o.type);assert.equal(new Set(types).size,4);schedules.add(types.join(','));for(const o of r.state.opponents)assert.ok(R.validate(o.cards,r.state.ruleset,o.energyTypes).ok);console.log('Seed',seed,types.join(' / '));}assert.ok(schedules.size>1);
});
