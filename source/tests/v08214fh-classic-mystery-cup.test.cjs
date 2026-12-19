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
 const ui=context.LuckyDexTCGPBattleUI;ui.open();click('format-classic');const normalHtml=elements.tcgpBattleContent.innerHTML;click('open-sandbox');
 return {ui,real,click,normalHtml,confirm:v=>{confirmed=v;},html:()=>elements.tcgpBattleContent.innerHTML,ticket:()=>ticket,disk:()=>structuredClone(disk),fail:value=>{failSave=value;},messages};
}
const R=load('tcg-classic-rulesets'),L=load('tcg-test-lab-decks');
const savedDeck={id:'owned-test',name:'Grass <test>',cards:fixture.witness.cards,energyTypes:fixture.witness.energyTypes,energyMode:'generated'};
function saved(){return {tcgpBattle:{decks:[]},tcgClassicBattle:{decks:[],opponentSets:['base1']},profile:{coins:100},cards:{},[L.SAVE_KEY]:{schema:2,pocket:{decks:[]},classic:{decks:[savedDeck,{...savedDeck,id:'bad',name:'Incomplete',cards:savedDeck.cards.slice(0,2)}],activeDeckId:savedDeck.id,opponent:{opponentSets:['base1']},rulePresets:[{schema:1,id:'custom-1',name:'Custom <cup>',ruleset:fixture.ruleset}]}}};}

const owned=set=>D.CARDS.filter(c=>c.setId===set&&c.battleEnabled&&c.deckEligible!==false&&!c.basicEnergy).map(c=>({gameplayId:c.id,quantity:4}));
const request=(set,seed,count,extra={})=>({id:'mystery-'+seed,seed,sets:[set],count,ownedRows:owned(set),build:(rows,opts)=>DB.buildDeck(rows,opts),...extra});
let cache;
async function sample(){return cache??=await T.rollMystery(request('base1',17,2));}
test('seeded Mystery Cups generate whole legal rosters across all three schedules and rule counts',async()=>{
 for(const [set,seed,count,length] of [['base1',17,2,6],['base1',18,3,4],['base1',19,4,3],['sv1',20,3,6]]){
  const r=seed===17?await sample():await T.rollMystery(request(set,seed,count));assert.ok(r.ok,JSON.stringify(r));const s=r.state;
  assert.equal(s.formatId,'mystery');assert.equal(s.opponents.length,length);assert.equal(Object.keys(s.ruleset).length,count+2);assert.deepEqual(s.ruleset.allowedSets,[set]);assert.deepEqual(s.opponents.map(o=>o.difficulty),T.formatFor(s).tiers);
  for(const d of [s.player,...s.opponents])assert.ok(R.validate(d.cards,s.ruleset,d.energyTypes).ok);
  for(const o of s.opponents){assert.ok(o.energyTypes.includes(o.type));assert.ok(o.cards.some(id=>D.cardById(id).types?.includes(o.type)));}
  if(seed===19)assert.deepEqual(s.opponents.map(o=>o.type),['Water','Water','Water']);
  const re=T.restore(structuredClone(s),owned(set));assert.deepEqual(re,s);
 }
 const a=await sample(),b=await T.rollMystery(request('base1',17,2));assert.deepEqual(a,b);
});
test('roster failures do not yield a partial preview or relax rules; cancellation and impossible inventories fail closed',async()=>{
 let calls=0;const r=await T.rollMystery(request('base1',17,2),()=>{calls++;return {ok:false,error:'fixture failure'};});assert.equal(r.ok,false);assert.equal(r.state,undefined);assert.ok(calls>0);assert.ok(r.attempts<=R.MAX_CHALLENGE_ATTEMPTS);assert.match(r.errors.join(' '),/Last roster failure/);
 let cancel=false;const c=await T.rollMystery(request('base1',17,2,{isCancelled:()=>cancel,onProgress:p=>{if(p.stage==='roster')cancel=true;}}),()=>{throw Error('must not generate');});assert.equal(c.cancelled,true);assert.equal(c.state,undefined);
 const empty=await T.rollMystery(request('base1',17,2,{ownedRows:[]}));assert.equal(empty.ok,false);assert.equal(empty.state,undefined);
});
test('alternate player deck is checked without changing roster; restore and history preserve random schedule',async()=>{
 const s=(await sample()).state,ownedRows=owned('base1'),player={...s.player,cards:s.player.cards.slice().reverse()};const alt=T.mysteryPlayer(s,player,ownedRows);assert.deepEqual(alt.opponents,s.opponents);assert.deepEqual(alt.player.cards,player.cards);assert.throws(()=>T.mysteryPlayer(s,{...player,cards:[]},ownedRows));
 const a=T.startRound(alt,ownedRows);assert.throws(()=>T.mysteryPlayer(a.state,player,ownedRows));const save={};T.checkpoint(save,a.state);const recovered=T.recover(structuredClone(save),ownedRows);assert.ok(recovered.ok&&recovered.interrupted);assert.deepEqual(recovered.state.opponents,s.opponents);
 let cur=recovered.state;for(let i=0;i<s.opponents.length;i++){const a=T.startRound(cur,ownedRows);cur=T.recordResult(a.state,{matchId:a.match.matchId,winner:'player'});}assert.equal(T.view(cur).status,'champion');T.checkpoint(save,cur);assert.equal(T.historySummary(save).runs[0].totalRounds,6);
 assert.throws(()=>T.restore({...structuredClone(s),seed:18},ownedRows));assert.throws(()=>T.restore({...structuredClone(s),opponents:s.opponents.map((o,i)=>i?o:{...o,type:'Fairy'})},ownedRows));
});
const waitForRoll=async x=>{for(let n=0;n<150;n++){if(!x.html().includes('CANCEL ROLL'))return;await new Promise(r=>setTimeout(r,20));}assert.fail('Mystery roll did not settle');};
test('Test Lab roll previews rules and exact roster without saving; generated deck starts real battle',async()=>{
 const x=browser(saved());x.click('classic-cup-format','mystery');x.click('classic-cup-pool','opponents');assert.match(x.html(),/Roll 2 restrictions/);const before=x.disk();x.click('classic-cup-mystery-roll','2');await waitForRoll(x);assert.match(x.html(),/ROSTER READY/);assert.match(x.html(),/View all 30 player cards/);assert.deepEqual(x.disk(),before);x.click('classic-cup-mystery-deck','bad');assert.match(x.html(),/role="alert"/);assert.match(x.html(),/Generated example deck/);x.click('classic-cup-start');const ticket=x.ticket();assert.ok(ticket);assert.equal(ticket.state.formatId,'mystery');assert.equal(ticket.state.opponents.length,6);assert.equal(x.disk().profile.coins,100);assert.deepEqual(ticket.match.player,ticket.state.player);assert.deepEqual(ticket.match.opponent,ticket.state.opponents[0]);
 const y=browser(x.disk());y.click('hub-section','events');assert.match(y.html(),/RESUME BATTLE/);assert.deepEqual(y.ui.getTournamentState().opponents,ticket.state.opponents);
});
test('cancelling a pending roll never installs stale preview or changes saved data',async()=>{
 const x=browser(saved());x.click('classic-cup-format','mystery');x.click('classic-cup-pool','opponents');const before=x.disk();x.click('classic-cup-mystery-roll','2');x.click('classic-cup-cancel');await new Promise(r=>setTimeout(r,50));assert.doesNotMatch(x.html(),/ROSTER READY/);assert.deepEqual(x.disk(),before);assert.equal(x.ticket(),undefined);
});
