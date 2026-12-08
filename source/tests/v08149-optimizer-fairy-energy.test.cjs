'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',O=require(A+'tcg-deck-optimizer'),C=require(A+'tcg-classic-battle-data');
const tempo=(cards,energyTypes,format='classic')=>O.evaluate({cards,energyTypes},'any',format).tempo;
test('Classic Whimsicott Light Steps gets tempo credit only when Fairy is configured',()=>{
 const card=C.cardById('xy10-71');assert.equal(card.attacks[0].name,'Light Steps');assert.equal(card.attacks[0].cost,'Y');
 assert.equal(tempo([card.id],['Fairy']),11);
 assert.equal(tempo([card.id],['Psychic']),0);
 assert.equal(tempo([card.id],[]),0);
 assert.equal(tempo([card.id],['Grass','Fairy']),11);
});
test('Cottonee colorless attack remains payable independently of Fairy',()=>{
 assert.equal(tempo(['xy10-70','xy10-71'],['Fairy']),22);
 assert.equal(tempo(['xy10-70','xy10-71'],['Psychic']),11);
});
test('Pocket typed and colorless attacks retain previous tempo scoring',()=>{
 assert.equal(tempo(['A1-001','A1-027'],['Grass'],'pocket'),22);
 assert.equal(tempo(['A1-001','A1-027'],['Psychic'],'pocket'),11);
});
