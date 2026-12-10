'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const M=require('../scripts/benchmark-cpu-archetypes.cjs'),A='../app/src/main/assets/',core=require(A+'tcgp-battle-core'),P=require(A+'tcgp-battle-planning'),AI=require(A+'tcgp-battle-ai');
const config={maxNodes:128,maxMs:2500,beamWidth:2,maxLines:2,maxActions:5,reserveExtension:true,prioritizeActions:true,riskAware:true,strategicEvaluation:true,openingCoverage:true};
function fixture(name,side){const d=M.archetypes.find(x=>x.name===name),deck=[...d.cards].sort(),s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,playerEnergyTypes:d.energy,opponentEnergyTypes:d.energy,firstSide:side,seed:120,manualPlayerSetup:false}),seed=((120^0x51ed270b^(side==='player'?0x12345678:0x76543210))>>>0)||1;return {s,deck,seed,side};}
function run({s,deck,seed,side},cut=Infinity,options={}){const o=P.observe(s,side),priors=P.publicHypotheses(o,seed,2),worlds=P.samplePlanningWorlds(o,{ownDeck:deck,opponentHypotheses:priors},seed,2),old=globalThis.performance;let calls=0;try{globalThis.performance={now:()=>{calls++;return (typeof cut==='function'?cut():calls>=cut)?2500:0;}};return P.planAdaptiveExpert(o,worlds,{...config,...options});}finally{globalThis.performance=old;}}
const scenes=['lightning-tempo','psychic-evolution','defensive-control'].flatMap(name=>['player','opponent'].map(side=>[name,side]));
for(const [name,side] of scenes)test(`${name} ${side}: partial fifth turn cannot replace two comparable four-turn roots`,()=>{
 const f=fixture(name,side),before=JSON.stringify(f.s),r=run(f,deadlineAt('second-extension-root')),base=run(f,deadlineAt('before-extension'));const [a,b]=r.diagnostics.attempts;
 assert.equal(a.comparedRoots,2);assert.equal(b.incremental,true);assert.equal(b.comparedRoots,1);assert.equal(b.achievedTurns,5);assert.equal(b.timeCut,true);assert.equal(b.missingRoots,1);assert.equal(b.coverageRejected,true);assert.equal(r.selectedHorizon,4);assert.equal(r.achievedTurns,4);assert.equal(r.plan.candidates.length,2);assert.deepEqual(r.plan,base.plan);assert.ok(core.legalActions(JSON.parse(before),side).some(x=>AI.sameAction(x,r.action)));assert.equal(r.diagnostics.expanded,a.expanded+b.expanded);assert.ok(r.diagnostics.expanded<=128);assert.equal(JSON.stringify(f.s),before);
});
for(const [name,side] of scenes)test(`${name} ${side}: complete fifth-turn comparison is still accepted`,()=>{const r=run(fixture(name,side)),[a,b]=r.diagnostics.attempts;assert.equal(a.comparedRoots,2);assert.equal(b.comparedRoots,2);assert.equal(b.missingRoots,0);assert.equal(b.coverageRejected,false);assert.equal(r.selectedHorizon,5);assert.equal(r.achievedTurns,5);assert.equal(r.plan.candidates.length,2);assert.ok(r.diagnostics.expanded<=128);});
// Freeze time through the complete four-turn base. Trigger the deadline at a
// named planner boundary, not after a catalogue-dependent number of clock reads.
// These are test-only V8 stack frames; no production timing hook is needed.
function deadlineAt(phase){let expired=false,roots=0;return ()=>{
 if(expired)return true;
 const stack=new Error().stack;
 const inUpgrade=/\bat upgrade \(/.test(stack);
 const inExtension=/\bat retain\.extend \(/.test(stack);
 const inExpiry=/\bat expired \(/.test(stack);
 // Exactly one extend frame identifies a root entry, not a recursive reply.
 if(inExtension&&inExpiry&&(stack.match(/\bat extend \(/g)||[]).length===1)roots++;
 if((phase==='before-extension'&&inUpgrade&&!inExtension)||(phase==='inside-extension'&&inExtension&&inExpiry)||(phase==='second-extension-root'&&roots===2))expired=true;
 return expired;
};}
function assertOrdinaryFallback(r){assert.equal(r.status,'four-turn-fallback');assert.equal(r.selectedHorizon,4);assert.equal(r.achievedTurns,4);assert.equal(r.diagnostics.attempts[0].comparedRoots,2);assert.equal(r.plan.candidates.length,2);assert.equal(r.diagnostics.timeCut,true);assert.equal(r.diagnostics.expanded,r.diagnostics.attempts.reduce((n,a)=>n+a.expanded,0));assert.ok(r.diagnostics.expanded<=config.maxNodes);}
test('deadline before extension skips it and preserves both completed four-turn roots',()=>{
 const f=fixture('lightning-tempo','player'),r=run(f,deadlineAt('before-extension'));
 assert.equal(r.diagnostics.attempts.length,1);assert.equal(r.diagnostics.attempts[0].horizon,4);assert.equal(r.diagnostics.attempts[0].timeCut,false);
 assertOrdinaryFallback(r);assert.ok(core.legalActions(f.s,f.side).some(a=>AI.sameAction(a,r.action)));
});
test('no completed extension is an ordinary fallback, not a partial-coverage rejection',()=>{
 const f=fixture('lightning-tempo','player'),base=run(f,deadlineAt('before-extension')),r=run(f,deadlineAt('inside-extension'));
 assert.equal(r.diagnostics.attempts.length,2);const a=r.diagnostics.attempts[1];assert.equal(a.horizon,5);assert.equal(a.incremental,true);assert.equal(a.comparedRoots,0);assert.equal(a.missingRoots,2);assert.equal(a.coverageRejected,false);assert.equal(a.timeCut,true);assertOrdinaryFallback(r);assert.deepEqual(r.plan,base.plan);
});
test('single-root search remains eligible for a fifth turn',()=>{const r=run(fixture('lightning-tempo','player'),Infinity,{beamWidth:1,maxLines:1});assert.equal(r.selectedHorizon,5);assert.equal(r.plan.candidates.length,1);assert.equal(r.diagnostics.attempts[1].missingRoots,0);});
test('guard applies equally to baseline evaluation, and never reads hidden identities',()=>{const f=fixture('lightning-tempo','opponent'),expected=run(f,deadlineAt('second-extension-root')),trap=x=>new Proxy(x,{get(t,k){if(k==='uid'||k==='cardId')throw Error('private');return Reflect.get(t,k);}});for(const b of Object.values(f.s.sides)){b.deck=b.deck.map(trap);b.prizes=b.prizes.map(trap);}f.s.sides.player.hand=f.s.sides.player.hand.map(trap);Object.defineProperty(f.s,'rngState',{get(){throw Error('private RNG');}});assert.deepEqual(run(f,deadlineAt('second-extension-root')),expected);const baseline=run(f,Infinity,{strategicEvaluation:false});assert.equal(baseline.diagnostics.attempts[1].missingRoots,0);});

test('coverage rejection counters survive legal mapping and matched benchmark aggregation',async()=>{const f=fixture('lightning-tempo','player'),tracker=P.trackBattle(f.s,f.side),session=P.createTacticalSession(f.deck,42,'Expert',f.side),legal=core.legalActions(f.s,f.side),action=legal.find(a=>a.type==='endTurn');try{const report={reason:'four-turn-fallback',expanded:110,action:{type:'endTurn'},hasProposal:true,depth:4,extensionAttempts:1,extensionCoverageRejections:1,extensionExpanded:14,timeCut:true};assert.equal(await session.chooseAsync(f.s,legal,0,async()=>report),action);const summary=session.summary();assert.equal(summary.extensionCoverageRejections,1);assert.equal(summary.extensionSelections,0);assert.equal(summary.fourTurnFallback,1);const B=require('../scripts/audit-cpu-tactics.cjs'),g={status:'action-cap',planner:{higher:{enabled:true,...summary},lower:{enabled:true}}};const totals=B.summarize([g,g]);assert.equal(totals.planner.higher.extensionCoverageRejections,2);assert.equal(totals.planner.lower.extensionCoverageRejections,0);assert.equal(totals.unresolved,2);}finally{tracker.stop();}});
