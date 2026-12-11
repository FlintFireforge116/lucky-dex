'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module'),path=require('node:path');
const A='../app/src/main/assets/',core=require(A+'tcgp-battle-core'),P=require(A+'tcgp-battle-planning'),M=require('../scripts/benchmark-cpu-archetypes.cjs');
// Test-only access to private equality helper, without exporting synthetic keys in production.
function helper(){const f=require.resolve(A+'tcgp-battle-planning'),m=new Module(f,module);m.filename=f;m.paths=Module._nodeModulePaths(path.dirname(f));const src=fs.readFileSync(f,'utf8');assert.ok(src.includes('function compactPositionKey()'));const exportAnchor=/return Object\.freeze\(\{(?=[^}\n]*\bcreateWorkerSearch,)/g;assert.equal([...src.matchAll(exportAnchor)].length,1,'expected exactly one planner export object');m._compile(src.replace(exportAnchor,'return Object.freeze({compactPositionKey,'),f);assert.equal(typeof m.exports.compactPositionKey,'function','test-only helper injection failed');return m.exports.compactPositionKey;}
const world=(s,done=false)=>({done,sim:{positionKey:()=>JSON.stringify(s)}});
const original=ws=>'['+ws.map(w=>'['+JSON.stringify(w.done)+','+w.sim.positionKey()+']').join(',')+']';
test('ordered world tuple equality preserves RNG, pending choices, done bits and full serialization',()=>{
 const create=helper(),key=create(),a={rngState:12,hand:['a,b','[0,1]'],pendingChoice:{index:0}},b={...a,rngState:13},c={...a,pendingChoice:{index:1}},d={...a,hand:[...a.hand].reverse()},e={hand:a.hand,rngState:12,pendingChoice:a.pendingChoice};
 const cases=[];for(const x of [a,b,c,d,e])for(const y of [a,b,c,d,e])for(const dx of [true,false])for(const dy of [true,false])cases.push([world(x,dx),world(y,dy)]);
 const seen=new Map(),reverse=new Map();for(const ws of [...cases,...cases.reverse()]){const before=original(ws),after=key(ws);if(seen.has(before))assert.equal(after,seen.get(before));if(reverse.has(after))assert.equal(before,reverse.get(after));seen.set(before,after);reverse.set(after,before);}assert.equal(seen.size,100);assert.equal(reverse.size,100);
});
test('scope isolation, multi-digit IDs and sixteen ordered worlds stay exact',()=>{
 const create=helper(),one=create(),two=create(),a=world({card:'A'}),b=world({card:'B'});assert.equal(one([a,b]),'0,2');assert.equal(two([b,a]),'0,2');assert.equal(one([b,a]),'2,0');
 for(let i=0;i<30;i++)one([world({n:i})]);const ws=Array.from({length:16},(_,i)=>world({n:i},i%2===0));const k=one(ws);assert.equal(k.split(',').length,16);assert.equal(one(ws),k);assert.notEqual(one([...ws].reverse()),k);assert.notEqual(one(ws.slice(1)),k);assert.notEqual(one(ws.map((w,i)=>i===12?{...w,done:!w.done}:w)),k);
});
function fixture(side,name='lightning-tempo'){
 const d=M.archetypes.find(x=>x.name===name),deck=[...d.cards].sort(),s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,playerEnergyTypes:d.energy,opponentEnergyTypes:d.energy,firstSide:side,seed:120,manualPlayerSetup:false}),seed=((120^0x51ed270b^(side==='player'?0x12345678:0x76543210))>>>0)||1,o=P.observe(s,side),worlds=P.samplePlanningWorlds(o,{ownDeck:deck,opponentHypotheses:P.publicHypotheses(o,seed,2)},seed,2);return {s,o,worlds};
}
const expert={maxNodes:256,maxMs:2500,beamWidth:3,maxLines:2,maxActions:5,reserveExtension:true,prioritizeActions:true,riskAware:true,strategicEvaluation:true,openingCoverage:true,checkpointRecovery:true};
for(const side of ['player','opponent']){
 test(side+' compact keys are used by every sampled search horizon, not leaked in reports',()=>{
  const {s,o,worlds}=fixture(side),before=JSON.stringify(s),old=Set.prototype.add,perf=globalThis.performance;let compact=0,large=0;try{Set.prototype.add=function(x){if(typeof x==='string'){if(/^\[\[(?:true|false),\{/.test(x))large++;if(/^\d+(?:,\d+)+$/.test(x))compact++;}return old.call(this,x);};globalThis.performance={now:()=>0};
   const reports=[P.planUncertainCurrentTurn(o,worlds,{maxNodes:96,beamWidth:3,maxActions:5}),P.planTwoTurns(o,worlds,{maxNodes:128,beamWidth:3,maxActions:5,maxLines:2}),P.planThreeTurns(o,worlds,{maxNodes:192,beamWidth:3,maxActions:5,maxLines:2}),P.planAdaptiveExpert(o,worlds,expert)];assert.equal(large,0);assert.ok(compact>0);assert.ok(reports[3].action);assert.ok(reports[3].diagnostics.expanded<=expert.maxNodes);for(const r of reports)assert.ok(!JSON.stringify(r).includes('rngState'));
  }finally{Set.prototype.add=old;globalThis.performance=perf;}assert.equal(JSON.stringify(s),before);
 });
 test(side+' public position key still equals exact JSON without log, fork changes only on step',()=>{const {o,worlds}=fixture(side,'defensive-control'),sim=P.simulate(o,worlds[0].scenario,worlds[0].seed),snapshot=sim.scenarioSnapshot();delete snapshot.log;const k=sim.positionKey(),child=sim.fork();assert.equal(k,JSON.stringify(snapshot));assert.equal(child.positionKey(),k);child.step(child.options().findIndex(x=>x.type==='attach'));assert.notEqual(child.positionKey(),k);assert.equal(sim.positionKey(),k);const after=child.scenarioSnapshot();delete after.log;assert.equal(child.positionKey(),JSON.stringify(after));});
}
