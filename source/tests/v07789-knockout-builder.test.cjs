'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),core=require('../app/src/main/assets/tcgp-battle-core.js'),fx=require('../app/src/main/assets/tcgp-battle-effects.js');
const c=C.cardById,sets=['base1','bw1','bw8','swsh10','sv8','sv3pt5','sv6pt5'];
const rows=C.CARDS.filter(p=>sets.includes(p.setId)&&p.battleEnabled&&p.deckEligible!==false).map(p=>({gameplayId:p.id,quantity:4}));
test('KO metadata separates attack damage KO from general previous-turn KO and voluntary sacrifice',()=>{
 assert.equal(S.knockoutRoutes(c('bw1-91'))[0].trigger,'koByOpponentAttackLastTurn');
 assert.equal(S.knockoutRoutes(c('sv6pt5-38'))[0].trigger,'koLastOpponentTurn');
 assert.equal(S.knockoutRoutes(c('sv8-59'))[0].role,'self-sacrifice');
 assert.equal(S.knockoutRoutes(c('sv8-59'))[0].requiresResources,true);
 assert.equal(S.knockoutRoutes(c('sv6pt5-20'))[0].trigger,'ownTurn');
 assert.equal(S.knockoutSupport(c('sv8-59'),c('bw1-91')).length,0);
 assert.equal(S.knockoutSupport(c('sv6pt5-20'),c('bw1-91')).length,0);
 assert.equal(S.knockoutSupport(c('bw8-34'),c('base1-4')).length,0);
 assert.equal(S.knockoutSupport(c('bw8-34'),c('swsh10-44'))[0].benefit,'search');
 assert.equal(S.knockoutRoutes(c('sv8-162'))[0].role,'ko-tool');
});
function build(id,style,inv=rows){const r=B.buildDeck(inv,{sets,focusCardId:id,style,randomSeed:17});assert.ok(r.ok,r.errors?.join(';'));assert.ok(C.validateDeck(r.cards).ok);return r;}
test('focused Water revenge builds reserve Manaphy and preserve Water Energy and evolution line',()=>{
 for(const style of ['competitive','random']){const r=build('swsh10-44',style);assert.deepEqual(r.energyTypes,['Water']);assert.ok(r.plan.knockoutSupport.length);if(style==='competitive')assert.ok(r.plan.knockoutSupport.some(x=>x.cardId==='bw8-34'));assert.ok(r.cards.some(id=>c(id).name==='Hisuian Basculin'));assert.ok(r.cards.includes('swsh10-44'));}
});
test('a second cross-era revenge anchor can reserve Weezing with Koffing; missing prerequisite does not fake the package',()=>{
 const a=build('bw1-91','competitive');assert.ok(a.plan.knockoutSupport.some(x=>x.cardId==='sv3pt5-110'));assert.ok(a.cards.some(id=>c(id).name==='Koffing'));
 const b=build('bw1-91','competitive',rows.filter(r=>c(r.gameplayId).name!=='Koffing'));assert.ok(!b.plan.knockoutSupport.some(x=>x.cardId==='sv3pt5-110'));assert.ok(!b.cards.includes('sv3pt5-110'));
});
for(const side of ['player','opponent'])test(side+' Manaphy KO yields a card then Basculegion retaliates for 120 and confusion',()=>{
 const foe=side==='player'?'opponent':'player';const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:789,firstSide:foe});s.phase='battle';s.activeSide=foe;s.turnNumber=8;
 const us=s.sides[side],them=s.sides[foe];us.turnCount=4;them.turnCount=4;us.active=core.makePokemonSlot('bw8-34',1,'manaphy');us.bench=[core.makePokemonSlot('swsh10-44',1,'revenge')];us.bench[0].benchSlot=0;us.bench[0].energy={Water:1};us.hand=[];us.deck=[{cardId:'base1-71',uid:'search'},{cardId:'base1-58',uid:'draw'}];them.active=core.makePokemonSlot('sv8-57',1,'foe');them.active.energy={Grass:1,Lightning:1,Metal:1};them.bench=[];
 const hit=core.legalActions(s,foe).find(a=>a.type==='attack');assert.ok(hit,JSON.stringify(core.legalActions(s,foe)));core.applyAction(s,foe,hit);
 for(let i=0;i<30&&['promote','effectChoice'].includes(s.phase);i++){const who=s.phase==='promote'?s.promotionSide:s.choiceSide;const a=core.legalActions(s,who).find(x=>!x.choiceSkip);assert.ok(a);core.applyAction(s,who,a);}
 assert.equal(us.lastOpponentAttackKoTurn,8);assert.ok(us.hand.some(r=>r.uid==='search'));assert.equal(us.active.cardId,'swsh10-44');assert.equal(s.activeSide,side);
 const hit2=core.legalActions(s,side).find(a=>a.type==='attack'&&a.attackIndex===0);assert.ok(hit2);core.applyAction(s,side,hit2);assert.equal(them.active.damage,120);assert.ok(them.active.conditions.confusion);
});
test('revenge bonus does not activate from own-turn self-sacrifice or generic KO',()=>{
 const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:789});s.turnNumber=9;const us=s.sides.player,them=s.sides.opponent;us.active=core.makePokemonSlot('bw1-91',1,'revenge');them.active=core.makePokemonSlot('sv8-57',1,'foe');const calc=()=>fx.resolveAttack(c('bw1-91').attacks[0],{state:s,side:'player',foeSide:'opponent',attacker:us.active,defender:them.active,cardById:c,random:()=>.2,isAttack:true}).damage;
 us.lastKnockoutTurn=9;assert.equal(calc(),20);us.lastKnockoutTurn=8;assert.equal(calc(),20);us.lastOpponentAttackKoTurn=8;assert.equal(calc(),90);s.turnNumber=11;assert.equal(calc(),20);
});
