'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data'),core=require(A+'tcgp-battle-core'),fx=require(A+'tcgp-battle-effects');
const ref=(cardId,uid)=>({cardId,uid});
function scene(side,active='base1-58',bench='sv10-19'){
 const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:214,firstSide:side});
 s.phase='battle';s.activeSide=side;s.turnNumber=8;const foe=side==='player'?'opponent':'player';
 for(const w of [side,foe]){const b=s.sides[w];b.turnCount=4;b.active=core.makePokemonSlot(w===side?active:'base1-58',1,w+'a');b.bench=[{...core.makePokemonSlot(w===side?bench:'base1-58',1,w+'b'),benchSlot:0}];b.hand=[];b.discard=[];b.energyDiscard={};}
 return {s,b:s.sides[side],f:s.sides[foe],side};
}
function action(h,pred){const a=core.legalActions(h.s,h.side).find(pred);assert.ok(a,JSON.stringify(core.legalActions(h.s,h.side)));core.applyAction(h.s,h.side,a);}
function plan(h,id){h.b.hand=[ref(id,'plan')];action(h,a=>a.type==='trainer'&&a.cardId===id);assert.equal(h.s.phase,'effectChoice');}
function pick(h,uid){action(h,a=>a.type==='effectChoice'&&a.effectSpecialEnergyUid===uid);}
function assertDiscard(h,uid){assert.equal(h.b.active.specialEnergy.some(r=>r.uid===uid),false);assert.equal(h.b.bench[0].specialEnergy.some(r=>r.uid===uid),false);assert.equal(h.b.discard.filter(r=>r.uid===uid).length,1);}
for(const side of ['player','opponent']){
 for(const id of ['zsv10pt5-83','zsv10pt5-163','zsv10pt5-170']){
  test(`${side} ${id}: incompatible Rocket Energy is legal to select, discarded, and ends N's Plan`,()=>{const h=scene(side);h.b.bench[0].specialEnergy=[ref('sv10-182','rocket'),ref('base1-96','dce')];h.b.bench[0].energy={Fire:1};plan(h,id);pick(h,'rocket');assertDiscard(h,'rocket');assert.equal(h.s.phase,'battle');assert.equal(h.b.bench[0].specialEnergy[0].uid,'dce');assert.equal(h.b.bench[0].energy.Fire,1);assert.equal(h.b.energyDiscard.Fire,undefined);});
  test(`${side} ${id}: compatible transfer keeps physical UID and permits second move`,()=>{const h=scene(side,'sv10-19');h.b.bench[0].specialEnergy=[ref('sv10-182','rocket'),ref('base1-96','dce')];plan(h,id);pick(h,'rocket');assert.equal(h.b.active.specialEnergy[0].uid,'rocket');assert.equal(h.s.phase,'effectChoice');action(h,a=>a.choiceOption===0);pick(h,'dce');assert.equal(h.s.phase,'battle');assert.deepEqual(h.b.active.specialEnergy.map(r=>r.uid),['rocket','dce']);assert.equal(h.b.bench[0].specialEnergy.length,0);});
 }
 for(const [id,mon] of [['ex4-88','base1-2'],['ex8-93','base1-2'],['sm10-190','base1-2'],['swsh5-140','swsh5-9'],['xy10-115','base1-52']])test(`${side} ${id}: physical move discards incompatible Energy`,()=>{const h=scene(side,'base1-58',mon);h.b.bench[0].specialEnergy=[ref(id,'restricted')];plan(h,'zsv10pt5-83');pick(h,'restricted');assertDiscard(h,'restricted');assert.equal(h.s.phase,'battle');});
 test(`${side} suppressed Rocket Energy can remain attached after movement`,()=>{const h=scene(side);h.s.stadium={cardId:'swsh10-155',uid:'temple'};h.b.bench[0].specialEnergy=[ref('sv10-182','rocket')];plan(h,'zsv10pt5-83');pick(h,'rocket');assert.equal(h.b.active.specialEnergy[0]?.uid,'rocket');assert.equal(h.b.discard.some(r=>r.uid==='rocket'),false);});
 test(`${side} Aurora and Holon movement do not replay hand attachment costs`,()=>{const h=scene(side);h.b.bench[0].specialEnergy=[ref('swsh1-186','aurora'),ref('ex13-44','holon')];plan(h,'zsv10pt5-83');pick(h,'aurora');action(h,a=>a.choiceOption===0);pick(h,'holon');assert.deepEqual(h.b.active.specialEnergy.map(r=>r.uid),['aurora','holon']);assert.equal(h.b.hand.length,0);assert.equal(h.b.discard.length,1);});
 test(`${side} SNAP board movement offers incompatible destination and discards once`,()=>{const h=scene(side,'sv10-19','base1-58');h.b.active.specialEnergy=[ref('sv10-182','rocket')];const e={type:'snap99MoveBoard',moveMode:'circus',left:1};h.b.bench[0].cardId='base1-21'; // Electrode
 let q;const c={...core.effectContext(h.s,side,{}),requestChoice:x=>q=x};fx.applyEffect(e,c);assert.ok(q);const i=q.effect.options.findIndex(x=>x.special==='rocket'&&x.dst===h.b.bench[0].uid);assert.ok(i>=0);fx.applyEffect(q.effect,{...c,resolvingChoice:true,action:{choiceOption:i}});assertDiscard(h,'rocket');});
}
const ai=require(A+'tcgp-battle-ai');
for(const side of ['player','opponent'])for(const difficulty of ['Beginner','Expert']){
 test(`${side} ${difficulty}: CPU declines an optional incompatible transfer`,()=>{const h=scene(side);h.b.bench[0].specialEnergy=[ref('sv10-182','rocket')];plan(h,'zsv10pt5-83');const a=ai.chooseAction(h.s,side,difficulty,1);assert.equal(a?.choiceSkip,true);});
 test(`${side} ${difficulty}: CPU selects compatible alternative and ends rather than discarding remaining Energy`,()=>{const h=scene(side);h.b.bench[0].specialEnergy=[ref('sv10-182','rocket'),ref('base1-96','dce')];plan(h,'zsv10pt5-83');const a=ai.chooseAction(h.s,side,difficulty,1);assert.equal(a?.effectSpecialEnergyUid,'dce');core.applyAction(h.s,side,a);const b=ai.chooseAction(h.s,side,difficulty,2);assert.equal(b?.choiceLabel,'Done');core.applyAction(h.s,side,b);assert.equal(h.s.phase,'battle');assert.equal(h.b.bench[0].specialEnergy[0].uid,'rocket');});
}
