'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),D=require('../app/src/main/assets/tcg-classic-decks.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js'),O=require('../app/src/main/assets/tcg-classic-opponents.js');
const rows=C.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));
function legal(result,inventory=rows){assert.equal(result.ok,true,result.errors?.join(' '));assert.equal(result.cards.length,30);assert.ok(D.validateDraft(result.cards,inventory,{requireFull:true}).ok);return result.cards.map(C.cardById);}
function checkTheme(cards,theme){const mons=cards.filter(c=>c.kind==='pokemon'),themed=mons.filter(c=>S.pokemonThemeScore(c,theme)>0||(S.statusPressureSource(cards,theme)&&S.complementaryStatusScore(c,theme)>0)),parentNames=new Set();for(const c of themed){let p=c;while(p.evolvesFrom){parentNames.add(p.evolvesFrom);p=mons.find(m=>m.name===p.evolvesFrom);assert.ok(p,'evolution prerequisite missing');}}assert.ok(themed.length);for(const c of mons)assert.ok(S.pokemonThemeScore(c,theme)>0||(S.statusPressureSource(cards,theme)&&S.complementaryStatusScore(c,theme)>0)||parentNames.has(c.name),c.name+' lacks theme or evolution role');}
test('shared card metadata includes attack cost vectors and exact role prerequisites',()=>{
 assert.deepEqual(S.metadata(C.cardById('SNAPFLORIO-072')).requiredPartnerNames,['Magikarp']);
 assert.deepEqual(S.metadata(C.cardById('SNAPFLORIO-072')).attackCosts[0].units,{Colorless:2});
 assert.deepEqual(S.metadata(C.cardById('sv4-123')).requiredTrainerNames,['Ancient Booster Energy Capsule']);
 assert.ok(S.metadata(C.cardById('swsh1-124')).payoffs.includes('poison'));
 assert.ok(S.metadata(C.cardById('swsh11-123')).payoffs.includes('poison'));
 for(const {gameplayId} of rows){const c=C.cardById(gameplayId),m=S.metadata(c);assert.ok(Array.isArray(m.roles)&&Array.isArray(m.attackCosts)&&Array.isArray(m.requiredRecipientTraits)&&Array.isArray(m.traits),c.id);}
});
test('Water Lily needs a Water Zone AND real Water demand; Sada all four artworks need Ancient recipients and a resource engine',()=>{
 const lily=C.cardById('SNAPFOUNJA-075'),sadas=C.CARDS.filter(c=>c.effect?.rule==='sv4Sada');assert.deepEqual(sadas.map(c=>c.id).sort(),['sv4-170','sv4-239','sv4-256','sv8pt5-120'].sort());
 const fire=S.context([C.cardById('base1-4')],['Fire']);const fakeWater=S.context([C.cardById('base1-4')],['Water']);const water=S.context([C.cardById('base1-2')],['Water']);
 assert.equal(S.trainerScore(lily,fire),-Infinity);assert.equal(S.trainerScore(lily,fakeWater),-Infinity);assert.ok(Number.isFinite(S.trainerScore(lily,water)));
 for(const sada of sadas){assert.equal(S.trainerScore(sada,fire),-Infinity);assert.equal(S.trainerScore(sada,S.context([C.cardById('sv4-123')],['Darkness'])),-Infinity);assert.ok(Number.isFinite(S.trainerScore(sada,S.context(['sv4-123','sm6-109','base1-71'].map(C.cardById),['Darkness']))));}
});
test('Pidgeot and Magikarp focus reserves a real Magikarp, or explains missing ownership',()=>{
 const options={focusCardId:'SNAPFLORIO-072',sets:['SNAPFLORIO','SNAPFOUNJA']};const cards=legal(B.buildDeck(rows,options));assert.ok(cards.some(c=>c.id==='SNAPFLORIO-072'));assert.ok(cards.some(c=>c.name==='Magikarp'));
 const absent=rows.filter(r=>C.cardById(r.gameplayId).name!=='Magikarp');const failure=B.buildDeck(absent,options);assert.equal(failure.ok,false);assert.match(failure.errors.join(' '),/Magikarp/);
});
test('poison competitive and random decks have thematic Pokemon or actual prerequisites, and repeat deterministically',()=>{
 for(const style of ['competitive','random'])for(const randomSeed of [1,17,41]){const opts={theme:'poison',style,randomSeed,types:['Darkness']};const r=B.buildDeck(rows,opts);const cards=legal(r);checkTheme(cards,'poison');assert.deepEqual(r.cards,B.buildDeck(rows,opts).cards);}
});
test('Brute Bonnet poison anchor reserves the enabling Capsule and excludes it as a core if unavailable',()=>{
 const options={focusCardId:'sv4-123',theme:'poison',sets:['sv4','sv6pt5','sv6','sv1','swsh1'],types:['Darkness']};const cards=legal(B.buildDeck(rows,options));assert.ok(cards.some(c=>c.name==='Ancient Booster Energy Capsule'));checkTheme(cards,'poison');
 const absent=rows.filter(r=>C.cardById(r.gameplayId).name!=='Ancient Booster Energy Capsule');assert.equal(B.buildDeck(absent,options).ok,false);
});
test('non-Ancient Fire focus does not auto-add Sada or Water Lily',()=>{
 const r=B.buildDeck(rows,{focusCardId:'base1-4'}),cards=legal(r);assert.ok(!cards.some(c=>c.name==='Water Lily'));if(!cards.some(c=>c.kind==='pokemon'&&c.ancient))assert.ok(!cards.some(c=>c.effect?.rule==='sv4Sada'));
});
test('CPU poison build shares the same thematic Pokémon eligibility',()=>{
 const r=O.generate({seed:17,theme:'poison',sets:['sv4','sv6','sv1','swsh1','sv6pt5']});assert.equal(r.ok,true,r.error);checkTheme(r.cards.map(C.cardById),'poison');
});
