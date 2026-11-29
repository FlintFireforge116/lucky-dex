'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),core=require('../app/src/main/assets/tcgp-battle-core.js'),fx=require('../app/src/main/assets/tcgp-battle-effects.js');
const c=C.cardById,score=(id,ids,energy=['Fire','Colorless'])=>S.trainerScore(c(id),S.context(ids.map(c),energy));
const yes=(id,ids,e)=>assert.ok(Number.isFinite(score(id,ids,e)),id+' should be eligible');
const no=(id,ids,e)=>assert.equal(score(id,ids,e),-Infinity,id+' should be excluded');
test('Tools respect shared recipient and static modifier filters, including Mega evolution',()=>{
 no('swsh12-156',['base1-58']);yes('swsh12-156',['swsh7-28'],['Water']);
 no('sv2-173',['base1-2']);yes('sv2-173',['base1-58']);
 no('sv4-159',['base1-58']);yes('sv4-159',['sv4-123'],['Darkness']);
 no('xy12-75',['xy12-12']);no('xy12-75',['xy12-13']);yes('xy12-75',['xy12-12','xy12-13']);
});
test('self-suppression Stadiums reject actual own engine, not all Pokemon or same-name older Stadium',()=>{
 for(const id of ['swsh6-148','swsh10-213']){no(id,['sv3-164']);yes(id,['base1-58']);yes(id,['swsh1-64'],['Water']);}
 for(const id of ['sm10-183','sm12-269']){no(id,['sm11-71']);yes(id,['swsh1-64'],['Water']);}
 assert.equal(S.boardRequirement(c('ecard2-139')),null);
 for(const id of ['sv6-153','sm6-111']){no(id,['sv4-123']);no(id,['base1-58','sv2-173']);yes(id,['base1-58']);no('sv2-173',['base1-58',id]);}
 for(const id of ['swsh10-155','swsh10-214']){no(id,['base1-58','base1-96']);yes(id,['base1-58']);}
});
test('typed Stadiums need own matching recipient',()=>{
 no('sv5-148',['base1-58'],['Metal']);const metal=C.CARDS.find(p=>p.kind==='pokemon'&&p.battleEnabled&&p.types?.includes('Metal'));assert.ok(metal);yes('sv5-148',[metal.id],['Metal']);
 const rapid=C.CARDS.find(p=>p.kind==='pokemon'&&p.battleEnabled&&p.tags?.includes('rapid-strike'));assert.ok(rapid);no('swsh5-138',['base1-58']);yes('swsh5-138',[rapid.id],rapid.types);
});
test('random and competitive focused Brute Bonnet keep Capsule and never select Tool suppressors',()=>{
 const ids=['sv4-123','sv4-159','sv6-153','sm6-111','base1-71','base1-88','base1-91','base1-90','base1-87','base1-93','base1-79','base1-85','swsh1-178','sv1-171','sv1-182','sv1-184','sv1-196'];
 for(const style of ['random','competitive']){const r=B.buildDeck(ids.map(gameplayId=>({gameplayId,quantity:4})),{focusCardId:'sv4-123',types:['Darkness'],theme:'poison',style,randomSeed:19});assert.ok(r.ok,r.errors?.join(';'));assert.ok(C.validateDeck(r.cards).ok);assert.ok(r.cards.includes('sv4-159'));assert.ok(!r.cards.includes('sv6-153'));assert.ok(!r.cards.includes('sm6-111'));}
});
for(const side of ['player','opponent'])test(side+' Jamming Tower and Path suppress actual board effects',()=>{
 const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:786,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;
 const us=s.sides[side];us.active=core.makePokemonSlot('sv4-123',1,'active');us.active.tool={cardId:'sv4-159',uid:'capsule'};us.bench=[];
 assert.equal(fx.toolEffectsSuppressed(s,c,us.active),false);s.stadium={cardId:'sv6-153',uid:'tower'};assert.equal(fx.toolEffectsSuppressed(s,c,us.active),true);
 us.active=core.makePokemonSlot('sv3-164',1,'active');s.stadium={cardId:'swsh6-148',uid:'path'};assert.equal(fx.abilitiesSuppressed(s,side,us.active,c),true);s.stadium=null;assert.equal(fx.abilitiesSuppressed(s,side,us.active,c),false);
});
