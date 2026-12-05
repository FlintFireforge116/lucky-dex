'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const builder=require('../app/src/main/assets/tcg-classic-deck-builder');
const picker=require('../app/src/main/assets/tcg-classic-set-picker');
const types=['Grass','Fire','Water','Lightning','Psychic','Fighting','Darkness','Metal'];
const cards=data.CARDS.filter(c=>c.setId==='sve');
test('SVE has exactly 24 distinct numbered basic Energy prints and no deck slots',()=>{
 const set=data.SETS.find(x=>x.id==='sve');assert.ok(set.complete&&set.energyOnly&&set.mixedOnly);assert.equal(set.cardCount,24);assert.equal(cards.length,24);assert.equal(new Set(cards.map(c=>c.id)).size,24);assert.equal(new Set(cards.map(c=>c.image)).size,24);assert.deepEqual(data.coverage().scarletVioletEnergy,{total:24,enabled:24,deckEligible:0});
 assert.ok(!builder.SET_IDS.includes('sve'));assert.ok(!picker.rows.some(row=>row[0]==='sve'));
});
for(const [i,type] of types.entries())test(type+' all three numbered prints use the same basic Energy type and are rejected as deck cards',()=>{
 for(const n of [i+1,i+9,i+17]){const c=data.cardById('sve-'+n);assert.equal(c.name,'Basic '+type+' Energy');assert.equal(c.kind,'energy');assert.equal(c.energyType,type);assert.equal(c.subtype,type);assert.equal(c.basicEnergy,true);assert.equal(c.specialEnergy,false);assert.equal(c.deckEligible,false);assert.equal(c.battleEnabled,true);assert.deepEqual(c.effect,{type:'noop'});assert.ok(data.validateDeck([c.id]).errors.some(x=>x.includes('cannot occupy a Classic30 deck slot')));}
});
test('SVE collector projection keeps distinct artwork IDs and merges only identical numbered prints',()=>{
 const owned=[{id:'library:sve:001',quantity:2},{setId:'sve',number:'001/24',quantity:1},{gameplayId:'sve-9',quantity:1},{_librarySetKey:'sve',localId:'017',quantity:4},{id:'library:sve:025',quantity:99},{id:'sve-3',source:'tcgp',quantity:99}];
 const rows=data.projectOwnedCards(owned).filter(x=>x.card.setId==='sve');assert.deepEqual(rows.map(x=>[x.gameplayId,x.quantity]),[['sve-1',3],['sve-9',1],['sve-17',4]]);assert.equal(data.cardById('sve-25'),null);
});
test('all 24 collection records project without needing a special Energy mechanic',()=>{
 const rows=data.projectOwnedCards(cards.map(c=>({id:'library:sve:'+c.number.padStart(3,'0'),quantity:1}))).filter(x=>x.card.setId==='sve');assert.equal(rows.length,24);assert.ok(rows.every(x=>x.card.basicEnergy&&x.card.deckEligible===false));
});
