'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data.js'),O=require(A+'tcg-classic-opponents.js'),B=require(A+'tcg-classic-deck-builder.js'),D=require(A+'tcg-classic-decks.js');
const c=C.cardById;
test('TAG TEAM Basics, Mega and VSTAR belong only to upper tiers; ordinary evolution remains eligible',()=>{
 for(const id of ['sm9-33','sm9-162','sm10-130','xy12-13','cel25c-76_A','swsh12pt5gg-GG40']){assert.ok(c(id),id);for(const level of ['Beginner','Intermediate'])assert.equal(O.allowedForDifficulty(c(id),level),false,id+' '+level);for(const level of ['Advanced','Expert'])assert.equal(O.allowedForDifficulty(c(id),level),true,id+' '+level);}
 for(const id of ['base1-58','base1-4','neo1-11'])for(const level of O.DECK_LEVELS)assert.ok(O.allowedForDifficulty(c(id),level),id);
 assert.equal(O.allowedForDifficulty(c('sv3pt5-183'),'Beginner'),false);assert.equal(O.allowedForDifficulty(c('sv3pt5-183'),'Intermediate'),false);
});
test('whole catalogue: lower tier eligibility excludes all flagged high-tier prints',()=>{
 const mons=C.CARDS.filter(p=>p.kind==='pokemon'&&p.battleEnabled&&p.deckEligible!==false);
 for(const p of mons){if(C.prizeValue(p)>1)for(const level of ['Beginner','Intermediate'])assert.equal(O.allowedForDifficulty(p,level),false,p.id);if(p.tagTeam||p.megaEvolution||p.primalReversion||C.prizeValue(p)>=3||/\b(?:VSTAR|VMAX|V-UNION)\b/.test(p.name)||p.stage==='LEGEND')assert.equal(O.allowedForDifficulty(p,'Intermediate'),false,p.id);assert.ok(O.allowedForDifficulty(p,'Expert'),p.id);}
});
function check(r,level,sets){assert.ok(r.ok,r.error);assert.equal(r.deckDifficulty,level);assert.equal(r.tacticalDifficulty,'Expert');assert.ok(C.validateDeck(r.cards).ok);assert.ok(O.deckMatchesDifficulty(r.cards,level));assert.ok(r.cards.every(id=>B.allowedInSetPool(c(id),sets)));assert.equal(D.analyzeDeck(r.cards,r.energyTypes).missingEnergyTypes.length,0);}
for(const [level,type,sets,seed] of [['Beginner','Lightning',['sm9','sm10','sm11','sm12'],41],['Beginner','Fire',['xy10','xy11','xy12','sm9','sm10','sm11','sm12'],17],['Intermediate','Psychic',['xy10','xy11','xy12','sm9','sm10','sm11','sm12'],23],['Intermediate','Water',['sm9','sm10','sm11','sm12','swsh12pt5'],31]])test(`${level} ${type} real generation in high-power expansions`,()=>check(O.generate({difficulty:level,type,sets,seed}),level,sets));
test('incompatible ultra-only restricted Beginner request cannot escalate to TAG TEAM or other multi-Prize Pokémon',()=>{const r=O.generate({difficulty:'Beginner',type:'Lightning',sets:['sm9'],rarityFocus:'ultra',basicOnly:true,seed:7});if(r.ok){assert.ok(O.deckMatchesDifficulty(r.cards,'Beginner'));assert.ok(r.generatedBasicOnly);}else assert.match(r.error,/Beginner/);});
