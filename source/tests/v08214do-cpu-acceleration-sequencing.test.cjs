'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',core=require(A+'tcgp-battle-core'),classic=require(A+'tcg-classic-battle-data'),p=require(A+'tcgp-battle-planning'),effects=require(A+'tcgp-battle-effects');
const deck=classic.CLASSIC30_LOANER_DECK,other=w=>w==='player'?'opponent':'player',filler='base1-60';
function scene(viewer='opponent',id='base1-7'){
 const s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:120,firstSide:viewer});s.turnNumber=8;
 for(const who of ['player','opponent']){const b=s.sides[who],refs=(n,z)=>Array.from({length:n},(_,i)=>({uid:who+z+i,cardId:filler}));b.turnCount=4;b.active=core.makePokemonSlot(who===viewer?id:'base1-60',1,who+'active');b.bench=[];b.hand=[];b.deck=refs(5,'deck');b.discard=[];b.lostZone=[];b.energyUsed=false;b.energyAvailable=true;b.energyDiscard={};b.energyTypes=['Fighting'];b.energyType='Fighting';b.energySupply=Array(240).fill('Fighting');b.prizes=refs(5,'prize');}
 return s;
}
function bench(s,who,id){const slot=core.makePokemonSlot(id,1,who+'-b'+s.sides[who].bench.length);slot.benchSlot=s.sides[who].bench.length;s.sides[who].bench.push(slot);return slot;}
function scenario(o){const q={};for(const who of ['player','opponent']){const b=o.sides[who];q[who]={deck:Array(b.deckCount).fill(filler),prizes:Array(b.prizes.filter(x=>x===null).length).fill(filler),...(who===o.viewer?{energyTail:Array(b.energySupplyCount-b.energyPreview.length).fill(b.energyTypes[0])}:{hand:Array(b.handCount).fill(filler),energyTypes:['Fighting'],energyType:'Fighting',energySupply:Array(240).fill('Fighting')})};}return q;}
function hand(s,w,...ids){s.sides[w].hand=ids.map((cardId,i)=>({uid:w+'hand'+i,cardId}));}
function simFor(s,change){const o=p.observe(s,s.activeSide),q=scenario(o);if(change)change(q);return p.simulate(o,q,71);}
const AI=require(A+'tcgp-battle-ai'),B=require('../scripts/audit-cpu-tactics.cjs');
function fixture(w,id='sv1-86'){
 const s=scene(w,'sv4-58'),b=s.sides[w];b.active.energy={Psychic:2};b.energyUsed=true;b.energyAvailable=false;b.energyDiscard={Psychic:2};bench(s,w,id);bench(s,w,'sv1-84');s.sides[other(w)].active=core.makePokemonSlot('sv4-58',1,other(w)+'active');return s;
}
function menu(s,w){return core.legalActions(s,w);}
function use(s,w,pred){const a=menu(s,w).find(pred);assert.ok(a,JSON.stringify(menu(s,w)));core.applyAction(s,w,a);return a;}
const root=a=>a.type==='ability'&&classic.cardById(a.cardId)?.name==='Gardevoir ex';
const play=(sim,pred)=>{const i=sim.options().findIndex(pred);assert.ok(i>=0,JSON.stringify(sim.options()));sim.step(i);};

const transfer=a=>a.type==='attack'&&a.attackIndex===0;
function transferFixture(w){const s=fixture(w);s.sides[w].active.energy={Psychic:1};return s;}
function choose(s,w,sim,n){const live=menu(s,w),options=sim.options(),a=AI.chooseAction(s,w,'Expert',n);assert.ok(a);const value=p.transferChargeChoicePriority(s,w,a);assert.notEqual(value,null,JSON.stringify({a,pending:s.pendingChoice,keys:Object.keys(s.pendingChoice.effect),side:s.choiceSide}));assert.equal(value,Math.max(...live.map(x=>p.transferChargeChoicePriority(s,w,x))));const i=options.findIndex(x=>AI.sameAction(x,a));assert.ok(i>=0,JSON.stringify({a,options}));assert.equal(sim.orderScore(options[i],true),Math.max(...options.map(x=>sim.orderScore(x,true))));assert.equal(sim.orderScore(options[i],false),25);core.applyAction(s,w,a);sim.step(i);return a;}
for(const w of ['player','opponent']){
 test(w+' Transfer Charge retrieves both discarded Energy instead of skipping and unlocks Photon Kinesis',()=>{const s=transferFixture(w),b=s.sides[w],sim=simFor(s);use(s,w,transfer);play(sim,transfer);const start=s.turnNumber;for(let i=0;i<2;i++){assert.equal(s.pendingChoice.effect.stage,'source');assert.ok(!choose(s,w,sim,i*2+1).choiceSkip);assert.equal(s.pendingChoice.effect.stage,'target');const a=choose(s,w,sim,i*2+2);assert.equal(a.choiceTarget,'active');assert.equal(b.energyDiscard.Psychic,1-i);assert.equal(sim.scenarioSnapshot().sides[w].energyDiscard.Psychic,1-i);}assert.equal(b.active.energy.Psychic,3);assert.equal(b.active.damage,0);assert.equal(s.turnNumber,start+1);assert.equal(sim.summary().completedTurns,1);});
 test(w+' Transfer Charge ranks without inspecting hidden cards and rejects unrelated pending effects',()=>{const s=transferFixture(w);use(s,w,transfer);const a=menu(s,w).find(x=>!x.choiceSkip),v=p.transferChargeChoicePriority(s,w,a);assert.ok(v>0);const before=JSON.stringify(s);assert.equal(p.transferChargeChoicePriority(s,w,a),v);assert.equal(JSON.stringify(s),before);for(const b of Object.values(s.sides))for(const r of b.deck)Object.defineProperty(r,'cardId',{get(){throw Error('hidden deck');}});s.sides[other(w)].hand=[{get cardId(){throw Error('hidden hand');}}];assert.equal(p.transferChargeChoicePriority(s,w,a),v);s.pendingChoice.resume='ability';assert.equal(p.transferChargeChoicePriority(s,w,a),null);});
 test(w+' Transfer Charge accepts physical Psychic discard and reevaluates each target',()=>{const s=transferFixture(w),b=s.sides[w];b.energyDiscard={};b.discard=[{uid:'physical',cardId:'base1-101'}];assert.equal(classic.cardById('base1-101').subtype,'Psychic');use(s,w,transfer);assert.equal(s.pendingChoice.kind,'option');const a=AI.chooseAction(s,w,'Expert',1);assert.ok(!a.choiceSkip);core.applyAction(s,w,a);const target=AI.chooseAction(s,w,'Expert',2);assert.equal(target.choiceTarget,'active');core.applyAction(s,w,target);assert.equal(b.active.energy.Psychic,2);assert.equal(b.discard.length,0);});
 test(w+' zero-fuel and foreign-side choices are not rewarded',()=>{const s=transferFixture(w);use(s,w,transfer);const a=menu(s,w).find(x=>!x.choiceSkip);s.sides[w].energyDiscard={};assert.equal(p.transferChargeChoicePriority(s,w,a),-1);assert.equal(p.transferChargeChoicePriority(s,w,{type:'effectChoice',choiceSkip:true}),0);assert.equal(p.transferChargeChoicePriority(s,other(w),a),null);});
}
for(const w of ['player','opponent'])test(w+' productive Psychic Embrace setup survives the bounded opening search without a larger budget',()=>{
 const s=fixture(w),b=s.sides[w];b.energyDiscard.Psychic=1;s.sides[other(w)].active.damage=130;bench(s,other(w),'base1-60');hand(s,w,'base1-91','base1-7','base1-58');
 const o=p.observe(s,w),q=scenario(o),worlds=[{scenario:q,seed:71},{scenario:q,seed:72}],clock=globalThis.performance;let result;
 try{globalThis.performance={now:()=>0};result=p.planAdaptiveExpert(o,worlds,{maxNodes:512,maxMs:2500,beamWidth:2,maxActions:5,maxLines:2,prioritizeActions:true,riskAware:true,strategicEvaluation:true,openingCoverage:true});}finally{globalThis.performance=clock;}
 assert.ok(result.diagnostics.attempts.some(a=>a.accelerationSetupRetained>0),JSON.stringify(result.diagnostics));assert.ok(result.action,JSON.stringify(result));assert.ok(result.diagnostics.expanded<=512);assert.ok(menu(s,w).some(a=>AI.sameAction(a,result.action)));assert.ok(result.achievedTurns>=4,JSON.stringify(result));
});
