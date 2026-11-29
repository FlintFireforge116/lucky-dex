'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),core=require('../app/src/main/assets/tcgp-battle-core.js'),ai=require('../app/src/main/assets/tcgp-battle-ai.js');
function fixture(side='player',active='base1-46',bench='base1-63'){
 const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:800,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;
 const p=s.sides[side],f=s.sides[side==='player'?'opponent':'player'];p.turnCount=4;p.active=core.makePokemonSlot(active,1,'a');p.bench=[core.makePokemonSlot(bench,1,'b')];p.active.energy={Fire:1};p.bench[0].energy={Water:1};p.hand=[];p.deck=[];p.energyType='Fire';p.energyAvailable=true;p.energyUsed=false;p.handEnergyUsed=false;f.active=core.makePokemonSlot('base1-4',1,'f');f.bench=[];f.hand=[];return s;
}
for(const side of ['player','opponent'])test(side+' CPU powers a stronger attack even though a cheap attack is already ready',()=>{
 const s=fixture(side),a=ai.chooseAction(s,side,'Expert',0);assert.equal(a.type,'attach');assert.equal(a.target,'active');core.applyAction(s,side,a);assert.equal(core.attackAvailability(s,side,1).usable,true);
});
test('wrong typed Energy does not advance named cost; a ready cheap attack does not mask stronger attack',()=>{
 const f=ai._test.classicAttachmentProgress,attacks=[{cost:'C',damage:10},{cost:'RC',damage:30}];assert.equal(f(attacks,{Water:1},{Water:2}),0);assert.ok(f(attacks,{Water:1},{Water:1,Fire:1})>50);assert.equal(f([{cost:'RR',damage:100}],{Fire:2},{Fire:3}),0);
});
test('ordinary visible evolution gives a bounded bonus, never consults hidden deck',()=>{
 const s=fixture('player'),p=s.sides.player,a={type:'attach',target:'active'},score=()=>ai._test.attachScore(a,s,'player');p.active.energy={Fire:2};const baseline=score();p.deck=[{cardId:'base1-24',uid:'hidden'}];assert.equal(score(),baseline);p.hand=[{cardId:'base1-24',uid:'visible'}];assert.ok(score()>baseline);p.hand=[{cardId:'base1-42',uid:'wrong'}];assert.equal(score(),baseline);
});
test('when active has finished charging, prioritize meaningful progress on a reserve',()=>{
 const s=fixture('player','base1-46','base1-46'),p=s.sides.player;p.active.energy={Fire:2};p.bench[0].energy={Fire:1};const a=ai.chooseAction(s,'player','Expert',0);assert.equal(a.type,'attach');assert.equal(a.target,'bench');core.applyAction(s,'player',a);assert.equal(p.bench[0].energy.Fire,2);
});
test('physical Basic Energy and Zone Energy retain separate legal attachments',()=>{
 const s=fixture(),p=s.sides.player;const energy=C.CARDS.find(c=>c.basicEnergy&&c.subtype==='Fire'&&c.battleEnabled);assert.ok(energy);p.hand=[{cardId:energy.id,uid:'physical'}];const options=core.legalActions(s,'player');assert.ok(options.some(a=>a.type==='attach'));assert.ok(options.some(a=>a.type==='attachSpecial'));const action=options.find(a=>a.type==='attachSpecial'&&a.target==='active');assert.ok(ai._test.attachScore(action,s,'player')>50);core.applyAction(s,'player',action);assert.equal(p.handEnergyUsed,true);assert.ok(core.legalActions(s,'player').some(a=>a.type==='attach'));
});
test('Double Colorless speculative evolution does not use hidden deck identities',()=>{
 const s=fixture('player','base1-69'),p=s.sides.player;p.active.energy={Grass:1};p.active.playedOnSideTurn=p.turnCount;p.bench=[];p.energyUsed=true;p.energyAvailable=false;p.hand=[{cardId:'base1-96',uid:'dce'}];p.deck=[{cardId:'base1-33',uid:'hidden'}];
 assert.ok(core.legalActions(s,'player').some(a=>a.type==='attachSpecial'));assert.notEqual(ai.chooseAction(s,'player','Expert',0).type,'attachSpecial');
 p.hand.push({cardId:'base1-33',uid:'visible'});const a=ai.chooseAction(s,'player','Expert',0);assert.equal(a.type,'attachSpecial');assert.equal(a.target,'active');
});
