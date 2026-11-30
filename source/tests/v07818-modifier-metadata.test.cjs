'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js');
const c=C.cardById,mon=(pred)=>C.CARDS.find(p=>p.kind==='pokemon'&&p.battleEnabled&&pred(p)),ctx=(mons,energy=[])=>S.context(mons,energy),score=(id,mons,energy=[])=>S.trainerScore(c(id),ctx(mons,energy));
const basic=c('base1-58'),stage1=mon(p=>p.stage==='Stage 1'),metal=mon(p=>p.types.includes('Metal')),fusion=mon(p=>p.tags?.includes('fusion-strike')),dark=mon(p=>p.types.includes('Darkness')),rulebox=mon(p=>p.pokemonV),ability=mon(p=>p.abilities?.length);
test('positive modifier routes preserve exact executable scope, duration, stat and filters across eligible Classic prints',()=>{
 const cards=C.CARDS.filter(p=>p.battleEnabled&&p.deckEligible!==false&&S.modifierRoutes(p).some(r=>!r.activation));// Previously audited physical prints must remain present; later valid reprints may expand this inventory.
 const expected='neo3-63 pl4-84 bw1-96 sm2-121 sm2-121a sm3-113 sm3-161 sm3-162 sm4-93 sm8-169 sm8-172 sm8-172a sm8-229 sm8-232 sm10-180 sm10-232 sm115-54 sm115-61 swsh1-158 swsh1-185 swsh2-206 swsh3-160 swsh4-150 swsh4-154 swsh4-182 swsh4-195 swsh4-200 swsh45-61 swsh6-133 swsh6-138 swsh6-143 swsh6-155 swsh7-145 swsh7-148 swsh7-156 swsh7-231 swsh8-236 swsh8-243 swsh8-281 swsh9-135 swsh9-136 swsh9-142 swsh9-146 swsh10-211 swsh12pt5-134 sv1-169 sv1-192 sv1-197 sv2-173 sv2-176 sv2-186 sv3pt5-165 sv4-159 sv4-162 sv4-166 sv4-265 sv5-140 sv5-148 sv5-152 sv5-154 sv7-175 sv8-178 sv8-180 sv8-233 sv8-245 sv8pt5-117'.split(' ');
 const actual=new Set(cards.map(p=>p.id));for(const id of expected)assert.ok(actual.has(id),`Missing audited modifier route: ${id}`);
 assert.deepEqual(S.modifierRoutes(c('sv8pt5-117')),S.modifierRoutes(c('sv5-154')));assert.equal(score('sv8pt5-117',[basic]),score('sv5-154',[basic]));
 for(const p of cards){const r=S.modifierRoutes(p)[0],e=p.effect;assert.equal(r.stat,e.stat);assert.equal(r.amount,e.amount);assert.equal(r.scope,e.scope||'self');assert.equal(r.duration,e.duration);assert.deepEqual(r.filter,e.filter||{});assert.deepEqual(r.opponentFilter,e.opponentFilter||null);assert.ok(S.metadata(p).roles.includes('modifier-support'));assert.deepEqual(S.modifierRoutes({...p,battleFormat:'pocket'}),[]);}
});
test('opponent-only glove filter does not restrict own Pokémon type or Zone supply',()=>{
 assert.deepEqual(S.modifierRoutes(c('swsh6-138'))[0].opponentFilter,{subtype:'Fire'});
 assert.ok(Number.isFinite(score('swsh6-138',[basic],['Lightning'])));assert.deepEqual(S.metadata(c('swsh6-138')).energyTypes,[]);
 assert.ok(score('swsh6-138',[basic])<score('swsh1-185',[basic]));
 assert.ok(S.modifierRoutes(c('sm2-121'))[0].opponentRestricted);
});
test('offensive Stadiums and typed team effects require actual own Pokémon recipients',()=>{
 assert.equal(score('sm4-93',[basic],['Darkness']),-Infinity);assert.ok(Number.isFinite(score('sm4-93',[dark])));
 assert.equal(score('sv2-186',[basic]),-Infinity);assert.ok(Number.isFinite(score('sv2-186',[stage1])));
 assert.equal(score('swsh8-236',[basic]),-Infinity);assert.ok(Number.isFinite(score('swsh8-236',[fusion])));
 assert.equal(score('sm8-172',[c('base1-46')],['Lightning']),-Infinity);
});
test('protective Tools retain static recipient and existing tool suppression restrictions',()=>{
 assert.equal(score('swsh7-148',[ability]),-Infinity);assert.ok(Number.isFinite(score('swsh7-148',[basic])));
 assert.equal(score('sm10-180',[basic],['Metal']),-Infinity);assert.ok(Number.isFinite(score('sm10-180',[metal])));
 assert.equal(score('sv4-166',[rulebox]),-Infinity);assert.ok(score('sv4-166',[basic])<score('sv5-152',[basic]));
 assert.equal(score('sv2-173',[basic,c('sv6-153')]),-Infinity);
 assert.ok(S.modifierRoutes(c('sm10-180'))[0].temporaryTool);assert.ok(S.modifierRoutes(c('sv4-166'))[0].extraPrizeRisk);
});
test('symmetric benefits, Prize prerequisites and conditional routes stay distinct',()=>{
 assert.ok(S.modifierRoutes(c('sv8-180'))[0].symmetric);assert.ok(S.modifierRoutes(c('sv4-162'))[0].behindOnPrizes);
 assert.ok(score('sv8-180',[basic])<score('swsh1-158',[basic]));
 for(const id of ['swsh4-152','ex10-83'])assert.deepEqual(S.modifierRoutes(c(id)),[],id);
});
test('alternate prints retain the same metadata and scores',()=>{
 for(const [a,b] of [['sm2-121','sm3-162'],['swsh3-160','swsh4-200'],['sv2-173','sv7-175'],['sv4-166','sv4-265'],['sm10-180','sm10-232']]){assert.deepEqual(S.modifierRoutes(c(a)),S.modifierRoutes(c(b)));assert.equal(score(a,[basic,metal]),score(b,[basic,metal]));}
});
