'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),core=require('../app/src/main/assets/tcgp-battle-core.js'),ai=require('../app/src/main/assets/tcgp-battle-ai.js');
function fixture(side='player'){
 const foe=side==='player'?'opponent':'player';const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:798,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;
 const p=s.sides[side],f=s.sides[foe];p.turnCount=4;p.active=core.makePokemonSlot('swsh4-116',1,'beldum');p.active.energy={Metal:1,Colorless:1};p.bench=[];p.hand=[];p.energyUsed=true;p.deck=[{cardId:'swsh4-116',uid:'b2'},{cardId:'sm5-80',uid:'m1'}];f.active=core.makePokemonSlot('base1-4',1,'foe');f.bench=[];f.hand=[];return s;
}
for(const side of ['player','opponent'])test(side+' CPU chooses legal setup attack and deploys two Basics',()=>{
 const s=fixture(side),a=ai.chooseAction(s,side,'Intermediate',0);assert.equal(a.type,'attack');assert.equal(a.attackIndex,0);assert.ok(core.legalActions(s,side).some(x=>ai.sameAction(a,x)));core.applyAction(s,side,a);assert.equal(s.sides[side].bench.length,2);
});
test('bonus uses public counts only, declines with existing backup and vanishes when full or empty deck',()=>{
 const s=fixture(),p=s.sides.player,a={type:'attack',attackIndex:0},bonus=()=>ai._test.benchSetupAttackBonus(a,s,'player');assert.equal(bonus(),48);p.deck.forEach(r=>r.cardId='base1-71');assert.equal(bonus(),48);p.bench=[core.makePokemonSlot('sm5-80',1,'backup')];assert.equal(bonus(),20);p.bench.push(core.makePokemonSlot('swsh4-116',1,'backup2'));assert.equal(bonus(),0);p.bench=[];p.deck=[];assert.equal(bonus(),0);
});
test('does not reward ordinary attacks, Pocket, or attacks from another source',()=>{
 const s=fixture(),f=ai._test.benchSetupAttackBonus;assert.equal(f({type:'attack',attackIndex:1},s,'player'),0);assert.equal(f({type:'attack',attackIndex:0,sourceUid:'other'},s,'player'),0);s.format='pocket';assert.equal(f({type:'attack',attackIndex:0},s,'player'),0);
});
test('immediate opposing knockout outranks setup',()=>{
 const s=fixture(),f=s.sides.opponent;f.active.damage=110;const a=ai.chooseAction(s,'player','Intermediate',0);assert.equal(a.type,'attack');assert.equal(a.attackIndex,1);
});
