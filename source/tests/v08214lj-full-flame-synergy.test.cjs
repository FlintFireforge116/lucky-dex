'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../app/src/main/assets/tcg-deck-synergy.js');
const LM=require('../app/src/main/assets/tcg-classic-legend-maker.js');
const fullFlame=LM.cardById('ex12-74'),roselia=LM.cardById('ex12-42'),magby=LM.cardById('ex12-58'),magmar=LM.cardById('ex12-21');
const score=(cards,energy,theme='any')=>S.trainerScore(fullFlame,S.context(cards,energy,theme));
test('Full Flame is a Burn payoff with a hard final-deck board requirement',()=>{
 assert.equal(S.metadata(fullFlame).boardRequirement?.opponentStatusSource,'burn');
 assert.equal(score([],['Grass']),-Infinity);
});
test('Grass Poison pressure and a Burn theme label are not Burn sources',()=>{
 assert.ok(S.metadata(roselia).inflicts.includes('poison'));
 assert.equal(score([roselia,roselia,fullFlame],['Grass']),-Infinity);
 assert.equal(score([roselia],['Grass'],'burn'),-Infinity);
 assert.equal(score([roselia],['Fire']),-Infinity);
 const torkoal=LM.cardById('ex12-27');
 assert.ok(torkoal.types.includes('Fire'));
 assert.equal(score([torkoal],['Fire']),-Infinity);
});
test('the actual Magby Full Flame combo works in any Energy Zone',()=>{
 assert.ok(S.metadata(magby).inflicts.includes('burn'));
 assert.ok(Number.isFinite(score([magby,roselia],['Grass'])));
 assert.ok(Number.isFinite(score([magby,fullFlame],['Water'])));
});
test('Magmar and other Burn inflicters can use Full Flame',()=>{
 assert.ok(Number.isFinite(score([magmar],['Fire'])));
 const colorless={id:'fixture-burn',name:'Colorless Burn fixture',kind:'pokemon',types:['Colorless'],stage:'Basic',attacks:[{name:'Burn',cost:'C',text:'The Defending Pokémon is now Burned.',effect:{type:'status',target:'opponentActive',status:'burn'}}]};
 assert.ok(Number.isFinite(score([colorless],['Grass'])));
});
test('a selected Trainer that inflicts Burn is an eligible source, not a hypothetical opponent or competing Stadium',()=>{
 const t={id:'fixture-burn-trainer',name:'Burn fixture',kind:'trainer',trainerType:'Item',battleFormat:'classic',effect:{type:'status',target:'opponentActive',status:'burn'}};
 assert.ok(Number.isFinite(score([roselia,t],['Grass'])));
 assert.equal(score([roselia,{...t,trainerType:'Stadium'}],['Grass']),-Infinity);
});
