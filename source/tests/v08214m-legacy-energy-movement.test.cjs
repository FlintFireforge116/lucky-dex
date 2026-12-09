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
const cycle=(h,src,dst,pick)=>resolve(h,{type:'neoRule',rule:'discovery:energyCycleTarget',defenderUid:src.uid,choice:pick},bench(dst.benchSlot));
const warp=(h,src,pick)=>resolve(h,fxRule('sm7Rule','swsh2EnergyWarp'),{...bench(src.benchSlot),...pick});
const florges=(h,src,dst,pick)=>{let q=resolve(h,fxRule('lentalRule','florgesTransfer113'));q=step(h,q,{...active,...pick});step(h,q,bench(dst.benchSlot));};
const scramble=(h)=>{let q=resolve(h,rule('bw8:scrambleSwitch'));q=step(h,q,bench());return step(h,q,option(0));};
for(const side of ['player','opponent'])for(const keep of [true,false]){
 const dstId=keep?'base1-2':'base1-58',label=keep?'compatible':'incompatible';
 test(`${side} Energy Cycle ${label}`,()=>{const h=scene(side,'neo2-52',[],'base1-2',[dstId]),src=h.f.active,dst=h.f.bench[0],r=ref('ex4-88');src.specialEnergy=[r];let q=resolve(h,rule('discovery:energyCycle'));q=step(h,q,option(0));step(h,q,bench());check(h,h.f,src,dst,r,keep);});
 test(`${side} Energy Warp ${label}`,()=>{const h=scene(side,'swsh2-77',[],dstId,['base1-2']),src=h.f.bench[0],dst=h.f.active,r=ref('ex4-88');src.specialEnergy=[r];let q=resolve(h,fxRule('sm7Rule','swsh2EnergyWarp'));assert.ok(q);step(h,q,{...bench(),effectSpecialEnergyUid:r.uid});check(h,h.f,src,dst,r,keep);});
 test(`${side} Florges Energy Transfer ${label}`,()=>{const h=scene(side,'SNAPFLORIO-054',[dstId]),src=h.b.active,dst=h.b.bench[0],r=ref('ex4-88');src.specialEnergy=[r];florges(h,src,dst,{effectSpecialEnergyUid:r.uid});check(h,h.b,src,dst,r,keep);assert.equal(h.triggers||0,0);});
 test(`${side} Scramble Switch ${label}`,()=>{const h=scene(side,'base1-2',[dstId]),src=h.b.active,dst=h.b.bench[0],r=ref('ex4-88');src.specialEnergy=[r];scramble(h);assert.equal(h.b.active,dst);check(h,h.b,src,dst,r,keep);});
}
for(const side of ['player','opponent']){
 test(`${side} Energy Cycle preserves conversion`,()=>{const h=scene(side,'neo2-52',[],'base1-2',['base1-58','neo3-12']),src=h.f.active,dst=h.f.bench[0],conv=convert(h,h.f,src,h.f.bench[1]);cycle(h,src,dst,{type:'Water'});assert.equal(dst.energy.Water,1);assert.equal(conv.targetUid,dst.uid);});
 test(`${side} Energy Warp preserves conversion`,()=>{const h=scene(side,'swsh2-77',[],'base1-58',['base1-2','neo3-12']),src=h.f.bench[0],dst=h.f.active,conv=convert(h,h.f,src,h.f.bench[1]);warp(h,src,{effectEnergyType:'Water'});assert.equal(dst.energy.Water,1);assert.equal(conv.targetUid,dst.uid);});
 test(`${side} Florges preserves conversion without triggering attach`,()=>{const h=scene(side,'SNAPFLORIO-054',['base1-58','neo3-12']),src=h.b.active,dst=h.b.bench[0],conv=convert(h,h.b,src,h.b.bench[1]);florges(h,src,dst,{effectEnergyType:'Water'});assert.equal(dst.energy.Water,1);assert.equal(conv.targetUid,dst.uid);assert.equal(h.triggers||0,0);});
 test(`${side} Scramble Switch preserves conversion`,()=>{const h=scene(side,'base1-2',['base1-58','neo3-12']),src=h.b.active,dst=h.b.bench[0],conv=convert(h,h.b,src,h.b.bench[1]);scramble(h);assert.equal(dst.energy.Water,1);assert.equal(conv.targetUid,dst.uid);});
 test(`${side} Plasma Transfer moves only physical Plasma Energy`,()=>{const h=scene(side,'bw10-74',['base1-58']),src=h.b.active,dst=h.b.bench[0],r=ref('bw8-127'),other=ref('ex4-88','other');src.specialEnergy=[other,r];let q=resolve(h,rule('bw10:plasmaTransfer'));assert.equal(q.options.length,2);q=step(h,q,option(0));step(h,q,bench());check(h,h.b,src,dst,r,true);assert.deepEqual(src.specialEnergy,[other]);assert.equal(h.triggers||0,0);});
 test(`${side} Prankish returns physical Special Energy to deck top`,()=>{const h=scene(side,'swsh2-75',[],'base1-2'),src=h.f.active,r=ref('ex4-88');src.specialEnergy=[r];let q=resolve(h,fxRule('sm7Rule','swsh2Prankish'));step(h,q,{...active,effectSpecialEnergyUid:r.uid});assert.equal(h.f.deck[0],r);assert.deepEqual(src.specialEnergy,[]);});
}
