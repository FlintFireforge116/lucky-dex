'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const db=require('../app/src/main/assets/tcg-classic-battle-data');
const builder=require('../app/src/main/assets/tcg-classic-deck-builder');
const own=db.CARDS.filter(c=>c.battleEnabled&&['pl3','xyp'].includes(c.setId)).map(c=>({gameplayId:c.id,quantity:4}));
const arcanine='pl3-50',growlithe='pl3-108',upgrade='xyp-XY180';
function build(focus,sets,excluded=[]){return builder.buildDeck(own.filter(c=>!excluded.includes(c.gameplayId)),{sets,focusCardId:focus,randomSeed:47});}
function legal(r,sets){assert.ok(r.ok,JSON.stringify(r.errors));assert.equal(r.cards.length,30);assert.ok(r.cards.every(id=>sets.includes(db.cardById(id).setId)));}
test('Supreme Victors Arcanine is a legal terminal evolution even with later BREAK prints in the full catalogue',()=>{const r=build(arcanine,['pl3']);legal(r,['pl3']);assert.ok(r.cards.includes(arcanine)&&r.cards.includes(growlithe));assert.ok(!r.cards.includes(upgrade));});
test('mixed scope can build around Arcanine even when its BREAK is unowned',()=>{const r=build(arcanine,['pl3','xyp'],[upgrade]);legal(r,['pl3','xyp']);assert.ok(r.cards.includes(arcanine)&&r.cards.includes(growlithe));assert.ok(!r.cards.includes(upgrade));});
test('explicit BREAK focus still includes both of its prerequisite stages',()=>{const r=build(upgrade,['pl3','xyp']);legal(r,['pl3','xyp']);for(const id of [growlithe,arcanine,upgrade])assert.ok(r.cards.includes(id),id);});
test('BREAK focus is rejected if the required previous evolution or Basic is missing',()=>{for(const missing of [arcanine,growlithe])assert.equal(build(upgrade,['pl3','xyp'],[missing]).ok,false,missing);});
test('ordinary Stage 2 completion remains required for Staravia when Staraptor is unavailable',()=>{assert.equal(build('pl3-85',['pl3']).ok,false);});
test('Stellar Crown random core recovery does not truncate a three-type evolution family',()=>{const decks=require('../app/src/main/assets/tcg-classic-decks');const owned=db.CARDS.filter(c=>c.setId==='sv7'&&c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));const r=builder.buildDeck(owned,{sets:['sv7'],style:'random',randomSeed:24});legal(r,['sv7']);assert.ok(r.energyTypes.length<=2);assert.deepEqual(decks.analyzeDeck(r.cards,r.energyTypes).missingEnergyTypes,[]);});
