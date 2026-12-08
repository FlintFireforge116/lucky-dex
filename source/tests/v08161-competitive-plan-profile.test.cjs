'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',B=require(A+'tcg-classic-deck-builder'),C=require(A+'tcg-classic-battle-data'),O=require(A+'tcg-deck-optimizer');
const profile=(ids,energy)=>B.competitivePlanProfile(ids.map(C.cardById),energy);
test('same-family spare attackers count as reserves; off-type attacks do not',()=>{
 const one=profile(['base1-47'],['Fighting']),two=profile(['base1-47','base1-47'],['Fighting']),wrong=profile(['base1-47','base1-47'],['Water']);
 assert.equal(one.earlyAttackSlots,1);assert.equal(two.earlyAttackSlots,2);assert.equal(two.components.reserve,8);assert.equal(one.components.reserve,0);assert.equal(wrong.earlyAttackSlots,0);assert.equal(wrong.components.pressure,0);assert.ok(two.score>one.score);
});
test('late Prize gate cannot masquerade as a repeatable early attacker',()=>{
 const p=profile(['sm12-164','sm12-164'],['Psychic','Metal']);assert.equal(p.earlyAttackSlots,0);assert.equal(p.components.reserve,0);assert.equal(p.components.pressure,0);assert.equal(p.components.prizeDurability,0);
});
test('evolution pressure requires a complete in-deck line and correct Energy',()=>{
 assert.equal(profile(['base1-32'],['Psychic']).components.pressure,0);
 assert.ok(profile(['base1-43','base1-32'],['Psychic']).components.pressure>0);
 assert.equal(profile(['base1-43','base1-32'],['Water']).components.pressure,0);
});
test('typed Trainer setup score requires a matching target in the candidate',()=>{
 const valid=profile(['base1-69','sm8-234'],['Grass']),invalid=profile(['base1-43','sm8-234'],['Psychic']);
 assert.ok(valid.setup.basic>0);assert.equal(invalid.setup.basic,0);assert.ok(valid.components.setup>invalid.components.setup);
});
test('Classic Competitive bonus is bounded and does not change legacy, Random or Pocket assessments',()=>{
 const candidate={cards:['base1-47','base1-47','base1-91'],energyTypes:['Fighting']};
 const old=O.evaluate(candidate,'any','classic'),random=O.evaluate(candidate,'any','classic','random'),comp=O.evaluate(candidate,'any','classic','competitive');
 assert.deepEqual(random,old);assert.equal(comp.score,old.score+comp.strategic.score);assert.ok(comp.strategic.score<=85);assert.equal(comp.strategic.approximate,true);
 const pocket={cards:['A1-001','A1-027'],energyTypes:['Grass']};assert.deepEqual(O.evaluate(pocket,'any','pocket','competitive'),O.evaluate(pocket,'any','pocket'));
});
test('candidate comparison uses the strategic assessment only for Classic Competitive',async()=>{
 const candidate={ok:true,cards:['base1-47','base1-47','base1-91'],energyTypes:['Fighting'],archetypeKey:'diglett'};
 for(const style of ['competitive','random']){const result=await O.optimise({format:'classic',options:{style},maxCandidates:1,build:()=>candidate});assert.equal(!!result.assessment.strategic,style==='competitive');assert.equal(result.ranking,result.assessment.score);}
});
