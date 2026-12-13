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
 LuckyDexTCGPBattleLayout:load('tcgp-battle-layout'),LuckyDexTCGPBattleData:load('tcgp-battle-data'),LuckyDexTCGPBattleDecks:load('tcgp-battle-decks'),LuckyDexTCGPBattleCore:C,LuckyDexTCGPBattleAI:AI,LuckyDexTCGPBattleSolo:load('tcgp-battle-solo'),LuckyDexTCGPBattleProgress:load('tcgp-battle-progress'),LuckyDexTCGPDeckWorkspace:load('tcgp-deck-workspace'),LuckyDexClassicTCGDecks:load('tcg-classic-decks'),LuckyDexClassicTCGOpponents:load('tcg-classic-opponents'),LuckyDexClassicSetPicker:load('tcg-classic-set-picker'),LuckyDexClassicTCGBattleData:D,LuckyDexTCGPBattleEffects:load('tcgp-battle-effects'),LuckyDexTCGTestLabDecks:load('tcg-test-lab-decks'),LuckyDexClassicTCGDeckBuilder:DB,LuckyDexClassicTCGTournaments:T,LuckyDexClassicTCGRulesets:load('tcg-classic-rulesets'),LuckyDexClassicTournamentBattle:{...B,begin:(...args)=>(ticket=B.begin(...args)),resume:(...args)=>(ticket=B.resume(...args))},LuckyDexTCGPBattlePlanning:load('tcgp-battle-planning'),LuckyDexTCGPDeckEditor:{close:noop},LuckyDexClassicTCGDeckEditor:{close:noop},showToast:msg=>messages.push(msg),save:()=>{if(failSave)return false;disk=JSON.parse(JSON.stringify(real));return true;}};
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
test('owned entry and Test Lab switch preserve separate locked rosters',()=>{
 const x=browser(ownedSave());assert.match(x.html(),/Owned collection/);x.click('hub-section','events');x.click('classic-cup-format','classic');assert.match(x.html(),/Owned challenge/);assert.doesNotMatch(x.html(),/Custom &lt;cup&gt;/);
 preview(x);assert.equal(x.disk()[T.OWNED_SAVE_KEY],undefined);x.click('classic-cup-start');const t=x.ticket();assert.ok(t);assert.deepEqual(t.match.player.cards,savedDeck.cards);assert.equal(x.disk()[T.TEST_SAVE_KEY],undefined);assert.equal(x.disk().profile.coins,100);assert.equal(x.disk()[T.OWNED_SAVE_KEY].tournament.opponents.length,4);
 x.click('home');const before=x.disk()[T.OWNED_SAVE_KEY];x.click('open-sandbox');assert.equal(x.ui.getTournamentState(),null);x.click('hub-section','events');assert.match(x.html(),/TEST LAB|Test Lab only/);x.click('classic-cup-preset','custom-1');x.click('classic-cup-type',input.opponentType);x.click('classic-cup-preview');assert.match(x.html(),/ROSTER READY/);x.click('classic-cup-start');assert.ok(x.disk()[T.TEST_SAVE_KEY]);x.click('home');x.click('exit-sandbox');assert.equal(x.ui.getTournamentState().id,before.tournament.id);assert.deepEqual(x.disk()[T.OWNED_SAVE_KEY],before);x.click('hub-section','events');assert.match(x.html(),/RESUME BATTLE/);
});
test('lost ownership after preview rejects entry and external Lab state cannot launch in owned mode',()=>{
 const x=browser(ownedSave());preview(x);delete x.real.cards[savedDeck.cards[0]];x.click('classic-cup-start');assert.match(x.html(),/role="alert"/);assert.equal(x.disk()[T.OWNED_SAVE_KEY],undefined);assert.equal(x.ticket(),undefined);
 const lab=T.create(input);assert.ok(lab.ok);assert.throws(()=>x.ui.startTournamentRound(lab.state),/verified owned-deck preview/);
});
test('restart with missing cards blocks resume but allows abandonment',()=>{
 const x=browser(ownedSave());preview(x);x.click('classic-cup-start');const raw=x.disk();delete raw.cards[savedDeck.cards[0]];const y=browser(raw);y.click('hub-section','events');assert.match(y.html(),/Locked deck is no longer owned/);assert.deepEqual(y.ui.getTournamentState().opponents,x.ticket().state.opponents);y.click('classic-tournament-resume');assert.equal(y.ticket(),undefined);y.click('classic-tournament-abandon');assert.equal(T.view(y.ui.getTournamentState()).status,'abandoned');assert.equal(T.historySummary(y.disk(),T.OWNED_SAVE_KEY).abandoned,1);assert.equal(T.historySummary(y.disk()).total,0);assert.equal(y.disk().profile.coins,100);
});
test('failed owned save retains preview and retry launches same roster',()=>{
 const x=browser(ownedSave());preview(x);x.fail(true);x.click('classic-cup-start');assert.match(x.html(),/could not be written/);assert.equal(x.disk()[T.OWNED_SAVE_KEY],undefined);assert.equal(x.disk()[T.TEST_SAVE_KEY],undefined);const m=x.ticket().match;x.fail(false);x.click('classic-cup-start');assert.deepEqual(x.ticket().match,m);assert.ok(x.disk()[T.OWNED_SAVE_KEY]);
});
test('owned and Lab archives are separate; unknown scope rejected',()=>{
 const x=T.create(input);assert.ok(x.ok);let s=x.state;for(let i=0;i<4;i++){const a=T.startRound(s,rows);s=T.recordResult(a.state,{matchId:a.match.matchId,winner:'player'});}
 const save={};T.checkpoint(save,s,T.OWNED_SAVE_KEY);assert.equal(T.historySummary(save,T.OWNED_SAVE_KEY).championships,1);assert.equal(T.historySummary(save).championships,0);assert.equal(T.recover(save,[],T.OWNED_SAVE_KEY).state.id,s.id);assert.equal(T.recover(save,rows).state,null);assert.throws(()=>T.checkpoint(save,s,'other'),/scope/);
});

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

test('real owned defeat archives in owned history only, no ordinary stats or rewards',()=>{
 const x=browser(ownedSave());preview(x);x.click('classic-cup-start');assert.equal(play(x.ticket().battle,'opponent').winner,'opponent');x.click('close-hand-reveal');assert.match(x.html(),/OWNED TOURNAMENT · NO REWARD THIS ROUND/);assert.match(x.html(),/TOURNAMENT ELIMINATED/);assert.equal(T.historySummary(x.disk(),T.OWNED_SAVE_KEY).eliminations,1);assert.equal(T.historySummary(x.disk()).total,0);assert.equal(x.disk().profile.coins,100);assert.equal(x.disk().tcgClassicBattle.stats.matches,0);
});
test('closing Lab clears stale preview and cannot launch a Lab state as owned',()=>{
 const x=browser(ownedSave());x.click('open-sandbox');x.click('classic-cup-preset','custom-1');x.click('classic-cup-preview');x.click('classic-cup-start');x.click('home');const lab=x.ui.getTournamentState();assert.ok(lab);x.ui.close(true);assert.throws(()=>x.ui.startTournamentRound(lab),/verified owned-deck preview/);x.ui.open();assert.equal(x.ui.getTournamentState(),null);assert.equal(x.disk()[T.OWNED_SAVE_KEY],undefined);
});
test('empty owned inventory cannot roll a Mystery Cup using the Lab library',async()=>{
 const x=browser(saved());x.click('classic-cup-format','mystery');x.click('classic-cup-mystery-roll','2');for(let n=0;n<150&&x.html().includes('CANCEL ROLL');n++)await new Promise(r=>setTimeout(r,20));assert.doesNotMatch(x.html(),/ROSTER READY/);assert.match(x.html(),/role="alert"/);assert.equal(x.disk()[T.OWNED_SAVE_KEY],undefined);assert.equal(x.ticket(),undefined);
});
test('owned Mystery Cup generates only from the actual owned Base Set pool',async()=>{
 const r=ownedSave();for(const c of D.CARDS.filter(c=>c.setId==='base1'&&c.battleEnabled&&c.deckEligible!==false&&!c.basicEnergy)){const n=c.id.split('-').at(-1);r.cards[c.id]={id:'BS-'+n,name:c.name,source:'tcg',setId:'library:BS',setName:'Base Set',setTotal:102,localId:n,count:4,_librarySetKey:'BS',_libraryCanonicalId:'BS-'+n};}
 const x=browser(r);x.click('classic-cup-format','mystery');x.click('classic-cup-mystery-roll','2');for(let n=0;n<500&&x.html().includes('CANCEL ROLL');n++)await new Promise(r=>setTimeout(r,20));assert.match(x.html(),/ROSTER READY/);assert.equal(x.disk()[T.OWNED_SAVE_KEY],undefined);x.click('classic-cup-start');const t=x.ticket();assert.ok(t);assert.equal(t.state.formatId,'mystery');assert.ok(R.validate(t.state.player.cards,t.state.ruleset,t.state.player.energyTypes).ok);const owned=load('tcg-classic-decks').ownedRows(r.cards);assert.ok(R.challengeWitness(owned,t.state.ruleset,{ok:true,...t.state.player}));assert.equal(x.disk()[T.TEST_SAVE_KEY],undefined);
});
