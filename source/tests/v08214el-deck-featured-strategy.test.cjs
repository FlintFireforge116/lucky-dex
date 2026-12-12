'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',B=require(A+'tcg-classic-deck-builder'),C=require(A+'tcg-classic-battle-data'),D=require(A+'tcg-classic-decks');
const c=C.cardById,profile=(id,line,types)=>B.featuredStrategyProfile(c(id),line.map(c),types);
const partner=(id,anchor,line,types,roster=[anchor])=>B.competitivePartnerProfile(c(id),c(anchor),line.map(c),types,roster.map(c),profile(anchor,line,types));
test('a cheap spread attacker and a slow direct attacker value the same healing evolution differently',()=>{
 const fast=profile('sv3-200',['sv3-200'],['Water']),slow=profile('swsh9-43',['swsh9-43'],['Water']);
 assert.equal(fast.tempo,true);assert.equal(slow.slow,true);
 assert.equal(partner('swsh3-39','sv3-200',['sv3-200'],['Water']).strategyAdjustment,-14);
 assert.equal(partner('swsh3-39','swsh9-43',['swsh9-43'],['Water']).strategyAdjustment,0);
 assert.equal(profile('sv3-200',['sv3-200'],['Fire']).tempo,false);
});
test('only compatible payable spread links earn a bonus, not a second already supplied payoff',()=>{
 const p=partner('swsh4-49','base2-60',['base2-60'],['Lightning']);assert.ok(p.strategyAdjustment>=24);
 assert.ok(partner('swsh4-49','base2-60',['base2-60'],['Lightning'],['base2-60','swsh4-49']).strategyAdjustment<24);
 assert.equal(partner('swsh4-49','base2-60',['base2-60'],['Water']).strategyAdjustment,0);
 assert.ok(partner('pl4-22','base2-60',['base2-60'],['Lightning']).strategyAdjustment<24);
});
test('energy denial bonus requires a complementary removal and lock, not displacement for threshold lock',()=>{
 assert.equal(partner('sm35-6','sv2-24',['sv2-24'],['Grass']).strategyAdjustment,16);
 assert.equal(partner('sm35-6','sv2-24',['sv2-24'],['Grass'],['sv2-24','sm35-6']).strategyAdjustment,0);
 assert.ok(partner('pl3-27','sv8-45',['sv8-45'],['Water']).strategyAdjustment<16);
});
test('Stage 2 endpoint search bonus is target-aware, capped, and subordinate to basic and draw setup',()=>{
 const a=c('base1-13'),strategy=profile(a.id,['base1-59','base1-38',a.id],['Water']);
 const score=(id,setup={basic:1,draw:1.5},access=0,s=strategy)=>B.featuredEvolutionSearchBonus(c(id),a,s,setup,access);
 assert.equal(strategy.evolutionDepth,2);assert.ok(score('base1-71')>0);assert.equal(score('swsh1-179'),0);assert.equal(score('swsh6-140'),0);
 assert.equal(score('base1-71',{basic:0,draw:2}),0);assert.equal(score('base1-71',{basic:2,draw:0}),0);
 assert.equal(score('base1-71',undefined,2),0);assert.equal(score('base1-71',undefined,0,null),0);assert.equal(score('base1-71',undefined,1),score('base1-71')/2);
});
test('matched broad Palafin deck retains the core, changes generic partner and validates',()=>{
 const rows=C.CARDS.filter(x=>x.battleEnabled&&x.deckEligible!==false&&!x.basicEnergy).map(x=>({gameplayId:x.id,quantity:4}));
 const o={style:'competitive',theme:'any',types:['Water'],requireSelectedTypes:true,randomSeed:2654435769};const r=B.buildDeck(rows,o);
 assert.ok(r.ok,r.errors?.join(';'));assert.equal(r.focusCardId,'sv3-200');assert.ok(r.cards.includes('sv3-200'));assert.ok(!r.cards.some(id=>c(id).name==='Milotic'));assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);assert.deepEqual(D.analyzeDeck(r.cards,r.energyTypes).missingEnergyTypes,[]);assert.deepEqual(B.buildDeck(rows,o),r);
});
