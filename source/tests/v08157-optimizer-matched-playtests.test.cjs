'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../app/src/main/assets/tcg-deck-optimizer.js'),'utf8');
// Isolated browser-side optimiser with a deterministic engine boundary. Tests
// the real orchestration, not a replacement ranking function. Real battles
// in v069136 and v069137 cover Classic/Pocket engine integration separately.
function fixture(){
 const records=[],outcomes=new Map();let now=0;
 const core={createBattle(opts){records.push(opts);return {outcome:outcomes.get(opts.playerDeck[0])||'player',phase:'battle',activeSide:'player',turnNumber:1,sides:{player:{prizesTaken:2},opponent:{prizesTaken:0}}}},legalActions(){return [{type:'endTurn'}]},applyAction(b){if(b.outcome==='unfinished')return;if(b.outcome==='deadline'){now=40000;return;}if(b.outcome==='error'){b.phase='finished';b.winner='player';throw Error('injected error');}b.phase='finished';b.winner=b.outcome==='turn-limit'?'opponent':b.outcome;b.reason=b.outcome==='turn-limit'?'turn-limit':'prizes';}};
 const c={LuckyDexDeckSynergy:{report:()=>({enablers:[],payoffs:[],dead:[]}),context:()=>({energy:[]}),metadata:()=>({roles:[]})},LuckyDexTCGPBattleCore:core,LuckyDexTCGPBattleAI:{chooseAction:()=>({type:'endTurn'})},LuckyDexTCGPBattleData:{cardById:()=>null},LuckyDexClassicTCGBattleData:{cardById:()=>null,ENERGY_CODE:{}},setTimeout,Date:{now:()=>now}};
 vm.runInNewContext(source,c);const O=c.LuckyDexDeckOptimizer;
 const deck=id=>({ok:true,cards:[id],energyTypes:['Water'],archetypeKey:id});
 const run=async({seed=2,format='classic',benchmark=true,simulate=true,onProgress,isCancelled,order=['a','b']}={})=>{let i=0;now=0;return O.optimise({format,seed,simulate,maxCandidates:2,options:{style:'competitive'},onProgress,isCancelled,build:async()=>i<2?deck(order[i++]):benchmark==='throw'?(()=>{throw Error('benchmark failed')})():benchmark?deck('benchmark'):{ok:false}})};
 return {O,records,outcomes,deck,run};
}
test('all candidates in either format receive identical seed, starting side, benchmark and Energy plan',async()=>{
 for(const format of ['classic','pocket']){const f=fixture();const result=await f.run({format,seed:42});assert.equal(f.records.length,2);for(const r of f.records){assert.equal(r.seed,42);assert.equal(r.firstSide,'opponent');assert.equal(r.opponentDeck[0],'benchmark');assert.equal(r.opponentEnergyTypes[0],'Water');}assert.equal(result.optimisation.comparablePlaytests,true);assert.equal(result.optimisation.completedPlaytests,2);assert.equal(result.optimisation.matchSeed,42);}
});
test('finished win, loss and genuine draw return exact outcomes, never a prize-progress estimate',async()=>{
 const f=fixture();for(const [winner,score] of [['player',1],['opponent',0],['draw',.5]]){f.outcomes.set('a',winner);const r=await f.O.playtest('classic',f.deck('a'),f.deck('benchmark'),9);assert.equal(r.winRate,score);assert.equal(r.finished,true);assert.equal(r.winner,winner);}
});
test('action cap, deadline, engine error and engine turn-limit do not return a win rate',async()=>{
 for(const reason of ['unfinished','deadline','error','turn-limit']){const f=fixture();f.outcomes.set('a',reason);const r=await f.O.playtest('classic',f.deck('a'),f.deck('benchmark'),9,{maxActions:15,deadline:100});assert.equal(r.winRate,null,reason);if(reason==='unfinished'){assert.equal(r.reason,'action-limit');assert.equal(r.progressScore,.7);assert.equal(r.finished,false);}if(reason==='deadline')assert.equal(r.reason,'deadline');if(reason==='error')assert.ok(r.errors>0);if(reason==='turn-limit')assert.equal(r.reason,'turn-limit');}
});
test('a mixed completed/unfinished cohort ranks by plan only in either candidate order',async()=>{
 for(const order of [['a','b'],['b','a']]){const f=fixture();f.outcomes.set('a','player');f.outcomes.set('b','unfinished');const r=await f.run({order});assert.equal(r.optimisation.completedPlaytests,1);assert.equal(r.optimisation.comparablePlaytests,false);assert.equal(r.ranking,r.assessment.score);assert.match(r.optimisation.summary,/plan-only ranking/);}
});
test('deadline before later candidate cannot favour the early result',async()=>{
 const f=fixture();f.outcomes.set('a','deadline');const r=await f.run();assert.equal(f.records.length,1);assert.equal(r.optimisation.completedPlaytests,0);assert.equal(r.ranking,r.assessment.score);assert.equal(r.optimisation.comparablePlaytests,false);
});
test('failed benchmark does not substitute first candidate and no simulations run',async()=>{
 for(const benchmark of [false,'throw']){const f=fixture();const r=await f.run({benchmark});assert.equal(f.records.length,0);assert.equal(r.optimisation.matchSeed,null);assert.equal(r.ranking,r.assessment.score);assert.equal(r.optimisation.comparablePlaytests,false);}
});
test('incomplete cohorts never train session history; valid cohorts can learn, plan-only cannot use history',async()=>{
 const f=fixture();f.outcomes.set('b','unfinished');for(let i=0;i<3;i++)await f.run();f.outcomes.set('b','opponent');const a=await f.run();assert.equal(a.cards[0],'a');assert.equal(a.memoryBoost,0);assert.equal(a.ranking,a.assessment.score+50);const b=await f.run();assert.equal(b.memoryBoost,0);const c=await f.run();assert.equal(c.memoryBoost,15);const p=await f.run({simulate:false});assert.equal(p.memoryBoost,0);assert.equal(p.ranking,p.assessment.score);f.outcomes.set('b','unfinished');const d=await f.run();assert.equal(d.memoryBoost,0);assert.equal(d.ranking,d.assessment.score);
});
test('cancellation during the last match prevents return and learning',async()=>{
 const f=fixture();let stop=false;const r=await f.run({onProgress:p=>{if(p.stage==='matches'&&p.completed===2)stop=true;},isCancelled:()=>stop});assert.equal(r,null);const a=await f.run();assert.equal(a.memoryBoost,0);const b=await f.run();assert.equal(b.memoryBoost,0);
});
