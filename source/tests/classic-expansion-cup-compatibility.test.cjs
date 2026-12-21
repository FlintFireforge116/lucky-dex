'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',c=require(A+'tcg-classic-battle-data'),b=require(A+'tcg-classic-deck-builder'),r=require(A+'tcg-classic-rulesets'),p=require(A+'tcgp-battle-progress'),pd=require(A+'tcgp-battle-data'),pk=require(A+'tcgp-battle-decks');
const sets=['ex5','ex7','ex9','ex10','ex16'],ids=['ex5-73','ex5-34','ex10-71','ex10-10'];
const rows=q=>c.CARDS.filter(x=>sets.includes(x.setId)&&x.battleEnabled&&(x.kind==='trainer'||ids.includes(x.id))).map(x=>({gameplayId:x.id,quantity:ids.includes(x.id)?q:4}));
const opts={types:['Water'],style:'competitive',randomSeed:13,expansionFilters:{pokemon:sets}};
test('independent multi-set Pokémon restriction rejects thin roster',()=>{const out=b.buildDeck(rows(1),opts);assert.equal(out.ok,false);assert.match(out.errors.join(' '),/8 Pokémon and 4 opening Basics/);});
test('independent restriction and Cup rules retain reliable roster',()=>{const out=b.buildDeck(rows(3),{...opts,ruleset:{allowedSets:sets}});assert.ok(out.ok,out.errors.join(' '));assert.ok(r.validate(out.cards,{allowedSets:sets},out.energyTypes).ok);const mons=out.cards.map(c.cardById).filter(x=>x.kind==='pokemon');assert.ok(mons.length>=8);assert.ok(mons.filter(x=>x.stage==='Basic').length>=4);});
test('Pocket unrestricted preferences cannot override Cup expansion or loaner restrictions',()=>{const f=p.cupFormat('space-time'),allows=pk.compileExpansionFilters({});const wrong=pd.CARDS.find(x=>x.kind==='pokemon'&&x.setId==='A1'&&x.battleEnabled);for(const card of [wrong,pd.cardById('BASIC-POKE-BALL')]){assert.ok(allows(card));assert.equal(p.cupAllowed(card,f),false);assert.equal(p.cupDeckCheck({cards:[card.id]},f,{}).ok,false);}});
