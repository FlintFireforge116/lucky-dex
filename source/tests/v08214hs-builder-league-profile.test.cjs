'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const L=require('../scripts/audit-classic-builder-league.cjs');
const C=require('../app/src/main/assets/tcg-classic-battle-data');
test('extended league profile is wider and keeps the historical pilot unchanged',()=>{
 const p=L.selectProfile(),e=L.selectProfile('extended');assert.equal(p.sets.length,12);assert.equal(p.cases.length,8);assert.equal(e.sets.length,24);assert.equal(e.cases.length,12);
 assert.equal(new Set(e.sets).size,24);for(const set of e.sets)assert.ok(C.CARDS.some(c=>c.setId===set&&c.battleEnabled&&c.deckEligible!==false),set);
 for(const type of ['Grass','Psychic','Fighting','Metal','Dragon','Fairy','Colorless'])assert.ok(e.cases.some(c=>c.length===1&&c[0]===type),type);
});
test('profile shards partition the original case list without overlap or mutation',()=>{
 const p=L.selectProfile('extended'),shards=[0,3,6,9].map(n=>L.selectProfile('extended',n,3));assert.deepEqual(shards.flatMap(x=>x.cases),p.cases);for(const s of shards)assert.deepEqual(s.sets,p.sets);
 shards[0].sets.pop();shards[0].cases[0][0]='mutated';assert.deepEqual(L.selectProfile('extended'),p);
 assert.throws(()=>L.selectProfile('bad'),/Invalid profile/);for(const [offset,limit] of [[-1,1],[12,1],[9,4],[0,0],[0,1.5]])assert.throws(()=>L.selectProfile('extended',offset,limit),/Invalid case range/);
 assert.deepEqual(L.selectProfile('extended',9).cases,p.cases.slice(9));
});
test('saved extended league covers all cases with balanced starts and no unresolved games',()=>{
 const r=require('../docs/CLASSIC_BUILDER_LEAGUE_1214hs_EXTENDED.json'),p=L.selectProfile('extended');assert.deepEqual(r.settings.sets,p.sets);assert.deepEqual(r.settings.cases,p.cases);assert.equal(r.pairs.length,12);assert.equal(r.games.length,48);assert.equal(new Set(r.games.map(g=>g.id)).size,48);assert.deepEqual(L.summarize(r.games),r.summary);assert.equal(r.summary.complete,true);assert.deepEqual(r.summary.first,{revised:24,reference:24});assert.deepEqual(r.summary.seats,{player:24,opponent:24});
 for(const pair of r.pairs){assert.equal(r.games.filter(g=>g.pairId===pair.id).length,4);for(const deck of [pair.revised,pair.reference])assert.equal(deck.selected.reduce((sum,c)=>sum+c.quantity,0),30);}
 assert.ok(r.games.every(g=>!g.error));assert.equal(r.summary.revised,37);assert.equal(r.summary.reference,11);
});
