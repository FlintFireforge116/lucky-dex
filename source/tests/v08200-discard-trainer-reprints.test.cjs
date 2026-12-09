'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),C=require('../app/src/main/assets/tcg-classic-battle-data'),S=require('../app/src/main/assets/tcg-deck-synergy');
const score=(id,ids,energy)=>S.trainerScore(C.cardById(id),S.context(ids.map(C.cardById),energy));
for(const id of ['sv9-153','me2pt5-195','me2pt5-262'])test(id+' requires N Pokémon and Basic Energy',()=>{a.equal(score(id,['base1-58'],['Lightning']),-Infinity);a.equal(score(id,['sv9-49'],[]),-Infinity);a.ok(Number.isFinite(score(id,['sv9-49'],['Lightning'])));});
for(const id of ['me2-94','me3-117'])test(id+' requires Psychic Pokémon and Basic Psychic Energy',()=>{a.equal(score(id,['base1-58'],['Psychic']),-Infinity);a.equal(score(id,['base1-10'],['Lightning']),-Infinity);a.ok(Number.isFinite(score(id,['base1-10'],['Psychic'])));});
test('Mela retains independent draw payoff',()=>a.ok(Number.isFinite(score('sv4-167',['base1-58'],['Fire']))));
