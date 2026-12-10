'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',core=require(A+'tcgp-battle-core'),classic=require(A+'tcg-classic-battle-data'),p=require(A+'tcgp-battle-planning');
const filler='base1-60';
function scene(viewer='opponent',attacker='base1-7',defender='base1-60'){
 const deck=classic.CLASSIC30_LOANER_DECK,s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:120,firstSide:viewer});s.turnNumber=8;
 for(const w of ['player','opponent']){const b=s.sides[w],refs=(n,z)=>Array.from({length:n},(_,i)=>({uid:w+z+i,cardId:filler}));b.turnCount=4;b.active=core.makePokemonSlot(w===viewer?attacker:defender,1,w+'active');b.bench=[];b.hand=[];b.deck=refs(5,'deck');b.discard=[];b.lostZone=[];b.energyUsed=false;b.energyAvailable=true;b.energyDiscard={};b.energyTypes=['Fighting'];b.energyType='Fighting';b.energySupply=Array(240).fill('Fighting');b.prizes=refs(5,'prize');}
 return s;
}
function scenario(o){const q={};for(const w of ['player','opponent']){const b=o.sides[w];q[w]={deck:Array(b.deckCount).fill(filler),prizes:Array(b.prizes.filter(x=>x===null).length).fill(filler),...(w===o.viewer?{energyTail:Array(b.energySupplyCount-b.energyPreview.length).fill(b.energyTypes[0])}:{hand:Array(b.handCount).fill(filler),energyTypes:['Fighting'],energyType:'Fighting',energySupply:Array(240).fill('Fighting')})};}return q;}
const worlds=(o,seeds=[1,8192])=>seeds.map(seed=>({scenario:scenario(o),seed}));

function clock(now,fn){const old=globalThis.performance;try{globalThis.performance={now};return fn();}finally{globalThis.performance=old;}}


const config={maxMs:2500,maxNodes:128,maxActions:2,maxLines:2,beamWidth:2,reserveExtension:true,riskAware:true,prioritizeActions:true};
function interrupted(s,viewer,opts={},cut=8){const o=p.observe(s,viewer);let calls=0;return clock(()=>++calls>=cut?2100:0,()=>p.planAdaptiveExpert(o,worlds(o),{...config,...opts}));}
function measured(s,viewer,opts={},cut=8){const original=core.applyAction;let calls=0;core.applyAction=(...args)=>{calls++;return original(...args);};try{const report=interrupted(s,viewer,opts,cut);return {report,calls};}finally{core.applyAction=original;}}
for(const viewer of ['opponent','player'])test(viewer+' retry reuses exact sampled transitions without discounting logical nodes',()=>{
 const s=scene(viewer,'base1-7','base1-7'),before=JSON.stringify(s),{report:r,calls}=measured(s,viewer);
 assert.equal(r.achievedTurns,5);assert.equal(r.diagnostics.selectedReducedBreadth,true);assert.ok(r.diagnostics.reusedTransitions>0);assert.equal(calls+r.diagnostics.reusedTransitions,r.diagnostics.expanded);assert.ok(r.diagnostics.transitionCacheEntries<=64);assert.equal(JSON.stringify(s),before);assert.ok(core.legalActions(s,viewer).some(a=>JSON.stringify(a)===JSON.stringify(r.action)));
});
test('cache is scoped to one decision and retains deterministic sampled results',()=>{const s=scene('opponent','base1-7','base1-7'),a=measured(s,'opponent'),b=measured(s,'opponent');assert.deepEqual(a,b);assert.ok(a.report.diagnostics.reusedTransitions>0);});
test('non-risk-aware and non-reserved search remain uncached',()=>{for(const opts of [{riskAware:false},{reserveExtension:false}]){const {report:r,calls}=measured(scene('opponent','base1-7','base1-7'),'opponent',opts);assert.equal(r.diagnostics.reusedTransitions,undefined);assert.equal(calls,r.diagnostics.expanded);}});
test('exhaustion cannot bypass node budget with cached transitions',()=>{const {report:r,calls}=measured(scene('opponent','base1-7','base1-7'),'opponent',{maxNodes:32});assert.equal(r.achievedTurns,4);assert.equal(r.diagnostics.expanded,32);assert.equal(calls+r.diagnostics.reusedTransitions,32);assert.ok(r.diagnostics.reusedTransitions>0);});
test('ample uninterrupted work never exceeds the prefix cache cap',()=>{const s=scene('opponent','base1-7','base1-7');for(const side of ['player','opponent']){const b=s.sides[side];b.bench=Array.from({length:3},(_,i)=>({...core.makePokemonSlot('base1-7',1,side+'bench'+i),benchSlot:i}));}const o=p.observe(s),r=clock(()=>0,()=>p.planAdaptiveExpert(o,worlds(o),{...config,maxNodes:512,beamWidth:4,maxLines:2,maxActions:4}));assert.ok(r.diagnostics.transitionCacheEntries>0);assert.ok(r.diagnostics.transitionCacheEntries<=64);assert.ok(r.diagnostics.expanded<=512);});
