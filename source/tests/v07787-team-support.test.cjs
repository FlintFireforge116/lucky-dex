'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),core=require('../app/src/main/assets/tcgp-battle-core.js'),fx=require('../app/src/main/assets/tcgp-battle-effects.js');
const c=C.cardById,sets=['base1','base5','bw8','sv8','sv3','swsh1'];
const rows=C.CARDS.filter(c=>sets.includes(c.setId)&&c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));
const fireLine=['Charmander','Charmeleon','Charizard'].map(n=>C.CARDS.find(p=>p.setId==='base1'&&p.name===n&&p.battleEnabled));
test('damage amplification checks actual recipient and excludes matchup-only and self-only boosts',()=>{
 assert.equal(S.teamSupport(c('sv8-21'),c('base1-4'),fireLine)[0].amount,10);
 assert.equal(S.teamSupport(c('sv8-21'),c('base1-46')).length,0);
 assert.equal(S.teamSupport(c('swsh1-128'),c('sv8-130'))[0].amount,20);
 assert.equal(S.teamSupport(c('sm2-59'),c('base1-4')).length,0);
 assert.equal(S.teamSupportRoutes(c('sm5-70')).length,0);
 assert.equal(S.teamSupportRoutes(c('sv7-38')).length,0);
 assert.equal(S.teamSupportRoutes(c('sm12-25'))[0].nonStacking,true);
});
test('evolution support separates searching from direct evolution and excludes self-only routes',()=>{
 assert.equal(S.teamSupport(c('base5-33'),c('base1-4'),fireLine)[0].to,'hand');
 assert.equal(S.teamSupport(c('bw8-98'),c('base1-4'),fireLine)[0].coin,true);
 assert.equal(S.teamSupport(c('base5-33'),c('base1-58'),[c('base1-58')]).length,0);
 assert.equal(S.teamSupportRoutes(c('sm10-2')).length,0);
});
function build(inv,style){const r=B.buildDeck(inv,{sets,focusCardId:'base1-4',style,randomSeed:17});assert.ok(r.ok,r.errors?.join(';'));assert.ok(C.validateDeck(r.cards).ok);assert.deepEqual(r.energyTypes,['Fire']);return r;}
test('focused competitive and random builds reserve complete cross-era support packages',()=>{
 const a=build(rows,'competitive'),b=build(rows,'random');assert.ok(a.plan.teamSupport.some(r=>r.cardId==='base5-33'));assert.ok(a.cards.some(id=>c(id).name==='Dratini'));assert.ok(b.plan.teamSupport.some(r=>r.cardId==='bw8-98'));assert.ok(b.cards.some(id=>c(id).name==='Clefairy'));assert.ok(a.cards.includes('base1-4'));assert.ok(b.cards.includes('base1-4'));
});
test('missing evolution support prerequisites fall back to compatible damage amplifier',()=>{
 const inv=rows.filter(r=>!['Dratini','Clefairy'].includes(c(r.gameplayId).name));const r=build(inv,'competitive');assert.ok(r.plan.teamSupport.some(x=>x.cardId==='sv8-21'));assert.ok(!r.cards.includes('base5-33'));assert.ok(!r.cards.includes('bw8-98'));
});
for(const side of ['player','opponent'])test(side+' actual evolution search and team damage amplification',()=>{
 const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:787,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;const us=s.sides[side];us.turnCount=4;
 us.active=core.makePokemonSlot('base1-4',1,'active');us.bench=[core.makePokemonSlot('sv8-21',1,'victini'),core.makePokemonSlot('base5-33',1,'dragonair')];us.bench.forEach((p,i)=>p.benchSlot=i);us.hand=[];us.deck=[{cardId:'base1-4',uid:'target'},{cardId:'base1-58',uid:'basic'}];
 assert.equal(fx.modifierAmount(s,side,us.active,'attackDamage',c),10);const a=core.legalActions(s,side).find(x=>x.type==='ability'&&x.cardId==='base5-33');assert.ok(a);core.applyAction(s,side,a);let count=0;while(s.phase==='effectChoice'&&count++<20){const who=s.choiceSide||side,choice=core.legalActions(s,who).find(x=>x.type==='effectChoice'&&!x.choiceSkip);assert.ok(choice);core.applyAction(s,who,choice);}assert.ok(us.hand.some(x=>x.cardId==='base1-4'));assert.ok(!us.hand.some(x=>x.cardId==='base1-58'));
});
