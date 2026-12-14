'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const T=require('../scripts/audit-classic-builder-calibration.cjs'),L=require('../scripts/audit-classic-builder-league.cjs'),A=require('../scripts/audit-deck-battles.cjs');
const old=require('../docs/CLASSIC_BUILDER_LEAGUE_1214hs_EXTENDED.json');
test('calibration targets the original two weak matchups, with independent seeds',()=>{
 assert.deepEqual(T.THEMES,['Fairy','Darkness+Fighting']);for(const t of T.THEMES){assert.equal(T.verifyFrozen(t,old,{builder:old.hashes.revisedBuilder,optimizer:old.hashes.revisedOptimizer,engine:old.hashes.engine,policy:old.hashes.policy}).id,t+'/83');assert.equal(T.frozenPair(t).types.join('+'),t);}
 assert.ok(T.GENERATION_SEEDS.every(s=>!old.settings.generationSeeds.includes(s)));assert.ok(T.BATTLE_SEEDS.every(s=>!old.settings.battleSeeds.includes(s)));assert.throws(()=>T.select('Water'),/Unknown/);assert.throws(()=>T.verifyFrozen('Fairy',old,{...T.hashes(),engine:'changed'}),/fingerprint mismatch/);
});
test('calibration metrics exclude unresolved outcomes and preserve missing observation counts',()=>{
 const g={theme:'Fairy',pairId:'Fairy/1',competitiveSide:'player',actualFirstStyle:'competitive',status:'finished',winnerStyle:'competitive',reason:'prizes',metrics:{competitive:{openingBoardSize:1,firstAnchorAttackOwnTurn:null},random:{openingBoardSize:2,firstAnchorAttackOwnTurn:0}}};
 const r=T.aggregate([g,{...g,status:'action-cap',metrics:{competitive:{openingBoardSize:100}}}]);assert.equal(r.overall.unresolved,1);assert.equal(r.byStart.revised.revised,1);assert.equal(r.byStart.revised.unresolved,1);assert.deepEqual(r.metrics.revised.openingBoardSize,{observed:1,denominator:1,mean:1});assert.deepEqual(r.metrics.revised.firstAnchorAttackOwnTurn,{observed:0,denominator:1,mean:null});assert.deepEqual(r.metrics.reference.firstAnchorAttackOwnTurn,{observed:1,denominator:1,mean:0});
});
test('saved calibration cohorts contain every balanced fixture, distinct seeds and correct outcomes',()=>{
 for(const [theme,stem] of [['Fairy','FAIRY'],['Darkness+Fighting','DARKNESS_FIGHTING']])for(const co of ['fresh','frozen']){
  const r=require('../docs/CLASSIC_BUILDER_CALIBRATION_1214hu_'+co.toUpperCase()+'_'+stem+'.json');assert.equal(r.cohort,co);assert.equal(r.theme,theme);assert.equal(r.games.length,8);assert.deepEqual(r.summary,T.aggregate(r.games));assert.equal(r.summary.overall.complete,true);assert.deepEqual(r.summary.overall.first,{revised:4,reference:4});assert.deepEqual(r.summary.overall.seats,{player:4,opponent:4});assert.ok(r.games.every(g=>!g.error));assert.deepEqual(r.hashes,{builder:old.hashes.revisedBuilder,optimizer:old.hashes.revisedOptimizer,engine:old.hashes.engine,policy:old.hashes.policy});
  const expected=co==='frozen'?T.BATTLE_SEEDS.flatMap(seed=>A.fixtures({id:theme+'/83'},seed)):T.GENERATION_SEEDS.flatMap((seed,i)=>A.fixtures({id:theme+'/'+seed},T.BATTLE_SEEDS[i]));assert.deepEqual(r.games.map(g=>g.id).sort(),expected.map(g=>g.id).sort());
  if(co==='frozen')assert.deepEqual(r.pairs,[T.frozenPair(theme)]);else assert.deepEqual(r.pairs.map(p=>p.seed),T.GENERATION_SEEDS);
  for(const p of r.pairs)for(const d of [p.revised,p.reference])assert.equal(d.selected.reduce((n,c)=>n+c.quantity,0),30);
  assert.equal(r.summary.overall.revised,co==='frozen'?2:theme==='Fairy'?6:4);
 }
});
