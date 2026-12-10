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
const B=require('../scripts/audit-cpu-tactics.cjs');
for(const viewer of ['player','opponent'])test(viewer+' reports the selected narrow plan, including an incremental extension',()=>{
 const r=interrupted(scene(viewer,'base1-7','base1-7'),viewer);assert.equal(r.diagnostics.selectedReducedBreadth,true);assert.equal(r.achievedTurns,5);assert.equal(r.diagnostics.attempts.filter(a=>a.reducedBreadth&&!a.incremental).length,1);
});
test('normal wide selection and exhausted budget do not claim recovered selection',()=>{
 const o=p.observe(scene('opponent','base1-7','base1-7'));const a=clock(()=>0,()=>p.planAdaptiveExpert(o,worlds(o),{...config,maxNodes:512}));assert.ok(a.action);assert.equal(a.diagnostics.selectedReducedBreadth,false);let calls=0;const b=clock(()=>++calls>=8?2500:0,()=>p.planAdaptiveExpert(o,worlds(o),config));assert.equal(b.diagnostics.selectedReducedBreadth,false);assert.equal(b.diagnostics.timeCut,true);
});
for(const viewer of ['player','opponent'])test(viewer+' worker result counts work and only actually mapped selections',async()=>{
 const d=classic.CLASSIC30_LOANER_DECK,s=core.createBattle({format:'classic',playerDeck:d,opponentDeck:d,seed:120,firstSide:viewer}),tracker=p.trackBattle(s,viewer),session=p.createTacticalSession(d,42,'Expert',viewer),legal=core.legalActions(s,viewer),action=legal.find(a=>a.type==='endTurn');assert.ok(action);assert.ok(legal.length>1);
 try{const report={reason:'four-turn-fallback',expanded:20,action:{type:'endTurn'},hasProposal:true,depth:4,recoveryAttempts:1,recoveryExpanded:12,recoverySelection:true,timeCut:true};const selected=await session.chooseAsync(s,legal,0,async()=>report);assert.equal(selected,action);let x=session.summary();assert.equal(x.recoveryAttempts,1);assert.equal(x.recoverySelections,1);assert.equal(x.recoveryExpanded,12);assert.equal(x.timeCutSearches,1);assert.equal(x.depthCounts[4],1);
 const rejected=await session.chooseAsync(s,legal,1,async()=>({...report,action:{type:'attack',attackIndex:999}}));assert.equal(rejected,null);x=session.summary();assert.equal(x.recoveryAttempts,2);assert.equal(x.recoverySelections,1);assert.equal(x.recoveryExpanded,24);assert.equal(x.timeCutSearches,2);assert.equal(x.fallback,1);assert.equal(x.reasons.unmapped,1);
 }finally{tracker.stop();}
});
test('matched benchmark aggregates recovery counts without counting incomplete outcomes as wins',()=>{
 const g={status:'action-cap',planner:{higher:{enabled:true,recoveryAttempts:2,recoverySelections:1,recoveryExpanded:20,timeCutSearches:2},lower:{enabled:true,recoveryAttempts:1,recoverySelections:0,recoveryExpanded:5,timeCutSearches:1}}};const s=B.summarize([g,g]);assert.equal(s.planner.higher.recoveryAttempts,4);assert.equal(s.planner.higher.recoverySelections,2);assert.equal(s.planner.higher.recoveryExpanded,40);assert.equal(s.planner.higher.timeCutSearches,4);assert.equal(s.planner.lower.recoveryAttempts,2);assert.equal(s.unresolved,2);assert.deepEqual(s.wins,{higher:0,lower:0,draw:0});
});
