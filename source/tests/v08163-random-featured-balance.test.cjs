'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',B=require(A+'tcg-classic-deck-builder'),C=require(A+'tcg-classic-battle-data'),D=require(A+'tcg-classic-decks');
const card=(id,name,damage=10)=>({id,name,kind:'pokemon',stage:'Basic',hp:50,attacks:[{cost:'C',damage}],setId:'x',image:id});
const draws=(...values)=>()=>{assert.ok(values.length,'unexpected extra draw');return values.shift();};
test('a name with 100 prints receives one ticket, not 100',()=>{
 const roster=[...Array.from({length:100},(_,i)=>card('p'+i,'Pikachu')),card('a','Aron')];
 assert.equal(B.randomFeaturedChoice(roster,draws(.49,.5,.99)).id,'p99');
 assert.equal(B.randomFeaturedChoice(roster,draws(.5,0,0)).id,'a');
});
test('cosmetic variants share one ticket; mechanically different attacks remain separate',()=>{
 const a=card('a','Pikachu'),b={...a,id:'b',setId:'y',rarity:'Rare',image:'new',originalPrintId:'a'},c=card('c','Pikachu',20);
 assert.equal(B.featuredVariantKey(a),B.featuredVariantKey(b));assert.notEqual(B.featuredVariantKey(a),B.featuredVariantKey(c));
 assert.equal(B.randomFeaturedChoice([a,b,c],draws(0,.49,.99)).id,'b');assert.equal(B.randomFeaturedChoice([a,b,c],draws(0,.5,0)).id,'c');
 assert.equal(B.randomFeaturedChoice([b],draws(0,0,0)).id,'b');assert.equal(B.randomFeaturedChoice([],draws()),null);
});
test('actual Jungle Pikachu reprint retains its exact eligible physical identity',()=>{
 const a=C.cardById('base2-60'),b=C.cardById('base6-86');assert.equal(B.featuredVariantKey(a),B.featuredVariantKey(b));
 assert.equal(B.randomFeaturedChoice([b],draws(0,0,0)).id,b.id);
});
const rows=C.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false&&!c.basicEnergy).map(c=>({gameplayId:c.id,quantity:4}));
test('broad Random full-catalogue builds retain legal owned featured cards and Energy filters',()=>{
 for(const [type,seed] of [['Fairy',813],['Water',814],['Lightning',815]]){
 const o={style:'random',types:[type],sets:B.SET_IDS,randomSeed:seed};const r=B.buildDeck(rows,o);assert.ok(r.ok,r.errors.join('; '));assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);assert.ok(r.cards.includes(r.focusCardId));assert.ok(r.energyTypes.includes(type));assert.deepEqual(B.buildDeck(rows,o),r);
 }
});
