'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js');
const card=C.cardById,ctx=(ids,types=['Grass'])=>S.context(ids.map(card),types),score=(id,ids,types)=>S.trainerScore(card(id),ctx(ids,types));
test('bounded selection preserves exact executable filters and destinations for all eligible prints',()=>{
 const cards=C.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false&&S.metadata(c).selectionRoutes.length);
 assert.ok(cards.length>=30);
 assert.ok(cards.some(c=>c.id==='sv8pt5-102'),'Prismatic Bug Catching Set selection route missing');
 for(const c of cards){const routes=S.metadata(c).selectionRoutes;assert.ok(S.metadata(c).roles.includes('selection'),c.id);if(c.effect.rule==='sm9TopPick'){assert.equal(routes[0].window,c.effect.count);assert.equal(routes[0].amount,c.effect.amount);assert.deepEqual(routes[0].filter,c.effect.filter);assert.equal(routes[0].rest,c.effect.rest);assert.deepEqual(routes[0].condition,c.effect.condition||null);}}
});
test('typed selection needs actual targets in the draw deck, not Energy Zone supply',()=>{
 const grass=C.CARDS.find(c=>c.battleEnabled&&c.kind==='pokemon'&&c.stage==='Basic'&&c.types.includes('Grass'));
 const water=C.CARDS.find(c=>c.battleEnabled&&c.kind==='pokemon'&&c.stage==='Basic'&&c.types.includes('Water'));
 assert.equal(score('sv6-143',[water.id],['Grass']),-Infinity);
 assert.equal(score('swsh12-152',[grass.id],['Water']),-Infinity);
 assert.ok(Number.isFinite(score('sv6-143',[grass.id],['Water'])));
 assert.ok(Number.isFinite(score('swsh12-152',[water.id],['Grass'])));
});
test('Trainer-only selection gains value with actual Trainer targets but is not Pokémon search',()=>{
 assert.ok(score('sm9-133',['base1-58','base1-91'])>score('sm9-133',['base1-58']));
 assert.deepEqual(B.trainerSetupProfile(card('sm9-133'),[card('base1-58')]),{draw:0,basic:0,evolved:0});
 assert.ok(Number.isFinite(score('sv3pt5-156',['base1-58'])));
 assert.equal(score('sv3pt5-156',[]),-Infinity);
});
test('conditional and self-discard selection scores below comparable unconditional selection',()=>{
 const ids=['base1-58','base1-91'];
 assert.ok(score('sv6-151',ids)<score('sm10-176',ids));
 assert.ok(score('sv5-147',ids)<score('sm10-176',ids));
 assert.ok(S.metadata(card('sv8-174')).selectionRoutes[0].distinctKinds);
 assert.equal(S.metadata(card('sv5-147')).selectionRoutes[0].rest,'discard');
 assert.equal(S.metadata(card('sv6-151')).selectionRoutes[0].condition.type,'koLastOpponentTurn');
});
test('Arven reprints share exact Item and Tool search metadata and target-dependent score',()=>{
 const ids=['sv1-166','sv1-235','sv1-249','sv3-186','sv4pt5-235'];
 const item=C.CARDS.find(c=>c.battleEnabled&&c.kind==='trainer'&&c.trainerType==='Item'),tool=C.CARDS.find(c=>c.battleEnabled&&c.kind==='trainer'&&c.trainerType==='Tool');
 for(const id of ids){assert.deepEqual(S.metadata(card(id)).selectionRoutes,S.metadata(card(ids[0])).selectionRoutes);assert.equal(score(id,['base1-58',item.id,tool.id]),score(ids[0],['base1-58',item.id,tool.id]));assert.ok(score(id,['base1-58',item.id,tool.id])>score(id,['base1-58',item.id]));assert.ok(score(id,['base1-58',item.id])>score(id,['base1-58']));}
});
test('Classic metadata does not promote Pocket or bounded selection to reliable setup',()=>{
 const cards=['sv6-143','sv3pt5-156','sv6-151','swsh10-156','sv1-166'].map(card);
 for(const c of cards){assert.deepEqual(S.selectionRoutes({...c,battleFormat:'pocket'}),[]);assert.equal(B.deckSetupProfile([card('base1-58'),c]).reliableEarlySlots,0,c.id);}
});
