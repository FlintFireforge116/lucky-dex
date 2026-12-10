'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data'),D=require(A+'tcg-classic-decks'),B=require(A+'tcg-classic-deck-builder'),CPU=require(A+'tcg-classic-opponents');
const rows=set=>C.CARDS.filter(c=>c.setId===set&&c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));
const opts={sets:['ex12'],focusCardId:'ex12-87',types:['Grass','Lightning']};
for(const style of ['competitive','random'])test(`React focused ${style} deck recovers from mutually exclusive Stadium pool`,()=>{
 const owned=rows('ex12'),r=B.buildDeck(owned,{...opts,style,randomSeed:3});assert.ok(r.ok,JSON.stringify(r.errors));assert.equal(r.cards.length,30);assert.deepEqual(new Set(r.energyTypes),new Set(opts.types));assert.ok(D.readiness({...r,energyMode:'generated'},owned).ok);assert.ok(r.cards.every(id=>C.cardById(id).setId==='ex12'));
 for(const id of ['ex12-67','ex12-46','ex12-87','ex12-82'])assert.ok(r.cards.includes(id),id);
 const mons=r.cards.map(C.cardById).filter(c=>c.kind==='pokemon');assert.ok(mons.length<=22);const stadiums=r.cards.map(C.cardById).filter(c=>c.trainerType==='Stadium');assert.ok(stadiums.length<=2);assert.ok(new Set(stadiums.map(c=>c.name)).size<=1);
 assert.ok(new Set(mons.filter(c=>c.stage==='Basic').map(c=>c.name)).size>=4);
});
test('Sparse rescue does not invent unowned cards, widen Energy or import another set',()=>{
 const owned=rows('ex12').filter(c=>['ex12-67','ex12-46','ex12-87','ex12-82','ex12-73','ex12-76','ex12-72'].includes(c.gameplayId));const r=B.buildDeck(owned,{...opts,style:'competitive'});assert.equal(r.ok,false);assert.ok(r.errors.length);
});
for(const type of ['Fire','Grass','Darkness','Water'])test(`Delta Species ${type} seeded CPU decks stay legal and type-compatible without fixed printing`,()=>{
 for(const seed of [3,11,29]){const r=CPU.generate({sets:['ex11'],type,seed});assert.ok(r.ok,JSON.stringify(r));assert.equal(r.cards.length,30);assert.ok(C.validateDeck(r.cards).ok);assert.ok(r.cards.every(id=>C.cardById(id).setId==='ex11'));assert.ok(r.cards.some(id=>C.cardById(id).kind==='pokemon'&&C.cardById(id).types.includes(type)));assert.equal(D.analyzeDeck(r.cards,r.energyTypes).missingEnergyTypes.length,0);}
});
test('Both Fire Bagon printings remain available when explicitly focused',()=>{for(const focusCardId of ['ex11-57','ex11-58']){const owned=rows('ex11'),r=B.buildDeck(owned,{sets:['ex11'],types:['Fire'],focusCardId,style:'competitive'});assert.ok(r.ok,JSON.stringify(r.errors));assert.ok(D.readiness({...r,energyMode:'generated'},owned).ok);for(const id of [focusCardId,'ex11-53','ex11-14'])assert.ok(r.cards.includes(id));}});
