'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/';
const O=require(A+'tcg-deck-optimizer'),C=require(A+'tcg-classic-battle-data'),B=require(A+'tcg-classic-deck-builder'),CD=require(A+'tcg-classic-decks'),D=require(A+'tcgp-battle-data'),P=require(A+'tcgp-battle-decks');
for(const format of ['classic','pocket'])test(`${format}: real mixed-expansion CPU playtest`,async()=>{
 const classic=format==='classic',data=classic?C:D,sets=classic?['base1','base2','base3','sv1']:['A1','A2'];
 const rows=data.CARDS.filter(c=>sets.includes(c.setId)&&c.battleEnabled&&c.deckEligible!==false&&!c.basicEnergy&&!c.loaner).map(c=>({gameplayId:c.id,quantity:classic?4:2}));
 const filters=classic?{pokemon:['base1'],trainer:['sv1'],energy:[]}:{pokemon:['A1'],trainer:['A2']};
 const build=classic?B.buildDeck:P.buildQuickDeck,opts={types:[classic?'Lightning':'Grass'],randomSeed:13};
 const candidate=build(rows,{...opts,style:'competitive',expansionFilters:filters}),benchmark=build(rows,{...opts,style:'random'});
 for(const deck of [candidate,benchmark]){assert.ok(deck.ok,JSON.stringify(deck.errors));assert.ok(classic?CD.validateDraft(deck.cards,rows,{requireFull:true}).ok:P.validateLoanerDeck(deck.cards,deck.energyTypes).ok);}
 assert.ok(candidate.cards.every(id=>{const c=data.cardById(id);return c.kind==='pokemon'?filters.pokemon.includes(c.setId):c.kind==='trainer'?filters.trainer.includes(c.setId):!c.specialEnergy;}));
 const before=JSON.stringify([candidate,benchmark]);
 for(const [a,b] of [[candidate,benchmark],[benchmark,candidate]]){const r=await O.playtest(format,a,b,111,{maxActions:80});assert.ok(r.actions>0);assert.equal(r.errors,0);assert.ok(r.actions<=80);if(!r.finished)assert.equal(r.winRate,null);console.log(format,JSON.stringify(r));}
 assert.equal(JSON.stringify([candidate,benchmark]),before);
});
