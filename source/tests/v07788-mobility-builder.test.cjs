'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),core=require('../app/src/main/assets/tcgp-battle-core.js');
const c=C.cardById,sets=['base1','base2','base3','dp1','sm9','swsh1','sm4','sv8'];
const rows=C.CARDS.filter(p=>sets.includes(p.setId)&&p.battleEnabled&&p.deckEligible!==false).map(p=>({gameplayId:p.id,quantity:4}));
test('mobility differentiates actual team switches, voluntary retreat, self-promotion, and conditional filters',()=>{
 const whale=c('sm9-160'),evolved=c('base2-35');
 assert.equal(S.mobilitySupport(c('sm4-90'),whale,true)[0].role,'retreat-reduction');
 assert.equal(S.mobilitySupport(c('sm4-90'),evolved).length,0);
 assert.equal(S.mobilitySupport(c('sv8-76'),whale,true)[0].role,'retreat-reduction');
 assert.equal(S.mobilitySupport(c('sv8-76'),whale,false).length,0);
 assert.equal(S.mobilityRoutes(c('base3-4'))[0].role,'self-promotion');
 assert.equal(S.mobilitySupport(c('base3-4'),whale,true).length,0);
 assert.equal(S.mobilityRoutes(c('sv4pt5-57'))[0].role,'team-switch');
 assert.ok(!S.mobilityRoutes(c('swsh8-31')).some(r=>r.role==='retreat-reduction'));
 assert.ok(!S.mobilityRoutes(c('base1-12')).some(r=>r.role==='hit-and-run'));
 assert.ok(S.mobilityRoutes(c('dp1-9')).some(r=>r.role==='hit-and-run'));
});
function build(id,style,inv=rows){const r=B.buildDeck(inv,{sets,focusCardId:id,style,randomSeed:17});assert.ok(r.ok,r.errors?.join(';'));assert.ok(C.validateDeck(r.cards).ok);return r;}
test('focused Bench acceleration package finds a compatible mobility helper',()=>{
 const r=build('sm9-160','competitive');assert.ok(r.plan.resourceEngines.some(p=>p.benchOnly));const help=r.plan.mobilitySupport.find(p=>p.role==='retreat-reduction');assert.ok(help);assert.ok(r.cards.includes(help.cardId));assert.ok(r.cards.some(id=>c(id).name==='Type: Null'));assert.deepEqual(r.energyTypes,['Water']);
});
test('hit-and-run builds reserve free pivots in both styles without adding unrelated Energy',()=>{
 for(const style of ['competitive','random']){const r=build('dp1-9',style);assert.ok(r.plan.mobilitySupport.some(p=>p.role==='free-pivot'&&r.cards.includes(p.cardId)));assert.deepEqual(r.energyTypes,['Water']);}
 const r=build('base1-16','competitive');assert.equal(r.plan.mobilitySupport.length,0);
});
for(const side of ['player','opponent'])test(side+' retreat support moves a charged Wailord without spending Energy and permits a free pivot',()=>{
 const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:788,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;const us=s.sides[side];us.turnCount=4;
 us.active=core.makePokemonSlot('sm9-160',1,'whale');us.active.energy={Water:5};us.bench=[core.makePokemonSlot('sm4-90',1,'silvally'),core.makePokemonSlot('base1-43',1,'pivot')];us.bench.forEach((p,i)=>p.benchSlot=i);us.retreated=false;
 assert.equal(core.retreatCost(s,side),0);const a=core.legalActions(s,side).find(a=>a.type==='retreat'&&a.benchIndex===1);assert.ok(a);core.applyAction(s,side,a);assert.equal(us.active.cardId,'base1-43');assert.equal(us.bench.find(p=>p.cardId==='sm9-160').energy.Water,5);assert.equal(core.retreatCost(s,side),0);assert.equal(core.legalActions(s,side).some(a=>a.type==='retreat'),false,'one voluntary retreat per turn');
});
for(const side of ['player','opponent'])test(side+' Night Gate actually switches to a chosen charged attacker without paying retreat',()=>{
 const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:789,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;const us=s.sides[side];us.turnCount=4;
 us.active=core.makePokemonSlot('base1-4',1,'charizard');us.active.energy={Fire:1};us.bench=[core.makePokemonSlot('sv4pt5-57',1,'gengar'),core.makePokemonSlot('sm9-160',1,'whale')];us.bench.forEach((p,i)=>p.benchSlot=i);us.bench[1].energy={Water:5};
 const a=core.legalActions(s,side).find(x=>x.type==='ability'&&x.cardId==='sv4pt5-57'&&(x.effectBenchIndex===1||x.effectBenchIndex==null));assert.ok(a,JSON.stringify(core.legalActions(s,side)));core.applyAction(s,side,a);
 if(s.phase==='effectChoice'){const choice=core.legalActions(s,s.choiceSide||side).find(x=>x.type==='effectChoice'&&(x.choiceBenchIndex===1||x.benchIndex===1||x.choiceValue===1||JSON.stringify(x).includes('whale')));assert.ok(choice,JSON.stringify(core.legalActions(s,s.choiceSide||side)));core.applyAction(s,s.choiceSide||side,choice);}
 assert.equal(us.active.cardId,'sm9-160');assert.equal(us.active.energy.Water,5);assert.equal(us.bench.find(p=>p.cardId==='base1-4').energy.Fire,1);assert.ok(!us.retreated);
});
