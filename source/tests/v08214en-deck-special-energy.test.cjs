'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data'),S=require(A+'tcg-deck-synergy'),B=require(A+'tcg-classic-deck-builder'),D=require(A+'tcg-classic-decks');
const c=C.cardById;
test('equivalent Metal prints record the same typed reduction, not a recipient ban',()=>{
 for(const id of ['ex13-95','col1-87','hgss3-80']){
  assert.deepEqual(S.legacyEnergyBonusPlan(c(id),[c('neo1-13'),c('base1-7'),c('neo1-13')]),{type:'Metal',role:'damage-reduction',amount:10,recipientIds:['neo1-13']});
  assert.equal(S.specialEnergyRecipientRequirement(c(id)),false);
 }
});
test('Darkness and Strong bonuses use matching damage-capable recipients',()=>{
 assert.deepEqual(S.legacyEnergyBonusPlan(c('col1-86'),[c('sv4pt5-61'),c('base1-7')]),{type:'Darkness',role:'active-damage',amount:10,recipientIds:['sv4pt5-61']});
 assert.deepEqual(S.legacyEnergyBonusPlan(c('xy10-115'),[c('base1-7'),c('neo1-13')]),{type:'Fighting',role:'active-damage',amount:20,recipientIds:['base1-7']});
 assert.deepEqual(S.legacyEnergyBonusPlan(c('xy10-115'),[{...c('base1-7'),attacks:[{damage:0}]}]).recipientIds,[]);
 assert.equal(S.legacyEnergyBonusPlan(c('base1-96'),[c('base1-7')]),null);
});
test('selection evidence identifies real legacy benefits without marking off-type Metal illegal',()=>{
 const r=B.selectionReport({cards:['neo1-13','ex13-95','col1-87','base1-7','xy10-115'],energyTypes:['Metal','Fighting'],focusCardId:'neo1-13'});
 for(const id of ['ex13-95','col1-87','xy10-115']){assert.ok(r.entries.find(e=>e.cardId===id).reasons.some(x=>x.role.startsWith('special-energy-')));assert.ok(!r.reviewIds.includes(id));}
 const off=B.selectionReport({cards:['base1-7','col1-87'],energyTypes:['Fighting'],focusCardId:'base1-7'},{cards:['col1-87']});
 assert.ok(off.entries.find(e=>e.cardId==='col1-87').reasons.some(x=>x.role==='unclassified'));assert.ok(!S.report([c('base1-7'),c('col1-87')],['Fighting']).dead.includes('Metal Energy'));
});
test('broad automatic Metal fixture shares optional reservations and keeps legal 30-card construction',()=>{
 const rows=C.CARDS.filter(x=>x.battleEnabled&&x.deckEligible!==false&&!x.basicEnergy).map(x=>({gameplayId:x.id,quantity:4}));
 const r=B.buildDeck(rows,{style:'competitive',theme:'any',types:['Metal'],requireSelectedTypes:true,randomSeed:41731});
 assert.ok(r.ok,r.errors.join('; '));assert.equal(r.cards.filter(id=>['ex13-95','col1-87','hgss3-80'].includes(id)).length,2);assert.equal(r.cards.length,30);assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);
});
