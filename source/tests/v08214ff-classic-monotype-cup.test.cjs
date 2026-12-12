'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const A='../app/src/main/assets/',load=n=>require(A+n),D=load('tcg-classic-battle-data'),T=load('tcg-classic-tournaments'),B=load('tcg-classic-tournament-battle'),C=load('tcgp-battle-core'),AI=load('tcgp-battle-ai'),U=load('tcgp-battle-ui');
const fixture=require('../docs/CLASSIC_RANDOM_CHALLENGES_v0.69.1214ew.json').results[0];
const rows=D.CARDS.filter(c=>c.setId==='base1'&&c.battleEnabled&&c.deckEligible&&!c.basicEnergy).map(c=>({gameplayId:c.id,quantity:4}));
const input={id:'fa-cup',name:'Base Set Cup',seed:fixture.seed,ruleset:fixture.ruleset,player:fixture.witness,ownedRows:rows,opponentType:fixture.types[0]||fixture.witness.energyTypes[0]};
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
const fixtures=require('../docs/CLASSIC_RANDOM_CHALLENGES_v0.69.1214ew.json').results;
const mono={...input,id:'ff-mono',formatId:'monotype',opponentType:'Grass'};
let entry;
function fresh(){if(!entry){const r=T.create(mono);assert.ok(r.ok,JSON.stringify(r));entry=r.state;}return entry;}
function assertMono(deck,type,rules){assert.ok(R.validate(deck.cards,rules,deck.energyTypes).ok);const pokemon=deck.cards.map(id=>D.cardById(id)).filter(c=>c.kind==='pokemon');assert.ok(pokemon.length);for(const c of pokemon)assert.deepEqual([...new Set(c.types)],[type],c.id);}
test('monotype intersects existing Pokémon restrictions without altering Energy Zone or other rules',()=>{
 const original={...input.ruleset,pokemonTypes:['Grass','Water'],allowedEnergyTypes:['Grass','Water'],maxHP:100};
 const rules=T.effectiveRuleset({...mono,ruleset:original});assert.deepEqual(rules,R.normalize({...original,pokemonTypes:['Grass']}));assert.deepEqual(original.pokemonTypes,['Grass','Water']);
 assert.throws(()=>T.effectiveRuleset({...mono,ruleset:{...original,pokemonTypes:['Water']}}),/conflicts/);
 assert.deepEqual(T.effectiveRuleset({...mono,formatId:'classic',ruleset:original}),R.normalize(original));
});
test('three real monotype rosters have only the selected printed type and legal decks',()=>{
 for(const i of [0,3,6]){const f=fixtures[i],type=f.types[0],ownedRows=D.CARDS.filter(c=>f.ruleset.allowedSets.includes(c.setId)&&c.battleEnabled&&c.deckEligible&&!c.basicEnergy).map(c=>({gameplayId:c.id,quantity:4}));const r=T.create({...mono,id:'ff-'+i,seed:f.seed,ruleset:f.ruleset,player:f.witness,ownedRows,opponentType:type});assert.ok(r.ok,JSON.stringify(r));const s=r.state;assert.deepEqual(s.ruleset.pokemonTypes,[type]);assert.deepEqual(s.opponents.map(o=>o.difficulty),T.TIERS);assertMono(s.player,type,s.ruleset);for(const o of s.opponents)assertMono(o,type,s.ruleset);console.log('Monotype roster:',type,s.opponents.length);}
});
test('off-type player and incompatible preset fail before generation',()=>{
 let n=0;const generate=()=>{n++;throw Error('not expected');};
 const wrong=T.create({...mono,opponentType:'Water'},generate);assert.equal(wrong.ok,false);assert.match(wrong.errors.join(' '),/Printed Pokémon type/);
 const conflict=T.create({...mono,ruleset:{...mono.ruleset,pokemonTypes:['Water']}},generate);assert.equal(conflict.ok,false);assert.match(conflict.errors.join(' '),/conflicts/);assert.equal(n,0);
});
test('an off-type opponent is rejected even if a generator claims success',()=>{
 const other=fixtures[3].witness;let n=0;const r=T.create(mono,opts=>{n++;assert.deepEqual(opts.ruleset.pokemonTypes,['Grass']);return {...other,ok:true};});assert.equal(r.ok,false);assert.equal(r.state,undefined);assert.equal(r.stage,'Beginner');assert.match(r.errors.join(' '),/Printed Pokémon type/);assert.equal(n,1);
});
test('monotype type lock is checked on restore and preserved through battle setup and history',()=>{
 let s=fresh();const save={};for(const mutate of [x=>delete x.ruleset.pokemonTypes,x=>x.ruleset.pokemonTypes=['Grass','Water'],x=>x.opponentType='Water',x=>x.opponents[0].cards=fixtures[3].witness.cards]){const raw=structuredClone(s);mutate(raw);assert.throws(()=>T.restore(raw,rows));}
 for(let i=0;i<4;i++){const ticket=B.begin(s,rows);assert.deepEqual(ticket.match.ruleset.pokemonTypes,['Grass']);assert.deepEqual(cardIds(ticket.battle.sides.opponent),s.opponents[i].cards.slice().sort());T.checkpoint(save,ticket.state);const recovered=T.recover(structuredClone(save),rows);assert.ok(recovered.ok);assert.deepEqual(recovered.state.opponents,s.opponents);const next=T.startRound(recovered.state,rows);s=T.recordResult(next.state,{matchId:next.match.matchId,winner:'player'});T.checkpoint(save,s);}
 assert.equal(T.view(s).status,'champion');const h=T.historySummary(save);assert.equal(h.runs[0].formatId,'monotype');assert.equal(h.runs[0].opponentType,'Grass');assert.equal(h.runs[0].wins,4);
});
test('UI displays the shared type, rejects the wrong deck type, invalidates preview and launches the exact monotype rules',()=>{
 const x=browser(saved());select(x);x.click('classic-cup-format','monotype');assert.match(x.html(),/Required Pokémon type \(both sides\)/);assert.match(x.html(),/All printed Pokémon types: Grass/);x.click('classic-cup-type','Water');x.click('classic-cup-preview');assert.match(x.html(),/Printed Pokémon type/);assert.doesNotMatch(x.html(),/ROSTER READY/);x.click('classic-cup-type','Grass');x.click('classic-cup-preview');assert.match(x.html(),/ROSTER READY/);x.click('classic-cup-type','Water');assert.doesNotMatch(x.html(),/ROSTER READY/);x.click('classic-cup-start');assert.equal(x.ticket(),undefined);x.click('classic-cup-type','Grass');x.click('classic-cup-preview');x.click('classic-cup-start');assert.ok(x.ticket());assert.equal(x.ticket().state.formatId,'monotype');assert.deepEqual(x.ticket().state.ruleset.pokemonTypes,['Grass']);const y=browser(x.disk());assert.deepEqual(y.ui.getTournamentState().ruleset.pokemonTypes,['Grass']);
});
