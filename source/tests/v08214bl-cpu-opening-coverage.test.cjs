'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const M=require('../scripts/benchmark-cpu-archetypes.cjs'),A='../app/src/main/assets/',core=require(A+'tcgp-battle-core'),P=require(A+'tcgp-battle-planning'),AI=require(A+'tcgp-battle-ai');
function fixture(side='player',name='lightning-tempo'){
 const d=M.archetypes.find(x=>x.name===name),deck=[...d.cards].sort(),s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,playerEnergyTypes:d.energy,opponentEnergyTypes:d.energy,firstSide:side,seed:120,manualPlayerSetup:false}),seed=((120^0x51ed270b^(side==='player'?0x12345678:0x76543210))>>>0)||1;return {s,deck,seed,side};
}
function clock(fn){const old=globalThis.performance;try{globalThis.performance={now:()=>0};return fn();}finally{globalThis.performance=old;}}
const config={maxNodes:128,maxMs:2500,beamWidth:2,maxLines:2,maxActions:5,reserveExtension:true,prioritizeActions:true,riskAware:true,strategicEvaluation:true,openingCoverage:true};
function run({s,deck,seed,side},options={}){const o=P.observe(s,side),priors=P.publicHypotheses(o,seed,2),worlds=P.samplePlanningWorlds(o,{ownDeck:deck,opponentHypotheses:priors},seed,2);return clock(()=>P.planAdaptiveExpert(o,worlds,{...config,...options}));}
for(const side of ['player','opponent'])test(side+' compares two complete five-turn openings instead of a lone pass within the same 128 nodes',()=>{
 const f=fixture(side),before=JSON.stringify(f.s),old=run(f,{openingCoverage:false}),r=run(f);assert.equal(old.action.type,'endTurn');assert.equal(old.plan.candidates.length,1);assert.equal(r.plan.candidates.length,2);assert.equal(r.achievedTurns,5);assert.notEqual(r.action.type,'endTurn');assert.ok(r.plan.candidates.every(c=>c.achievedTurns===5));assert.ok(r.diagnostics.attempts[0].completedRoots>=2);assert.equal(r.diagnostics.attempts[0].comparedRoots,2);assert.ok(r.diagnostics.attempts[0].openingQuotaCuts>0);assert.equal(r.diagnostics.expanded,128);assert.equal(r.diagnostics.expanded,r.diagnostics.attempts.reduce((n,a)=>n+a.expanded,0));assert.ok(core.legalActions(JSON.parse(before),side).some(a=>AI.sameAction(a,r.action)));assert.equal(JSON.stringify(f.s),before);
});
test('opening coverage is also enabled with baseline evaluation, but narrow recovery is not widened',()=>{
 const f=fixture(),base=run(f,{strategicEvaluation:false}),narrow=run(f,{beamWidth:1,maxLines:1});assert.ok(base.diagnostics.attempts[0].completedRoots>=2);assert.equal(narrow.diagnostics.attempts[0].completedRoots,undefined);assert.ok(narrow.diagnostics.expanded<=128);assert.ok((narrow.plan?.candidates.length||0)<=1);
});
test('opening coverage cannot inspect hidden live zones or RNG',()=>{
 const f=fixture('opponent'),before=run(f),trap=x=>new Proxy(x,{get(t,k){if(k==='uid'||k==='cardId')throw Error('private');return Reflect.get(t,k);}});for(const b of Object.values(f.s.sides)){b.deck=b.deck.map(trap);b.prizes=b.prizes.map(trap);}f.s.sides.player.hand=f.s.sides.player.hand.map(trap);Object.defineProperty(f.s,'rngState',{get(){throw Error('private RNG');}});assert.deepEqual(run(f),before);
});
for(const side of ['player','opponent'])test(side+' live quick policy chooses a productive legal planned action',()=>{const {s,deck,seed}=fixture(side),t=P.trackBattle(s,side);try{const session=P.createTacticalSession(deck,seed,'Expert',side,{strategicEvaluation:true,offlineBenchmark:'quick'}),legal=core.legalActions(s,side),a=clock(()=>session.choose(s,legal,0));assert.ok(a&&legal.includes(a));assert.notEqual(a.type,'endTurn');const r=session.summary();assert.equal(r.selected,1);assert.ok(r.achievedTurns>=4);assert.ok(r.expanded<=128);}finally{t.stop();}});
