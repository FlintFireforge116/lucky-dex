'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const A='../app/src/main/assets/',load=n=>require(A+n),D=load('tcg-classic-battle-data'),T=load('tcg-classic-tournaments'),B=load('tcg-classic-tournament-battle'),C=load('tcgp-battle-core'),AI=load('tcgp-battle-ai'),U=load('tcgp-battle-ui');
const DB=load('tcg-classic-deck-builder');
const fixture=require('../docs/CLASSIC_RANDOM_CHALLENGES_v0.69.1214ew.json').results[0];
const rows=D.CARDS.filter(c=>c.setId==='base1'&&c.battleEnabled&&c.deckEligible&&!c.basicEnergy).map(c=>({gameplayId:c.id,quantity:4}));
const input={id:'fg-cup',name:'Base Set Cup',seed:fixture.seed,ruleset:fixture.ruleset,player:fixture.witness,ownedRows:rows,opponentType:fixture.types[0]||fixture.witness.energyTypes[0]};
function cardIds(s){return [...s.deck,...s.hand,...s.prizes].map(r=>r.cardId).sort();}
function browser(real={tcgpBattle:{decks:[]},tcgClassicBattle:{decks:[],opponentSets:['base1']},profile:{coins:100},cards:{}},storage=new Map()){
 const noop=()=>{},listeners={},elements={};for(const id of ['tcgpBattleEntry','tcgpBattleContent','tcgpBattleView','tcgpBattleBack','tcgpBattleInfo','tcgpBattleHelp','packHome','packStage'])elements[id]={innerHTML:'',hidden:false,addEventListener:(type,fn)=>{if(id==='tcgpBattleContent')listeners[type]=fn;},querySelector:()=>null,querySelectorAll:()=>[],classList:{add:noop,remove:noop}};
 const document={readyState:'complete',body:{classList:{add:noop,remove:noop}},getElementById:id=>elements[id]||null,addEventListener:noop};
 let ticket,editorOptions;
 let disk=JSON.parse(JSON.stringify(real)),failSave=false,confirmed=true,writes=0;const messages=[];const context={document,state:real,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},console,Date,Math:Object.assign(Object.create(Math),{random:()=>17/0x100000000}),Set,Map,WeakMap,Array,Object,Number,String,JSON,RegExp,Promise,setTimeout:()=>1,clearTimeout:noop,addEventListener:noop,confirm:()=>confirmed,
 LuckyDexTCGPBattleLayout:load('tcgp-battle-layout'),LuckyDexTCGPBattleData:load('tcgp-battle-data'),LuckyDexTCGPBattleDecks:load('tcgp-battle-decks'),LuckyDexTCGPBattleCore:C,LuckyDexTCGPBattleAI:AI,LuckyDexTCGPBattleSolo:load('tcgp-battle-solo'),LuckyDexTCGPBattleProgress:load('tcgp-battle-progress'),LuckyDexTCGPDeckWorkspace:load('tcgp-deck-workspace'),LuckyDexClassicTCGDecks:load('tcg-classic-decks'),LuckyDexClassicTCGOpponents:load('tcg-classic-opponents'),LuckyDexClassicSetPicker:load('tcg-classic-set-picker'),LuckyDexClassicTCGBattleData:D,LuckyDexTCGPBattleEffects:load('tcgp-battle-effects'),LuckyDexTCGTestLabDecks:load('tcg-test-lab-decks'),LuckyDexClassicTCGDeckBuilder:DB,LuckyDexClassicTCGTournaments:T,LuckyDexClassicTCGRulesets:load('tcg-classic-rulesets'),LuckyDexClassicTournamentBattle:{...B,begin:(...args)=>(ticket=B.begin(...args)),resume:(...args)=>(ticket=B.resume(...args))},LuckyDexTCGPBattlePlanning:load('tcgp-battle-planning'),LuckyDexTCGPDeckEditor:{close:noop},LuckyDexClassicTCGDeckEditor:{close:noop,open:opts=>{editorOptions=opts;},requestLeave:cb=>{cb();return true;}},showToast:msg=>messages.push(msg),save:()=>{writes++;if(failSave)return false;disk=JSON.parse(JSON.stringify(real));return true;}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,A,'tcgp-battle-ui.js'),'utf8'),context);
 const click=(action,id)=>{const btn={dataset:{tcgpAction:action,id},closest:s=>s==='[data-tcgp-action]'?btn:null};return listeners.click({target:btn});};
 const ui=context.LuckyDexTCGPBattleUI;ui.open();click('format-classic');const normalHtml=elements.tcgpBattleContent.innerHTML;
 return {ui,real,click,normalHtml,storage,writes:()=>writes,editor:()=>editorOptions,confirm:v=>{confirmed=v;},html:()=>elements.tcgpBattleContent.innerHTML,ticket:()=>ticket,disk:()=>structuredClone(disk),fail:value=>{failSave=value;},messages};
}
const R=load('tcg-classic-rulesets'),L=load('tcg-test-lab-decks');
const savedDeck={id:'owned-test',name:'Grass <test>',cards:fixture.witness.cards,energyTypes:fixture.witness.energyTypes,energyMode:'generated'};
function saved(){return {tcgpBattle:{decks:[]},tcgClassicBattle:{decks:[],opponentSets:['base1']},profile:{coins:100},cards:{},[L.SAVE_KEY]:{schema:2,pocket:{decks:[]},classic:{decks:[savedDeck,{...savedDeck,id:'bad',name:'Incomplete',cards:savedDeck.cards.slice(0,2)}],activeDeckId:savedDeck.id,opponent:{opponentSets:['base1']},rulePresets:[{schema:1,id:'custom-1',name:'Custom <cup>',ruleset:fixture.ruleset}]}}};}


function ownedSave(){
 const r=saved(),counts={};for(const id of savedDeck.cards)counts[id]=(counts[id]||0)+1;
 for(const [id,count] of Object.entries(counts)){const c=D.cardById(id),n=id.split('-').at(-1);r.cards[id]={id:'BS-'+n,name:c.name,source:'tcg',setId:'library:BS',setName:'Base Set',setTotal:102,localId:n,count,_librarySetKey:'BS',_libraryCanonicalId:'BS-'+n};}
 r.tcgClassicBattle={decks:[structuredClone(savedDeck)],activeDeckId:savedDeck.id,opponentSets:['base1'],rulePresets:[{schema:1,id:'custom-2',name:'Owned challenge',ruleset:fixture.ruleset}]};return r;
}

function step(html){return [...html.matchAll(/<section class="tcgp-cup-step" data-cup-step="([1-4])"( hidden)?>/g)].filter(m=>!m[2]).map(m=>Number(m[1]));}
function clickStep(x,n){x.click('classic-cup-step',String(n));}
function entry(x){x.click('hub-section','events');x.click('classic-cup-format','classic');clickStep(x,3);x.click('classic-cup-preset','custom-2');x.click('classic-cup-type',input.opponentType);}

const P=load('tcgp-battle-planning'),clone=x=>JSON.parse(JSON.stringify(x));
function fresh(id='gi-cup'){const r=T.create({...input,id});assert.ok(r.ok,JSON.stringify(r));return r.state;}
function side(b){return b.phase==='setup'?b.setupSide:b.phase==='promote'?b.promotionSide:b.phase==='effectChoice'?b.choiceSide:b.activeSide;}
function next(b){const who=side(b),menu=C.legalActions(b,who);assert.ok(menu.length);return [who,b.phase==='setup'?(menu.find(x=>x.type==='setupReady')||menu[0]):AI.chooseAction(b,who,'Beginner',0)||menu[0]];}
function normalized(b){const x=clone(b);delete x.classicOpponent;return x;}
function launch(x){x.click('open-sandbox');x.click('hub-section','events');x.ui.startTournamentRound(fresh());return x.ticket();}
function openLab(x){x.click('open-sandbox');x.click('hub-section','events');return x;}
function playerAction(x){const b=x.ticket().battle;assert.equal(side(b),'player');const [,a]=next(b);x.ui._test.setCurrentBattleForTests(b,[a]);assert.equal(x.ui._test.applyActionIndex(0),true);}

test('replay preserves full battle state, RNG and planner public memory across many actions',()=>{
 const a=B.begin(fresh(),rows),tracker=P.trackBattle(a.battle,'opponent');for(let i=0;i<65&&a.battle.phase!=='finished';i++){const [who,action]=next(a.battle);B.apply(a,who,action);}
 const save={};T.checkpoint(save,a.state,T.TEST_SAVE_KEY,B.journal(a));const restored=T.recover(clone(save),rows);assert.equal(restored.interrupted,false);assert.equal(T.view(restored.state).status,'in-match');let resumedTracker;
 const b=B.resume(restored.state,rows,restored.resume,state=>(resumedTracker=P.trackBattle(state,'opponent')));assert.equal(b.match.matchId,a.match.matchId);assert.deepEqual(normalized(b.battle),normalized(a.battle));assert.deepEqual(resumedTracker.snapshot(),tracker.snapshot());
 if(a.battle.phase!=='finished'){const [who,action]=next(a.battle);B.apply(a,who,action);B.apply(b,who,action);assert.deepEqual(normalized(b.battle),normalized(a.battle));}
});
test('UI action autosave avoids full save, abrupt reload restores exact opening progress',()=>{
 const x=browser();const a=launch(x),writes=x.writes();playerAction(x);const original=normalized(a.battle);assert.equal(x.writes(),writes);assert.equal(x.disk()[T.TEST_SAVE_KEY].resume.actions.length,0);assert.equal(JSON.parse(x.storage.get(B.storageKey(T.TEST_SAVE_KEY))).actions.length,1);
 const y=openLab(browser(x.disk(),x.storage));assert.match(y.html(),/RESUME BATTLE/);y.click('classic-tournament-resume');assert.ok(y.ticket(),y.messages.join(' '));assert.equal(y.ticket().match.matchId,a.match.matchId);assert.deepEqual(normalized(y.ticket().battle),original);
});
test('explicit pause retains match ID and folds autosave into exported profile',()=>{
 const x=browser();const a=launch(x);playerAction(x);const expected=normalized(a.battle);x.ui.close();assert.equal(x.disk()[T.TEST_SAVE_KEY].resume.actions.length,1);assert.equal(T.view(T.recover(x.disk(),rows).state).status,'in-match');
 const y=openLab(browser(x.disk(),new Map()));y.click('classic-tournament-resume');assert.ok(y.ticket(),y.messages.join(' '));assert.equal(y.ticket().match.matchId,a.match.matchId);assert.deepEqual(normalized(y.ticket().battle),expected);
});
test('in-flight result can be replayed and rewarded exactly once; next round drops journal',()=>{
 const save={profile:{coins:100,dust:0}},a=B.begin(fresh('gi-owned'),rows);T.checkpoint(save,a.state,T.OWNED_SAVE_KEY,B.journal(a));for(let i=0;i<3000&&a.battle.phase!=='finished';i++){const who=side(a.battle),menu=C.legalActions(a.battle,who);const action=who==='opponent'&&a.battle.phase==='battle'?(menu.find(x=>x.type==='endTurn')||menu[0]):next(a.battle)[1];B.apply(a,who,action);}assert.equal(a.battle.phase,'finished');assert.equal(a.battle.winner,'player');
 const r=T.recover(clone(save),rows,T.OWNED_SAVE_KEY),b=B.resume(r.state,rows,B.journal(a));assert.equal(b.battle.phase,'finished');const done=B.complete(b.state,b,b.battle);T.checkpoint(save,done,T.OWNED_SAVE_KEY);assert.equal(save.profile.coins,180);assert.equal(save[T.OWNED_SAVE_KEY].resume,undefined);T.checkpoint(save,done,T.OWNED_SAVE_KEY);assert.equal(save.profile.coins,180);
});
test('corrupt, conflicting and stale journals do not silently rewind the match',()=>{
 const a=B.begin(fresh(),rows),base=B.journal(a);const [who,action]=next(a.battle);B.apply(a,who,action);const newer=B.journal(a);assert.deepEqual(B.latestJournal(base,newer),newer);assert.deepEqual(B.latestJournal(newer,base),newer);assert.deepEqual(B.latestJournal(newer,{...base,matchId:'old'}),newer);const bad=clone(newer);bad.actions[0].after[0]++;assert.throws(()=>B.latestJournal(newer,bad),/Conflicting/);assert.throws(()=>B.resume(a.state,rows,bad),/does not match|no longer matches/);assert.throws(()=>B.resume(a.state,rows,{...newer,matchId:'old'}),/mismatched/);assert.throws(()=>B.resume(a.state,rows,{...newer,actions:[{...newer.actions[0],action:{type:'nonsense'}}]}),/Illegal/);
});
test('legacy in-match saves still migrate safely; paused new matches are not interruptions',()=>{
 const save={},a=B.begin(fresh(),rows);T.checkpoint(save,a.state);let recovered=T.recover(save,rows);assert.equal(recovered.interrupted,true);assert.equal(T.view(recovered.state).status,'ready');T.checkpoint(save,a.state,T.TEST_SAVE_KEY,B.journal(a));B.pause(a.state,a,a.battle);recovered=T.recover(save,rows);assert.equal(recovered.interrupted,false);assert.equal(T.view(recovered.state).status,'in-match');assert.equal(recovered.state.events.length,1);assert.throws(()=>B.apply(a,'player',{type:'endTurn'}),/closed/);
});
test('UI can pause and restore a developed battle, not just the opening hand',()=>{
 const x=browser(),a=launch(x);for(let i=0;i<12&&a.battle.phase!=='finished';i++){const [who,action]=next(a.battle);B.apply(a,who,action);}assert.notEqual(a.battle.phase,'setup');assert.notEqual(a.battle.phase,'finished');const expected=normalized(a.battle);x.ui.close();const y=openLab(browser(x.disk(),new Map()));y.click('classic-tournament-resume');assert.ok(y.ticket(),y.messages.join(' '));assert.deepEqual(normalized(y.ticket().battle),expected);
});
test('sidecar failure uses profile save; both writes failing prevents deliberate exit',()=>{
 const storage=new Map(),x=browser(undefined,storage),a=launch(x);storage.set=()=>{throw Error('quota');};const before=x.writes();playerAction(x);assert.equal(x.writes(),before+1);assert.equal(x.disk()[T.TEST_SAVE_KEY].resume.actions.length,1);
 x.fail(true);assert.equal(x.ui.close(),false);assert.equal(x.ui.getTournamentState(),a.state);x.fail(false);x.ui.close();assert.equal(x.ui.getTournamentState(),null);assert.equal(x.disk()[T.TEST_SAVE_KEY].resume.actions.length,1);
});
test('null checkpoint is reported as corruption instead of legacy interruption',()=>{const a=B.begin(fresh(),rows),save={};T.checkpoint(save,a.state,T.TEST_SAVE_KEY,B.journal(a));save[T.TEST_SAVE_KEY].resume=null;assert.equal(T.recover(save,rows).ok,false);});
