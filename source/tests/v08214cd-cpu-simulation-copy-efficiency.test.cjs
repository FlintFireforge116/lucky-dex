'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const M=require('../scripts/benchmark-cpu-archetypes.cjs'),A='../app/src/main/assets/',core=require(A+'tcgp-battle-core'),P=require(A+'tcgp-battle-planning');
const copy=x=>JSON.parse(JSON.stringify(x));
const config={maxNodes:256,maxMs:2500,beamWidth:3,maxLines:2,maxActions:5,reserveExtension:true,prioritizeActions:true,riskAware:true,strategicEvaluation:true,openingCoverage:true,checkpointRecovery:true};
function fixture(side,name='lightning-tempo'){
 const d=M.archetypes.find(x=>x.name===name),deck=[...d.cards].sort(),s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,playerEnergyTypes:d.energy,opponentEnergyTypes:d.energy,firstSide:side,seed:120,manualPlayerSetup:false}),seed=((120^0x51ed270b^(side==='player'?0x12345678:0x76543210))>>>0)||1,o=P.observe(s,side),worlds=P.samplePlanningWorlds(o,{ownDeck:deck,opponentHypotheses:P.publicHypotheses(o,seed,2)},seed,2);
 return {s,o,worlds,sim:()=>P.simulate(o,worlds[0].scenario,worlds[0].seed)};
}
for(const side of ['player','opponent']){
 test(side+' clones only the selected action together with normalized state, for every root choice',()=>{
  const {sim}=fixture(side),root=sim(),menu=root.options(),before=root.scenarioSnapshot(),old=globalThis.structuredClone;let count=0;assert.ok(menu.length>1);
  try{globalThis.structuredClone=x=>{if(x?.state){assert.ok(!('actions'in x));assert.ok(x.action?.type);count++;}return old(x);};
   for(const [i,a] of menu.entries()){const child=root.fork(),direct=copy(before),legal=core.legalActions(direct,side);assert.deepEqual(copy(legal[i]),a);core.applyAction(direct,side,legal[i]);child.step(i);assert.deepEqual(child.scenarioSnapshot(),copy(direct));assert.deepEqual(root.scenarioSnapshot(),before);}
   assert.equal(count,menu.length);
  }finally{globalThis.structuredClone=old;}
 });
 test(side+' selected action retains normalized-state aliases, sibling and menu remain detached',()=>{
  const root=fixture(side).sim(),legal=core.legalActions,apply=core.applyAction,original=globalThis.structuredClone;let applied=false;
  try{core.legalActions=(state,who)=>{const a=legal(state,who);a[0].testAlias=state.sides[who].active;return a;};
   core.applyAction=(state,who,a)=>{assert.equal(a.testAlias,state.sides[who].active);delete a.testAlias;applied=true;return apply(state,who,a);};
   const before=root.scenarioSnapshot(),menu=root.options(),child=root.fork();menu[0].testAlias.damage=999;child.step(0);assert.ok(applied);assert.deepEqual(root.scenarioSnapshot(),before);assert.notEqual(root.options()[0].testAlias.damage,999);
  }finally{core.legalActions=legal;core.applyAction=apply;globalThis.structuredClone=original;}
 });
 test(side+' invalid index and unavailable or failing structuredClone leave parent untouched and preserve transition',()=>{
  const root=fixture(side,'defensive-control').sim(),before=root.scenarioSnapshot(),key=root.positionKey(),i=root.options().findIndex(x=>x.type==='attach');assert.ok(i>=0);const expected=root.fork();expected.step(i);const old=globalThis.structuredClone;
  try{for(const bad of [-1,0.5,999,NaN]){assert.throws(()=>root.step(bad),/invalid legal action index/);assert.deepEqual(root.scenarioSnapshot(),before);assert.equal(root.positionKey(),key);}
   for(const fallback of [undefined,()=>{throw Error('unsupported');}]){globalThis.structuredClone=fallback;const child=root.fork();child.step(i);assert.deepEqual(child.scenarioSnapshot(),expected.scenarioSnapshot());assert.equal(child.positionKey(),expected.positionKey());}
  }finally{globalThis.structuredClone=old;}assert.deepEqual(root.scenarioSnapshot(),before);
 });
 test(side+' interrupted search reuses private canonical menus and preserves comparable horizons',()=>{
  const {s,o,worlds}=fixture(side),before=JSON.stringify(s),stringify=JSON.stringify,legal=core.legalActions,perf=globalThis.performance;let menus=0,calls=0,expired=false,r;
  try{JSON.stringify=(x,...args)=>{if(Array.isArray(x)&&x.length&&x.every(v=>v&&typeof v.type==='string'))menus++;return stringify(x,...args);};core.legalActions=(...args)=>{calls++;return legal(...args);};
   // Expire only the reserved first attempt, before its first reply search.
   // The remaining 400 ms is available to the narrow recovery attempt.
   globalThis.performance={now:()=>{if(!expired&&/\bat descend \(/.test(new Error().stack))expired=true;return expired?2100:0;}};
   r=P.planAdaptiveExpert(o,worlds,config);
  }finally{JSON.stringify=stringify;core.legalActions=legal;globalThis.performance=perf;}
  assert.ok(r.diagnostics.attempts.some(x=>x.reducedBreadth));assert.ok(r.diagnostics.reusedTransitions>0);assert.ok(r.action);assert.ok(r.diagnostics.expanded<=config.maxNodes);assert.equal(menus,calls+worlds.length,`menu serializations ${menus}, reconciliations ${calls}`);assert.equal(JSON.stringify(s),before);
 });
}
