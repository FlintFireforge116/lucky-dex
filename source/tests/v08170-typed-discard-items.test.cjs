'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',classic=require(A+'tcg-classic-battle-data'),data=require(A+'tcgp-battle-data'),core=require(A+'tcgp-battle-core'),fx=require(A+'tcgp-battle-effects'),ui=require(A+'tcgp-battle-ui');
const ref=(cardId,uid)=>({cardId,uid});
function scene(side='player',item='swsh1-170'){
 const s=core.createBattle({format:'classic',playerDeck:classic.CLASSIC30_LOANER_DECK,opponentDeck:classic.CLASSIC30_LOANER_DECK,seed:31,firstSide:side,playerEnergyTypes:['Metal','Psychic'],opponentEnergyTypes:['Metal','Psychic']});
 s.phase='battle';s.activeSide=side;s.turnNumber=21;
 const us=s.sides[side],them=s.sides[side==='player'?'opponent':'player'];
 for(const b of [us,them]){b.turnCount=10;b.hand=[];b.discard=[];b.energyDiscard={};b.energyAvailable=true;b.energyUsed=false;b.handEnergyUsed=false;b.bench=[];}
 us.active=core.makePokemonSlot('sv8-130',1,'active');us.bench=['sv8-130','bw2-76','bw2-76'].map((id,i)=>({...core.makePokemonSlot(id,1,'bench'+i),benchSlot:i}));them.active=core.makePokemonSlot('sv4-106',1,'enemy');us.hand=[ref(item,'item')];return {s,us,them,side,item};
}
function actions(h){return core.legalActions(h.s,h.side).filter(a=>a.type==='trainer'&&a.cardId===h.item);}
function play(h,pred){const a=core.legalActions(h.s,h.side).find(pred);assert.ok(a);core.applyAction(h.s,h.side,a);return a;}
for(const side of ['player','opponent'])for(const item of ['swsh1-170','swsh1-214']){
 test(`${side} ${item} attaches after real hand and Zone attachments, to exact Bench slot`,()=>{
  const h=scene(side,item);h.us.energyType='Metal';h.us.energySupply=['Metal','Psychic'];h.us.energyDiscard={Metal:2,Water:1};h.us.hand.push(ref('lental-basic-metal','hand-energy'),ref('lental-basic-metal','other-hand-energy'));
  play(h,a=>a.type==='attachSpecial'&&a.target==='active');play(h,a=>a.type==='attach'&&a.target==='active');assert.equal(h.us.handEnergyUsed,true);assert.equal(h.us.energyUsed,true);
  assert.deepEqual(actions(h).map(a=>a.benchIndex),[0,1,2]);const before=JSON.stringify(h.us.energySupply);play(h,a=>a.type==='trainer'&&a.cardId===item&&a.benchIndex===1);
  assert.equal(h.s.phase,'battle');assert.equal(h.us.bench[1].energy.Metal,1);assert.equal(h.us.bench[0].energy.Metal||0,0);assert.equal(h.us.bench[2].energy.Metal||0,0);assert.equal(h.us.energyDiscard.Metal,1);assert.equal(h.us.energyDiscard.Water,1);assert.equal(h.us.active.energy.Metal,2);assert.equal(h.us.handEnergyUsed,true);assert.equal(h.us.energyUsed,true);assert.equal(JSON.stringify(h.us.energySupply),before);assert.ok(h.us.discard.some(x=>x.uid==='item'));assert.ok(!core.legalActions(h.s,side).some(a=>a.type==='attach'||a.type==='attachSpecial'));
 });
 test(`${side} ${item} recognizes a physical HGSS Basic Metal with energyType-only metadata`,()=>{
  const h=scene(side,item);h.us.discard=[ref('hgss1-122','physical-metal'),ref('base1-96','dce')];assert.equal(data.cardById('hgss1-122').subtype,undefined);assert.equal(data.cardById('hgss1-122').energyType,'Metal');play(h,a=>a.type==='trainer'&&a.cardId===item&&a.benchIndex===2);assert.equal(h.us.bench[2].energy.Metal,1);assert.equal(h.us.handEnergyUsed,false);assert.equal(h.us.energyUsed,false);assert.ok(!h.us.discard.some(x=>x.uid==='physical-metal'));assert.ok(h.us.discard.some(x=>x.uid==='dce'));
 });
 test(`${side} ${item} requires discarded matching Energy and matching Bench; respects Item lock`,()=>{
  const h=scene(side,item);h.us.energyDiscard={Water:2};h.us.discard=[ref('base1-96','dce')];assert.deepEqual(actions(h),[]);h.us.energyDiscard.Metal=2;h.us.bench=[{...core.makePokemonSlot('sv4-106',1,'wrong'),benchSlot:2}];assert.deepEqual(actions(h),[]);h.us.bench=[{...core.makePokemonSlot('bw2-76',1,'valid'),benchSlot:2}];assert.deepEqual(actions(h).map(a=>a.benchIndex),[2]);h.us.bw9ItemsLockedUntil=h.s.turnNumber;assert.deepEqual(actions(h),[]);assert.equal(h.us.energyDiscard.Metal,2);
 });
}
for(const side of ['player','opponent'])for(const item of ['me2-94','me3-117'])test(`${side} ${item} Wondrous Patch shares direct typed Bench recovery`,()=>{
 const h=scene(side,item);h.us.active=core.makePokemonSlot('me2-35',1,'active');h.us.bench=[{...core.makePokemonSlot('me2-35',1,'psy'),benchSlot:2},{...core.makePokemonSlot('bw2-76',1,'metal'),benchSlot:0}];h.us.energyDiscard={Psychic:1,Metal:1};assert.deepEqual(actions(h).map(a=>a.benchIndex),[2]);play(h,a=>a.type==='trainer'&&a.cardId===item);assert.equal(core.benchSlotAt(h.us,2).energy.Psychic,1);assert.equal(h.us.energyDiscard.Psychic,0);assert.equal(h.us.energyDiscard.Metal,1);assert.equal(h.us.active.energy.Psychic||0,0);
});
test('drag mapping and action labels distinguish duplicate Klinklang slots; invalid drop is rejected',()=>{
 const h=scene();h.us.energyDiscard={Metal:2};const menu=core.legalActions(h.s,'player'),indices=ui.centerHandActionIndices(menu,0);assert.equal(indices.length,3);assert.equal(ui.directHandDropActionIndex(menu,h.s,0,'active',0),-1);assert.equal(ui.directHandDropActionIndex(menu,h.s,0,'opponentBench',0),-1);for(const i of [0,1,2]){const action=menu[ui.directHandDropActionIndex(menu,h.s,0,'bench',i)];assert.equal(action.benchIndex,i);assert.match(ui.actionLabel(action,h.s,'player'),new RegExp('Bench '+(i+1)));}assert.match(ui._test.typedDiscardItemHint(h.s,data.cardById(h.item),true),/Benched Metal/);
});
test('UI explains why total discarded Energy may not qualify, missing Bench, and battle restriction',()=>{
 const h=scene(),card=data.cardById(h.item);h.us.energyDiscard={Water:2};assert.match(ui._test.typedDiscardItemHint(h.s,card,false),/needs Basic Metal Energy/);h.us.energyDiscard={Metal:1};h.us.bench=[];assert.match(ui._test.typedDiscardItemHint(h.s,card,false),/needs a Benched Metal/);h.us.bench=[{...core.makePokemonSlot('bw2-76',1,'b'),benchSlot:0}];h.us.bw9ItemsLockedUntil=h.s.turnNumber;assert.match(ui._test.typedDiscardItemHint(h.s,card,false),/battle restrictions/);
});
for(const side of ['player','opponent'])test(`${side} can play two Metal Saucers in one turn with two discarded Basic Metal`,()=>{
 const h=scene(side);h.us.energyDiscard={Metal:2};h.us.hand.push(ref('swsh1-170','second'));h.us.handEnergyUsed=true;h.us.energyUsed=true;
 for(const i of [1,2])play(h,a=>a.type==='trainer'&&a.cardId===h.item&&a.benchIndex===i);
 assert.equal(h.us.bench[1].energy.Metal,1);assert.equal(h.us.bench[2].energy.Metal,1);assert.equal(h.us.energyDiscard.Metal,0);assert.equal(h.us.handEnergyUsed,true);assert.equal(h.us.energyUsed,true);assert.equal(h.us.discard.filter(r=>r.cardId===h.item).length,2);
});
test('physical HeartGold SoulSilver Psychic recovery, and stale root is rejected without spending Item',()=>{
 const h=scene('player','me2-94');h.us.bench=[{...core.makePokemonSlot('me2-35',1,'psy'),benchSlot:2}];h.us.discard=[ref('hgss1-119','physical-psy')];const old=actions(h)[0];assert.ok(old);h.us.discard=[];assert.throws(()=>core.applyAction(h.s,'player',old));assert.equal(h.us.hand.length,1);assert.equal(h.us.discard.length,0);h.us.discard=[ref('hgss1-119','physical-psy')];play(h,a=>a.type==='trainer'&&a.cardId===h.item);assert.equal(h.us.bench[0].energy.Psychic,1);assert.ok(!h.us.discard.some(r=>r.uid==='physical-psy'));
});
