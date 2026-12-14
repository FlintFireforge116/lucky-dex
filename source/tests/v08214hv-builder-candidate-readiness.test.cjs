'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const O=require('../app/src/main/assets/tcg-deck-optimizer');
const cardPlan=energyTypes=>({ok:true,cards:['xy10-70','xy10-71','base1-91'],energyTypes,archetypeKey:'whimsicott'});
test('Classic Competitive keeps different configured Energy plans for the same cards',async()=>{
 const a=cardPlan(['Psychic']),b=cardPlan(['Fairy']);let i=0;
 assert.notEqual(O.candidateFingerprint(a,'classic','competitive'),O.candidateFingerprint(b,'classic','competitive'));
 const result=await O.optimise({format:'classic',options:{style:'competitive'},maxCandidates:2,seed:2,fixedCandidates:true,build:()=>[a,b][i++]});
 assert.equal(result.rankedCandidates,2);assert.deepEqual(result.energyTypes,['Fairy']);assert.ok(result.assessment.tempo>O.evaluate(a,'any','classic','competitive').tempo);
});
test('exact Classic Competitive plan duplicates still collapse, regardless of card order',async()=>{
 const a=cardPlan(['Fairy']),b={...a,cards:[...a.cards].reverse()};let i=0;
 assert.equal(O.candidateFingerprint(a,'classic','competitive'),O.candidateFingerprint(b,'classic','competitive'));
 const result=await O.optimise({format:'classic',options:{style:'competitive'},maxCandidates:2,seed:2,fixedCandidates:true,build:()=>[a,b][i++]});assert.equal(result.rankedCandidates,1);
});
test('legacy Random and Pocket candidate deduplication is unchanged',()=>{
 const a=cardPlan(['Psychic']),b=cardPlan(['Fairy']);for(const [format,style] of [['classic','random'],['pocket','competitive'],['pocket','random']])assert.equal(O.candidateFingerprint(a,format,style),O.candidateFingerprint(b,format,style));
});
test('ordered Energy plans and absent plans are not conflated',()=>{
 const a=cardPlan(['Fairy','Psychic']),b=cardPlan(['Psychic','Fairy']),c=cardPlan([]);assert.notEqual(O.candidateFingerprint(a,'classic','competitive'),O.candidateFingerprint(b,'classic','competitive'));assert.notEqual(O.candidateFingerprint(a,'classic','competitive'),O.candidateFingerprint(c,'classic','competitive'));
});
test('recorded candidate audit retains all distinct plans and balanced battle outcomes',()=>{
 const T=require('../scripts/audit-classic-builder-candidates.cjs'),L=require('../scripts/audit-deck-battles.cjs'),r=require('../docs/CLASSIC_BUILDER_CANDIDATES_1214hv.json');
 assert.equal(r.candidates.length,12);assert.deepEqual(r.summary,T.summarize(r.candidates,r.replays));assert.equal(r.summary.legalCandidates,48);assert.equal(r.summary.battles,36);
 for(const c of r.candidates){assert.equal(new Set(c.candidates.map(v=>[...v.cards].sort().join('|'))).size,4);T.validateCandidates(c);}
 for(const p of r.replays)for(const g of p.games){assert.equal(g.games.length,4);assert.deepEqual(g.games.map(x=>x.id),L.fixtures({id:p.seed+'/'+g.label},9109+p.seed).map(x=>x.id));assert.equal(g.summary.complete,true);}
 assert.deepEqual(r.summary.matchups,{direct:{wins:9,losses:3,draws:0,unresolved:0},baseline:{wins:5,losses:7,draws:0,unresolved:0},alternate:{wins:7,losses:5,draws:0,unresolved:0}});
});
