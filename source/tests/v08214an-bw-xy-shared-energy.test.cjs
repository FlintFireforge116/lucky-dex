'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data'),core=require(A+'tcgp-battle-core'),fx=require(A+'tcgp-battle-effects');
const ref=(cardId,uid='energy')=>({cardId,uid});
function scene(side,active,bench,enemy='base1-2',enemyBench=[]){const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:214,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;for(const w of ['player','opponent']){const b=s.sides[w];b.turnCount=4;b.active=core.makePokemonSlot(w===side?active:enemy,1,w+'a');b.bench=(w===side?bench:enemyBench).map((id,i)=>({...core.makePokemonSlot(id,1,w+'b'+i),benchSlot:i}));b.hand=[];b.discard=[];b.energyDiscard={};}return {s,b:s.sides[side],f:s.sides[side==='player'?'opponent':'player'],side};}
const rule=rule=>({type:'neoRule',rule}),option=choiceOption=>({choiceOption}),bench=(choiceBenchIndex=0)=>({choiceTarget:'bench',choiceBenchIndex}),active={choiceTarget:'active'};
function resolve(h,e,action){let choice;const ctx={...core.effectContext(h.s,h.side,action||{},h.b.active),random:()=>0.1,onEnergyAttached:()=>{h.triggers=(h.triggers||0)+1;},resolvingChoice:!!action,requestChoice:x=>choice=x};fx.applyEffect(e,ctx);return choice;}
function step(h,q,a){assert.ok(q?.effect,'Expected effect choice');return resolve(h,q.effect,a);}
function check(h,owner,src,dst,r,keep){assert.equal(src.specialEnergy.some(x=>x.uid===r.uid),false);assert.equal(dst.specialEnergy.find(x=>x.uid===r.uid),keep?r:undefined);assert.equal(owner.discard.filter(x=>x.uid===r.uid).length,keep?0:1);assert.equal((owner===h.b?h.f:h.b).discard.filter(x=>x.uid===r.uid).length,0);assert.deepEqual(owner.energyDiscard,{});}
function act(h,pred){const who=h.s.choiceSide||h.side;const options=core.legalActions(h.s,who),a=options.find(pred);assert.ok(a,JSON.stringify(options));core.applyAction(h.s,who,a);}
const ability=(h,actor,e,action)=>{let choice;fx.applyEffect(e,{...core.effectContext(h.s,h.side,action||{},actor),random:()=>0.1,onEnergyAttached:()=>{h.triggers=(h.triggers||0)+1;},resolvingChoice:!!action,requestChoice:x=>choice=x});return choice;};
const fxRule=(type,rule)=>({type,rule});
const convert=(h,owner,src,source,type='Fire')=>{src.energy={Water:1};const conv={sourceUid:source.uid,targetUid:src.uid,from:'Water',to:type,turn:h.s.turnNumber};owner.neoEnergyConversions=[conv];return conv;};
const moves=['bw11:energySwitch','bw11:replace','bw9:pistonHeadbutt','xy1:yCyclone'];
function runMove(h,k){let q=resolve(h,rule(k));q=step(h,q,option(0));step(h,q,bench());}
const discards=['bw10:gBooster','bw11:crushingHammer','bw11:cleave','bw9:payback','xy1:teamFlareGrunt'];
function runDiscard(h,k){let q=resolve(h,rule(k));if(q)step(h,q,option(0));}
for(const side of ['player','opponent']){
 for(const k of moves)for(const suppressed of [false,true])test(`${side} ${k} moves ${suppressed?'dormant':'live'} conversion`,()=>{
  const h=scene(side,'base1-2',['base1-58','neo3-12'],'base1-2',['base1-58','neo3-12']),owner=k==='bw9:pistonHeadbutt'?h.f:h.b,src=owner.active,dst=owner.bench[0],converter=owner.bench[1],r=convert(h,owner,src,converter);
  if(suppressed)converter.conditions={sleep:true};assert.equal(fx.neoBasicUnits(h.s,src,C.cardById)[0].type,suppressed?'Water':'Fire');
  runMove(h,k);assert.equal(src.energy.Water,0);assert.equal(dst.energy.Water,1);assert.equal(r.targetUid,dst.uid);assert.equal(h.triggers||0,0);converter.conditions={};assert.equal(fx.neoBasicUnits(h.s,dst,C.cardById)[0].type,'Fire');
 });
 for(const k of moves.filter(x=>!x.endsWith('energySwitch')))for(const keep of [false,true])test(`${side} ${k} ${keep?'compatible':'incompatible'} physical Special`,()=>{
  const dstId=keep?'base1-2':'base1-58',h=scene(side,'base1-2',[dstId],'base1-2',[dstId]),owner=k==='bw9:pistonHeadbutt'?h.f:h.b,src=owner.active,dst=owner.bench[0],r=ref('ex4-88');src.specialEnergy=[r];runMove(h,k);check(h,owner,src,dst,r,keep);assert.equal(h.triggers||0,0);
 });
 for(const k of discards)for(const suppressed of [false,true])test(`${side} ${k} clears ${suppressed?'dormant':'live'} conversion`,()=>{
  const h=scene(side,'base1-2',['neo3-12'],'base1-2',['neo3-12']),owner=k==='bw10:gBooster'?h.b:h.f,src=owner.active,converter=owner.bench[0],r=convert(h,owner,src,converter);if(suppressed)converter.conditions={sleep:true};if(k==='bw9:payback')h.f.prizes=[ref('base1-2','prize')];if(k==='bw11:cleave')src.energy.Water=2;
  runDiscard(h,k);assert.equal(src.energy.Water,0);assert.equal(owner.energyDiscard.Water,k==='bw11:cleave'?2:1);assert.equal(r.targetUid,null);converter.conditions={};src.energy.Water=1;assert.equal(fx.neoBasicUnits(h.s,src,C.cardById)[0].type,'Water');
 });
}
