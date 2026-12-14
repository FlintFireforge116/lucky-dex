'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const T=require('../scripts/stress-classic-builder-comparison.cjs');
const B=require('../app/src/main/assets/tcg-classic-deck-builder');
const C=require('../app/src/main/assets/tcg-classic-battle-data');
const pick=(prefix)=>T.matrix([2027]).find(s=>s.id.startsWith(prefix));
test('matrix covers all archetypes, both styles, strict and limited collections with stable distinct seeds',()=>{
 const m=T.matrix([2027,2028]);assert.equal(new Set(m.map(s=>s.id)).size,m.length);assert.deepEqual(m,T.matrix([2027,2028]));
 for(const type of B.ARCHETYPE_TYPES)for(const style of ['random','competitive'])assert.equal(m.filter(s=>s.scope==='full'&&s.types[0]===type&&s.style===style).length,2);
 const s=pick('owned/vintage-one-copy/');assert.ok(T.inventory(s).length);assert.ok(T.inventory(s).every(r=>r.quantity===1&&B.allowedInSetPool(C.cardById(r.gameplayId),s.sets)));assert.equal(T.inventory(pick('reject/empty/')).length,0);
 assert.ok(m.some(s=>s.ruleset?.maxTrainers===0));
});
test('actual fixed comparison audits every candidate and selected restricted deck',async()=>{
 const s=pick('rules/base-grass/competitive/'),r=await T.runOne(s,{fixedCandidates:true,maxCandidates:2});assert.equal(r.status,'generated',JSON.stringify(r));assert.equal(r.attempted,2);assert.ok(r.compared>=1);assert.ok(r.selected.generated);assert.equal(r.selected.issues.length,0);assert.ok(r.candidates.filter(c=>c.generated).every(c=>c.issues.length===0));
});
test('actual impossible collection is rejected; thrown build errors are never expected rejections',async()=>{
 const s=pick('reject/empty/'),r=await T.runOne(s,{fixedCandidates:true,maxCandidates:2});assert.equal(r.status,'expected-rejection');assert.equal(r.attempted,2);assert.equal(r.compared,0);
 const crash=await T.runOne(s,{build(){throw Error('injected crash');}});assert.equal(crash.status,'exception');assert.equal(T.summarize([r,crash]).hardFailures,1);
});
test('audit catches a broken candidate even if the optimiser selects a legal one',async()=>{
 const s=pick('rules/base-grass/random/'),rows=T.inventory(s),good=B.buildDeck(rows,{style:s.style,types:s.types,sets:s.sets,requireSelectedTypes:true,ruleset:s.ruleset,randomSeed:s.seed});assert.ok(good.ok,JSON.stringify(good.errors));
 const bad={...good,cards:good.cards.slice(1)};let n=0;
 const r=await T.runOne(s,{maxCandidates:2,build:()=>n++?good:bad,compare:async({rows,build})=>{build(rows,{randomSeed:1});const selected=build(rows,{randomSeed:2});return {...selected,optimisation:{candidates:2}};}});
 assert.equal(r.status,'invalid');assert.equal(r.selected.issues.length,0);assert.ok(r.candidates[0].issues.length);
});
test('CLI rejects malformed selections and empty reports have no invented timing',()=>{
 for(const args of [['--seeds=0'],['--seeds=2,2'],['--case='],['--fixed=yes'],['--bad'],['--case=x','--case=y']])assert.throws(()=>T.options(args));
 assert.deepEqual(T.options(['--fixed','--seeds=2,3','--case=rules/']).seeds,[2,3]);assert.deepEqual(T.summarize([]).elapsedMs,{p50:null,p95:null,max:null});
});
