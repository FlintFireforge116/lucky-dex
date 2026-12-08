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


const config={maxMs:2500,maxNodes:256,maxActions:2,maxLines:1,beamWidth:2};
test('incremental fifth turn reuses four-turn prefix with identical complete single-line result',()=>clock(()=>0,()=>{
 const s=scene('opponent','base1-7','base1-7'),o=p.observe(s),w=worlds(o),before=JSON.stringify(s),r=p.planAdaptiveExpert(o,w,config),fresh=p.planExpert(o,w,{horizon:5,maxNodes:152,maxActions:2,maxLines:1,beamWidth:2});
 assert.equal(r.achievedTurns,5);assert.equal(r.diagnostics.attempts[0].expanded,104);assert.equal(r.diagnostics.attempts[1].incremental,true);assert.equal(r.diagnostics.attempts[1].priorExpanded,104);assert.deepEqual(r.plan.stats.stageExpanded,[0,0,0,0,32]);assert.equal(r.diagnostics.expanded,136);assert.deepEqual(r.plan.best,fresh.best);assert.deepEqual(r.plan.candidates,fresh.candidates);assert.equal(JSON.stringify(s),before);
}));
test('small budget extends a completed four-turn plan with fewer nodes than a fresh five-turn search',()=>clock(()=>0,()=>{
 const o=p.observe(scene('opponent','base1-7','base1-7')),r=p.planAdaptiveExpert(o,worlds(o),{...config,maxNodes:20});assert.equal(r.achievedTurns,5);assert.ok(r.diagnostics.expanded<=20);assert.equal(r.diagnostics.attempts[1].incremental,true);assert.equal(r.plan.best.turnSteps.length,5);
}));
test('multiple retained replies are revisited and budget is shared across all branches',()=>clock(()=>0,()=>{
 const o=p.observe(scene('opponent','base1-7','base1-7')),r=p.planAdaptiveExpert(o,worlds(o),{...config,maxLines:2});assert.equal(r.achievedTurns,5);assert.equal(r.plan.stats.stageLines[4]>1,true);assert.equal(r.diagnostics.expanded,256);assert.equal(r.diagnostics.expanded,r.diagnostics.attempts.reduce((n,a)=>n+a.expanded,0));assert.deepEqual(r.plan.stats.stageExpanded.slice(0,4),[0,0,0,0]);
}));
test('node exhaustion preserves an honest four-turn result',()=>clock(()=>0,()=>{
 const o=p.observe(scene('opponent','base1-7','base1-7')),r=p.planAdaptiveExpert(o,worlds(o),{...config,maxNodes:12});assert.equal(r.achievedTurns,4);assert.equal(r.selectedHorizon,4);assert.equal(r.diagnostics.attempts.length,1);assert.ok(r.diagnostics.expanded<=12);
}));
test('new observations and different hypotheses cannot inherit a previous frontier',()=>clock(()=>0,()=>{
 const s=scene('opponent','base1-7','base1-7'),o=p.observe(s),r=p.planAdaptiveExpert(o,worlds(o),config);s.sides.opponent.energyAvailable=false;s.sides.opponent.energyUsed=true;const q=p.observe(s),r2=p.planAdaptiveExpert(q,worlds(q,[7,999]),config);assert.equal(r2.status,'forced-root');assert.equal(r2.diagnostics.expanded,0);assert.equal(r2.diagnostics.attempts.length,0);assert.equal(r.achievedTurns,5);assert.equal(JSON.stringify(r).includes('scenarioSnapshot'),false);assert.equal(JSON.stringify(r).includes('retainedRoots'),false);
}));
test('a deadline during an attempted incremental upgrade keeps the original four-turn plan',()=>{
 const o=p.observe(scene('opponent','base1-7','base1-7')),w=worlds(o);let calls=0;
 const r=clock(()=>++calls>=65?2500:0,()=>p.planAdaptiveExpert(o,w,config));
 assert.equal(r.diagnostics.attempts.length,2);assert.equal(r.diagnostics.attempts[1].incremental,true);assert.equal(r.diagnostics.attempts[1].timeCut,true);assert.equal(r.diagnostics.attempts[1].status,'no-complete-plan');assert.equal(r.selectedHorizon,4);assert.equal(r.achievedTurns,4);assert.equal(r.plan.stats.expanded,104);assert.ok(r.action);
});
