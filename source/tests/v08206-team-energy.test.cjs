'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data'),core=require(A+'tcgp-battle-core'),fx=require(A+'tcgp-battle-effects');
const groups=[
 [['ex4-86'],'ex4-1',{Water:1,Darkness:1},['Water','Darkness'],2],
 [['ex4-87'],'ex4-7',{Crystal:2},['Fighting','Darkness'],2],
 [['dc1-33'],'dc1-7',{Water:2},['Water'],2],
 [['dc1-34'],'dc1-12',{Fighting:2},['Fighting'],2],
 [['swsh5-140','swsh5-182'],'swsh5-9',{Crystal:2},['Water','Fighting'],2],
 [['swsh5-141','swsh5-183'],'swsh5-23',{Crystal:1},['Fighting','Darkness'],1],
 [['swsh6-157'],'swsh5-23',{Miracle:1},['Grass','Fire','Water','Lightning','Psychic','Fighting','Darkness','Metal','Fairy','Colorless'],1],
 [['swsh6-159'],'swsh5-9',{Miracle:1},['Grass','Fire','Water','Lightning','Psychic','Fighting','Darkness','Metal','Fairy','Colorless'],1],
 [['swsh8-244'],'swsh8-13',{Miracle:1},['Grass','Fire','Water','Lightning','Psychic','Fighting','Darkness','Metal','Fairy','Colorless'],1],
 [['sv10-182','me2pt5-217'],'sv10-19',{Crystal:2},['Psychic','Darkness'],2]
];
const all=['Grass','Fire','Water','Lightning','Psychic','Fighting','Darkness','Metal','Fairy','Colorless'];
function scene(side,id){const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:206,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;for(const w of ['player','opponent']){const b=s.sides[w];b.turnCount=4;b.active=core.makePokemonSlot(w===side?id:'base1-58',1,w+'a');b.bench=[{...core.makePokemonSlot('base1-58',1,w+'b'),benchSlot:0}];b.hand=[];b.discard=[];b.energyDiscard={};b.handEnergyUsed=false;}return {s,us:s.sides[side],side};}
function supply(h,r,map,types){assert.deepEqual(core.liveSpecialEnergySupply(h.s,h.side,h.us.active,r),map);for(const t of all)assert.equal(fx.attachedSpecialProvidesType(r,t,h.us.active,C.cardById,h.s),types.includes(t),t);}
for(const side of ['player','opponent'])for(const [ids,mon,map,types,units] of groups)for(const id of ids){
 test(`${side} ${id}: live eligible, Crystal Beach, suppression`,()=>{const h=scene(side,mon),r={cardId:id,uid:'energy'};h.us.active.specialEnergy=[r];supply(h,r,map,types);h.s.stadium={cardId:'ex14-75',uid:'beach'};supply(h,r,units===2?{Colorless:1}:map,units===2?['Colorless']:types);h.s.stadium={cardId:'swsh10-155',uid:'temple'};supply(h,r,{Colorless:1},['Colorless']);});
 test(`${side} ${id}: wrong recipient provides zero and is discarded`,()=>{const h=scene(side,'base1-58'),r={cardId:id,uid:'wrong'};h.us.active.specialEnergy=[r];supply(h,r,{},[]);h.s.stadium={cardId:'ex14-75',uid:'beach'};supply(h,r,{},[]);h.s.stadium=null;h.us.hand=[{cardId:'gym1-127',uid:'basic'}];const a=core.legalActions(h.s,side).find(a=>a.type==='attachSpecial'||a.type==='attachPhysicalBasic'||a.type==='attachHandEnergy'||a.type==='attachEnergy');assert.ok(a,JSON.stringify(core.legalActions(h.s,side).map(x=>x.type)));core.applyAction(h.s,side,a);assert.ok(h.us.discard.some(x=>x.uid==='wrong'));assert.ok(!h.us.active.specialEnergy.some(x=>x.uid==='wrong'));});
}
for(const side of ['player','opponent'])for(const [id,mon,yes,no] of [['ex4-87','ex4-7',['FF','FD','DD','CC'],['FFF','WW']],['swsh5-140','swsh5-9',['WW','WF','FF'],['WWW','DD']],['swsh5-141','swsh5-23',['F','D','C'],['FD','W']],['sv10-182','sv10-19',['PP','PD','DD'],['PPP','FF']]])test(`${side} ${id} exact flexible cost assignment`,()=>{const h=scene(side,mon);h.us.active.specialEnergy=[{cardId:id,uid:'energy'}];const pool=core.effectiveEnergy(h.s,side,h.us.active);for(const cost of yes)assert.ok(fx.canPayCost(pool,cost),cost);for(const cost of no)assert.ok(!fx.canPayCost(pool,cost),cost);});
for(const side of ['player','opponent'])for(const [id,mon,type] of [['swsh5-140','swsh5-9','Fighting'],['swsh5-141','swsh5-23','Darkness'],['swsh8-244','swsh8-13','Psychic'],['dc1-33','dc1-7','Water']])test(`${side} ${id} generic typed source menu follows the live provider`,()=>{const h=scene(side,mon);h.us.active.specialEnergy=[{cardId:id,uid:'selected'}];h.s.phase='effectChoice';h.s.choiceSide=side;h.s.pendingChoice={kind:'energySource',side,originSide:side,includeSpecial:true,energyTypes:[type]};const options=()=>core.legalActions(h.s,side).filter(a=>a.effectSpecialEnergyUid==='selected');assert.equal(options().length,1);h.s.stadium={cardId:'swsh10-155',uid:'temple'};assert.equal(options().length,0);h.s.stadium=null;h.us.active.cardId='base1-58';assert.equal(options().length,0);});
