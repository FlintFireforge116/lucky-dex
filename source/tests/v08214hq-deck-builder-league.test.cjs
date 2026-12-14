'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const L=require('../scripts/audit-classic-builder-league.cjs'),A=require('../scripts/audit-deck-battles.cjs');
test('builder league balances seats and starting sides',()=>{
 const fs=A.fixtures({id:'Water/13'},795);assert.equal(fs.length,4);assert.equal(new Set(fs.map(f=>f.id)).size,4);
 for(const side of ['player','opponent']){assert.equal(fs.filter(f=>f.competitiveSide===side).length,2);assert.equal(fs.filter(f=>f.firstSide===side).length,2);assert.equal(fs.filter(f=>f.competitiveSide===side&&f.firstSide===side).length,1);}
});
test('builder league does not score an action cap or adjudicated turn limit as a win',()=>{
 const row={pairId:'Water/13',competitiveSide:'player',actualFirstStyle:'competitive',status:'finished',winnerStyle:'competitive',reason:'prizes'};
 assert.equal(L.outcome(row),'revised');assert.equal(L.outcome({...row,winnerStyle:'random'}),'reference');assert.equal(L.outcome({...row,winnerStyle:'draw'}),'draw');assert.equal(L.outcome({...row,reason:'turn-limit'}),'unresolved');assert.equal(L.outcome({...row,status:'action-cap'}),'unresolved');assert.equal(L.outcome({...row,status:'error'}),'unresolved');
 const s=L.summarize([row,{...row,competitiveSide:'opponent',actualFirstStyle:'random',reason:'turn-limit'}]);assert.equal(s.attempted,2);assert.equal(s.revised,1);assert.equal(s.unresolved,1);assert.equal(s.turnLimit,1);assert.equal(s.complete,false);assert.deepEqual(s.first,{revised:1,reference:1});assert.deepEqual(s.seats,{player:1,opponent:1});
});
test('builder league refuses invalid inputs and a missing baseline',async()=>{
 await assert.rejects(L.run({}),/baseline-assets/);await assert.rejects(L.run({reference:'random',generationSeeds:[13,13]}),/Invalid seeds/);await assert.rejects(L.run({reference:'random',difficulty:'Impossible'}),/Invalid audit options/);assert.throws(()=>L.snapshot({ok:false},[],['Water'],['base1']),/invalid deck/);
});
test('recorded pilot preserves all fixtures and excludes unfinished outcomes',()=>{
 for(const [file,expected] of [['BASELINE',32],['RANDOM',16]]){
  const r=require('../docs/CLASSIC_BUILDER_LEAGUE_1214hq_'+file+'.json');assert.equal(r.games.length,expected);assert.equal(new Set(r.games.map(g=>g.id)).size,expected);assert.deepEqual(L.summarize(r.games),r.summary);assert.equal(r.summary.complete,true);assert.equal(r.summary.first.revised,expected/2);assert.equal(r.summary.first.reference,expected/2);assert.equal(r.summary.seats.player,expected/2);assert.equal(r.summary.seats.opponent,expected/2);
  for(const p of r.pairs){assert.equal(r.games.filter(g=>g.pairId===p.id).length,4);for(const row of [p.revised,p.reference])assert.equal(row.selected.reduce((n,c)=>n+c.quantity,0),30);}
 }
});
