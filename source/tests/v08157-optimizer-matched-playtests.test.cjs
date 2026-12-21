'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../app/src/main/assets/tcg-deck-optimizer.js'),'utf8');
// Isolated browser-side optimiser with a deterministic engine boundary. Tests
// the real orchestration, not a replacement ranking function. Real battles
// in v069136 and v069137 cover Classic/Pocket engine integration separately.
function fixture(){
 const records=[],outcomes=new Map();let now=0;
 const core={createBattle(opts){records.push(opts);const candidateSide=opts.playerDeck[0]==='benchmark'?'opponent':'player',candidate=(candidateSide==='player'?opts.playerDeck:opts.opponentDeck)[0];let outcome=outcomes.get(candidate)||'player';if(typeof outcome==='function')outcome=outcome(opts,candidateSide);if(candidateSide==='opponent'&&['player','opponent'].includes(outcome))outcome=outcome==='player'?'opponent':'player';return {outcome,phase:'battle',activeSide:'player',turnNumber:1,sides:{player:{prizesTaken:2},opponent:{prizesTaken:0}}}},legalActions(){return [{type:'endTurn'}]},applyAction(b){if(b.outcome==='unfinished')return;if(b.outcome==='deadline'){now=40000;return;}if(b.outcome==='error'){b.phase='finished';b.winner='player';throw Error('injected error');}b.phase='finished';b.winner=b.outcome==='turn-limit'?'opponent':b.outcome;b.reason=b.outcome==='turn-limit'?'turn-limit':'prizes';}};
 const c={LuckyDexDeckSynergy:{report:()=>({enablers:[],payoffs:[],dead:[]}),context:()=>({energy:[]}),metadata:()=>({roles:[]})},LuckyDexTCGPBattleCore:core,LuckyDexTCGPBattleAI:{chooseAction:()=>({type:'endTurn'})},LuckyDexTCGPBattleData:{cardById:()=>null},LuckyDexClassicTCGBattleData:{cardById:()=>null,ENERGY_CODE:{}},setTimeout,Date:{now:()=>now}};
 vm.runInNewContext(source,c);const O=c.LuckyDexDeckOptimizer;
 const deck=id=>({ok:true,cards:[id],energyTypes:['Water'],archetypeKey:id});
 const run=async({seed=2,format='classic',benchmark=true,simulate=true,onProgress,isCancelled,order=['a','b'],options={},calls=[]}={})=>{let i=0;now=0;return O.optimise({format,seed,simulate,maxCandidates:2,options:{style:'competitive',...options},onProgress,isCancelled,build:async(rows,opts)=>(calls.push(opts),i<2?deck(order[i++]):benchmark==='throw'?(()=>{throw Error('benchmark failed')})():benchmark?deck('benchmark'):{ok:false})})};
 return {O,records,outcomes,deck,run};
}
test('all candidates in either format receive identical two-seed mirrored fixtures and benchmark Energy',async()=>{
 for(const format of ['classic','pocket']){const f=fixture();const result=await f.run({format,seed:42});assert.equal(f.records.length,8);const fixtures=result.optimisation.matchSchedule;assert.equal(fixtures.length,4);assert.equal(new Set(fixtures.map(x=>x.seed)).size,2);for(let i=0;i<4;i++){const {seed,candidateSide}=fixtures[i];for(const [j,r] of f.records.slice(i*2,i*2+2).entries()){assert.equal(r.seed,seed);assert.equal(r.firstSide,seed%2?'player':'opponent');assert.equal((candidateSide==='player'?r.playerDeck:r.opponentDeck)[0],['a','b'][j]);assert.equal((candidateSide==='player'?r.opponentDeck:r.playerDeck)[0],'benchmark');assert.equal(r.playerEnergyTypes[0],'Water');assert.equal(r.opponentEnergyTypes[0],'Water');}}assert.equal(result.optimisation.comparablePlaytests,true);assert.equal(result.optimisation.completedPlaytests,2);assert.equal(result.optimisation.completedMatches,8);assert.equal(result.optimisation.matchSeed,42);}
});
test('finished win, loss and genuine draw return exact outcomes, never a prize-progress estimate',async()=>{
 const f=fixture();for(const [winner,score] of [['player',1],['opponent',0],['draw',.5]]){f.outcomes.set('a',winner);const r=await f.O.playtest('classic',f.deck('a'),f.deck('benchmark'),9);assert.equal(r.winRate,score);assert.equal(r.finished,true);assert.equal(r.winner,winner);}
});
test('action cap, deadline, engine error and engine turn-limit do not return a win rate',async()=>{
 for(const reason of ['unfinished','deadline','error','turn-limit']){const f=fixture();f.outcomes.set('a',reason);const r=await f.O.playtest('classic',f.deck('a'),f.deck('benchmark'),9,{maxActions:15,deadline:100});assert.equal(r.winRate,null,reason);if(reason==='unfinished'){assert.equal(r.reason,'action-limit');assert.equal(r.progressScore,.7);assert.equal(r.finished,false);}if(reason==='deadline')assert.equal(r.reason,'deadline');if(reason==='error')assert.ok(r.errors>0);if(reason==='turn-limit')assert.equal(r.reason,'turn-limit');}
});
test('a mixed completed/unfinished cohort ranks by plan only in either candidate order',async()=>{
 for(const order of [['a','b'],['b','a']]){const f=fixture();f.outcomes.set('a','player');f.outcomes.set('b','unfinished');const r=await f.run({order});assert.equal(r.optimisation.completedPlaytests,0);assert.equal(r.optimisation.attemptedMatches,order[0]==='a'?2:1);assert.equal(r.optimisation.seriesStopReason,'action-limit');assert.equal(r.optimisation.comparablePlaytests,false);assert.equal(r.ranking,r.assessment.score);assert.match(r.optimisation.summary,/plan-only ranking/);}
});
test('deadline before later candidate cannot favour the early result',async()=>{
 const f=fixture();f.outcomes.set('a','deadline');const r=await f.run();assert.equal(f.records.length,1);assert.equal(r.optimisation.completedPlaytests,0);assert.equal(r.ranking,r.assessment.score);assert.equal(r.optimisation.comparablePlaytests,false);
});
test('failed benchmark does not substitute first candidate and no simulations run',async()=>{
 for(const benchmark of [false,'throw']){const f=fixture();const r=await f.run({benchmark});assert.equal(f.records.length,0);assert.equal(r.optimisation.matchSeed,null);assert.equal(r.ranking,r.assessment.score);assert.equal(r.optimisation.comparablePlaytests,false);}
});
test('incomplete cohorts never train session history; valid cohorts can learn, plan-only cannot use history',async()=>{
 const f=fixture();f.outcomes.set('b','unfinished');for(let i=0;i<3;i++)await f.run();f.outcomes.set('b','opponent');const a=await f.run();assert.equal(a.cards[0],'a');assert.equal(a.memoryBoost,0);assert.equal(a.ranking,a.assessment.score+50);const b=await f.run({seed:3});assert.equal(b.memoryBoost,0);const c=await f.run({seed:4});assert.equal(c.memoryBoost,15);const p=await f.run({simulate:false});assert.equal(p.memoryBoost,0);assert.equal(p.ranking,p.assessment.score);f.outcomes.set('b','unfinished');const d=await f.run();assert.equal(d.memoryBoost,0);assert.equal(d.ranking,d.assessment.score);
});
test('cancellation during the last match prevents return and learning',async()=>{
 const f=fixture();let stop=false;const r=await f.run({onProgress:p=>{if(p.stage==='matches'&&p.completed===p.total)stop=true;},isCancelled:()=>stop});assert.equal(r,null);const a=await f.run();assert.equal(a.memoryBoost,0);const b=await f.run();assert.equal(b.memoryBoost,0);
});

test('seat inversion scores outcomes relative to the candidate and balances first-player advantage',async()=>{
 const f=fixture();f.outcomes.set('a',(opts,side)=>opts.firstSide===side?'player':'opponent');f.outcomes.set('b','opponent');const r=await f.run();assert.equal(r.cards[0],'a');assert.equal(r.playtest.wins,2);assert.equal(r.playtest.losses,2);assert.equal(r.playtest.winRate,.5);assert.equal(r.ranking,r.assessment.score);assert.match(r.optimisation.summary,/2W\/0D\/2L/);
});
test('one unfinished reversed-seat match invalidates all cohort ranking even after seven completions',async()=>{
 const f=fixture();f.outcomes.set('b',(opts,side)=>side==='opponent'&&opts.seed!==2?'unfinished':'player');const r=await f.run();assert.equal(r.optimisation.completedMatches,7);assert.equal(r.optimisation.attemptedMatches,8);assert.equal(r.optimisation.seriesStopReason,'action-limit');assert.equal(r.optimisation.completedPlaytests,1);assert.equal(r.optimisation.comparablePlaytests,false);assert.equal(r.ranking,r.assessment.score);
});
test('replaying the same or overlapping seed pair cannot accumulate independent history',async()=>{
 const f=fixture();f.outcomes.set('b','opponent');for(const seed of [2,2,(2^0x9e3779b9)>>>0,2]){const r=await f.run({seed});assert.equal(r.memoryBoost,0);}const next=await f.run({seed:3});assert.equal(next.memoryBoost,0);const third=await f.run({seed:4});assert.equal(third.memoryBoost,15);
});
test('zero and xor-collision seeds remain distinct nonzero mirrored pairs',async()=>{
 for(const seed of [0,0x9e3779b9]){const f=fixture(),r=await f.run({seed});const seeds=r.optimisation.matchSchedule.map(x=>x.seed);assert.equal(new Set(seeds).size,2);assert.ok(seeds.every(s=>s>0));}
});

test('current seed pair cannot also contribute to a history adjustment',async()=>{
 const f=fixture();f.outcomes.set('b','opponent');await f.run({seed:2});await f.run({seed:3});const repeat=await f.run({seed:2});assert.equal(repeat.memoryBoost,0);const fresh=await f.run({seed:4});assert.equal(fresh.memoryBoost,15);
});

test('unscoreable first fixture stops remaining matches without ranking or learning evidence',async()=>{
 const f=fixture();f.outcomes.set('a','turn-limit');const r=await f.run();assert.equal(f.records.length,1);assert.equal(r.optimisation.totalMatches,8);assert.equal(r.optimisation.attemptedMatches,1);assert.equal(r.optimisation.completedMatches,0);assert.equal(r.optimisation.seriesStopReason,'turn-limit');assert.equal(r.ranking,r.assessment.score);assert.equal(r.memoryBoost,0);assert.equal(r.optimisation.comparablePlaytests,false);
});

for(const format of ['classic','pocket']) test(`${format}: benchmark does not inherit independent category restrictions`,async()=>{
 const f=fixture(),calls=[],expansionFilters={pokemon:['old'],trainer:['new']},ruleset={allowedSets:['old','new']};
 const result=await f.run({format,calls,options:{expansionFilters,ruleset}});
 assert.equal(calls.length,3);for(const opts of calls.slice(0,2))assert.equal(opts.expansionFilters,expansionFilters);
 assert.equal(Object.hasOwn(calls[2],'expansionFilters'),false);assert.equal(calls[2].ruleset,ruleset);assert.equal(calls[2].style,'random');
 assert.equal(result.optimisation.completedMatches,8);assert.equal(result.optimisation.comparablePlaytests,true);
});
