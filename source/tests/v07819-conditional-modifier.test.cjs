'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js');
const c=C.cardById,mon=pred=>C.CARDS.find(p=>p.kind==='pokemon'&&p.battleEnabled&&pred(p)),basic=c('base1-58'),score=(id,cards,energy=[])=>S.trainerScore(c(id),S.context(cards,energy));
test('audited conditional routes preserve all executable conditions and do not leak to Pocket',()=>{
 const cards=C.CARDS.filter(p=>p.battleEnabled&&p.deckEligible!==false&&S.modifierRoutes(p).some(r=>r.activation));// Previously audited physical prints must remain present; later valid reprints may expand this inventory.
 const expected='ex10-92 sm7-134 sm7-179 sm8-170 sm8-230 sm9-136 swsh11-157 swsh11-191 swsh11-206 sv6pt5-55 sv8-169 sv8-177 sv8-249 sv8-250 sv8pt5-95'.split(' ');
 const actual=new Set(cards.map(p=>p.id));for(const id of expected)assert.ok(actual.has(id),`Missing audited modifier route: ${id}`);
 assert.deepEqual(S.modifierRoutes(c('sv8pt5-95')),S.modifierRoutes(c('sv6pt5-55')));assert.equal(score('sv8pt5-95',[basic]),score('sv6pt5-55',[basic]));
 for(const p of cards){const r=S.modifierRoutes(p)[0];assert.equal(r.stat,p.effect.stat);assert.equal(r.amount,p.effect.amount);assert.equal(r.duration,p.effect.duration);assert.deepEqual(r.condition,p.effect.condition||null);assert.deepEqual(r.filter,p.effect.filter||{});assert.deepEqual(r.opponentFilter,p.effect.opponentFilter||null);assert.deepEqual(S.modifierRoutes({...p,battleFormat:'pocket'}),[]);assert.ok(S.metadata(p).roles.includes('modifier-support'));}
});
test('Solid Rage requires an attachable evolution and remains behind-on-Prizes only',()=>{
 const evo=mon(p=>p.stage==='Stage 1'&&!p.pokemonEx),ex=mon(p=>p.stage==='Stage 1'&&p.pokemonEx);
 assert.equal(score('ex10-92',[basic]),-Infinity);assert.equal(score('ex10-92',[ex]),-Infinity);assert.ok(Number.isFinite(score('ex10-92',[evo])));assert.ok(S.modifierRoutes(c('ex10-92'))[0].behindOnPrizes);assert.ok(!S.metadata(c('ex10-92')).roles.includes('disruption'));
});
test('Buff Padding prefers printed retreat four without claiming the dynamic condition is guaranteed',()=>{
 const tank=mon(p=>p.retreat===4);assert.ok(score('sm9-136',[tank])>score('sm9-136',[basic]));assert.ok(Number.isFinite(score('sm9-136',[basic])));assert.ok(!S.metadata(c('sm9-136')).roles.includes('retreat'));
});
test('Binding Mochi distinguishes self-poison and actual Capsule support from opponent poison',()=>{
 const foePoison=c('base1-11'),selfPoison=c('swsh5-92'),bonnet=c('sv4-123'),capsule=c('sv4-159');
 assert.equal(score('sv6pt5-55',[foePoison]),score('sv6pt5-55',[basic]));assert.ok(score('sv6pt5-55',[selfPoison])>score('sv6pt5-55',[foePoison]));
 assert.ok(score('sv6pt5-55',[basic,bonnet,capsule])>score('sv6pt5-55',[basic,bonnet]));assert.equal(score('sv6pt5-55',[basic,bonnet]),score('sv6pt5-55',[basic]));
 assert.ok(score('sv6pt5-55',[c('sv6pt5-36')])>score('sv6pt5-55',[basic]));
 const dark=mon(p=>p.stage==='Basic'&&p.types.includes('Darkness')&&p.name!=='Pecharunt ex');assert.ok(score('sv6pt5-55',[dark,c('sv6pt5-39')])>score('sv6pt5-55',[dark]));
});
test('Fantina discounts uncertain Lost Zone setup and preserves opponent V prerequisite',()=>{
 const id='swsh11-157';assert.ok(score(id,[basic,c('swsh11-79'),c('swsh11-155')])>score(id,[basic]));assert.equal(score(id,[basic,c('sm8-55')]),score(id,[basic]));assert.equal(score(id,[basic],['Psychic']),score(id,[basic]));assert.deepEqual(S.modifierRoutes(c(id))[0].opponentFilter,{tag:'pokemon-v'});assert.ok(!S.metadata(c(id)).roles.includes('stall'));
});
test('Counter Gain recognises Colorless costs and Gravity Mountain avoids self-harm preference',()=>{
 const colorless=mon(p=>S.metadata(p).attackCosts.some(a=>a.units.Colorless>0)),typed=mon(p=>p.attacks.length&&S.metadata(p).attackCosts.every(a=>!a.units.Colorless));assert.ok(score('sm8-170',[colorless])>score('sm8-170',[typed]));assert.ok(S.modifierRoutes(c('sm8-170'))[0].behindOnPrizes);
 const stage2=mon(p=>p.stage==='Stage 2');assert.ok(score('sv8-177',[basic])>score('sv8-177',[stage2]));assert.ok(Number.isFinite(score('sv8-177',[basic])));assert.ok(S.modifierRoutes(c('sv8-177'))[0].symmetric);
});
test('conditional bonuses remain discounted and reprints agree',()=>{
 assert.ok(score('sm7-134',[basic])<score('sv5-152',[basic]));for(const [a,b] of [['sm7-134','sm7-179'],['sm8-170','sv8-249'],['swsh11-157','swsh11-206'],['sv8-177','sv8-250']]){assert.deepEqual(S.modifierRoutes(c(a)),S.modifierRoutes(c(b)));assert.equal(score(a,[basic]),score(b,[basic]));}
});
test('all eligible Classic Pokémon can be evaluated for Binding Mochi without misreading boolean effect flags',()=>{
 for(const p of C.CARDS.filter(p=>p.kind==='pokemon'&&p.battleEnabled&&p.deckEligible!==false))assert.ok(Number.isFinite(score('sv6pt5-55',[p]))||score('sv6pt5-55',[p])===-Infinity,p.id);
 assert.equal(score('sv6pt5-55',[c('sv8-42')]),score('sv6pt5-55',[basic]));
});
