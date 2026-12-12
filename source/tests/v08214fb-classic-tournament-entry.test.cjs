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
test('menu is confined to Test Lab and displays escaped custom preset and deck names',()=>{
 const x=browser(saved());assert.doesNotMatch(x.normalHtml,/VERIFY AND PREVIEW ROSTER/);assert.match(x.html(),/Classic tournaments/);assert.match(x.html(),/Base Set Classic/);assert.match(x.html(),/Custom &lt;cup&gt;/);assert.match(x.html(),/Grass &lt;test&gt;/);x.click('format-pocket');assert.doesNotMatch(x.html(),/VERIFY AND PREVIEW ROSTER/);x.click('classic-cup-preview');assert.equal(x.ui.getTournamentState(),null);
});
test('real saved custom preset creates a complete roster before explicitly starting',()=>{
 const x=browser(saved());preview(x);assert.equal(x.disk()[T.TEST_SAVE_KEY],undefined);assert.equal(x.ticket(),undefined);for(const tier of T.TIERS)assert.match(x.html(),new RegExp(tier+' · 30 cards'));x.click('classic-cup-start');const t=x.ticket();assert.ok(t);assert.deepEqual(t.match.player.cards,savedDeck.cards);assert.deepEqual(t.match.ruleset,R.normalize(fixture.ruleset));assert.equal(t.match.difficulty,'Beginner');assert.equal(x.disk()[T.TEST_SAVE_KEY].tournament.opponents.length,4);assert.equal(x.disk().profile.coins,100);assert.deepEqual(x.disk()[L.SAVE_KEY].classic.decks[0].cards,savedDeck.cards);
});
test('invalid incomplete entry gives an error without changing saved deck or progress',()=>{
 const x=browser(saved());select(x);x.click('classic-cup-deck','bad');x.click('classic-cup-preview');assert.match(x.html(),/role="alert"/);assert.doesNotMatch(x.html(),/ROSTER READY/);x.click('classic-cup-start');assert.equal(x.ticket(),undefined);assert.equal(x.disk()[T.TEST_SAVE_KEY],undefined);
});
test('cancellation and selection changes invalidate preview',()=>{
 const x=browser(saved());preview(x);x.click('classic-cup-cancel');assert.doesNotMatch(x.html(),/ROSTER READY/);x.click('classic-cup-start');assert.equal(x.ticket(),undefined);preview(x);x.click('classic-cup-preset','builtin-vintage');assert.doesNotMatch(x.html(),/ROSTER READY/);x.click('classic-cup-start');assert.equal(x.ticket(),undefined);
});
test('active cup blocks entry; abandonment needs confirmation and successful checkpoint',()=>{
 const initial=saved();T.checkpoint(initial,fresh());const x=browser(initial);assert.match(x.html(),/ABANDON CUP/);assert.doesNotMatch(x.html(),/VERIFY AND PREVIEW ROSTER/);x.click('classic-cup-preview');assert.equal(x.ticket(),undefined);x.confirm(false);x.click('classic-tournament-abandon');assert.equal(T.view(x.ui.getTournamentState()).status,'ready');x.confirm(true);x.fail(true);x.click('classic-tournament-abandon');assert.equal(T.view(x.ui.getTournamentState()).status,'ready');x.fail(false);x.click('classic-tournament-abandon');assert.equal(T.view(x.ui.getTournamentState()).status,'abandoned');assert.equal(T.view(T.recover(x.disk(),rows).state).status,'abandoned');assert.match(x.html(),/VERIFY AND PREVIEW ROSTER/);
});
test('failed checkpoint keeps preview; retry starts same locked roster',()=>{
 const x=browser(saved());preview(x);x.fail(true);x.click('classic-cup-start');assert.match(x.html(),/could not be written/);assert.match(x.html(),/ROSTER READY/);assert.equal(x.ui.getTournamentState(),null);assert.equal(x.disk()[T.TEST_SAVE_KEY],undefined);const match=x.ticket().match;x.fail(false);x.click('classic-cup-start');assert.deepEqual(x.ticket().match,match);assert.equal(T.view(x.ui.getTournamentState()).status,'in-match');
});
