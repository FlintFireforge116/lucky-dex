'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',data=require(A+'tcg-classic-battle-data'),core=require(A+'tcgp-battle-core');
const modern=['bw1-71','bw4-102','bwp-BW09','sm8-106','rsv10pt5-62','rsv10pt5-143'];

function scene(side,id,targetId,energy){const s=core.createBattle({format:'classic',playerDeck:data.CLASSIC30_LOANER_DECK,opponentDeck:data.CLASSIC30_LOANER_DECK,seed:31,firstSide:side,playerEnergyTypes:['Metal'],opponentEnergyTypes:['Metal']});s.phase='battle';s.activeSide=side;s.turnNumber=8;const other=side==='player'?'opponent':'player';for(const w of ['player','opponent']){const b=s.sides[w];b.turnCount=4;b.hand=[];b.discard=[];b.energyDiscard={};b.active=core.makePokemonSlot(w===side?id:targetId,1,w+'a');b.active.weaknessOverride='None';b.active.resistanceOverride='None';b.bench=[{...core.makePokemonSlot('LAB-SUBSTITUTE',1,w+'b'),benchSlot:0}];}const us=s.sides[side],them=s.sides[other];us.active.energy={...energy};const attacker=us.active,defender=them.active;defender.energy={Metal:1,Lightning:1};if(id==='sm8-106')them.prizes.length=2;return {s,side,id,us,them,attacker,defender};}
const ui=require(A+'tcgp-battle-ui');
for(const side of ['player','opponent'])for(const id of modern){
 for(const target of ['opponentActive','opponentBench'])test(`${side} ${id} copies Aqua Dive to ${target}`,()=>{const h=scene(side,id,'sv2-41',{Psychic:1,Water:3,Darkness:1});const b=h.them.bench[0];const options=core.legalActions(h.s,side).filter(a=>a.type==='attack'&&a.choiceCardId==='sv2-41'&&a.choiceAttackIndex===1);const a=options.find(a=>a.target===target);assert.ok(a,JSON.stringify(options));core.applyAction(h.s,side,a);assert.equal(h.defender.damage,target==='opponentActive'?60:0);assert.equal(b.damage,target==='opponentBench'?60:0);});
}
for(const side of ['player','opponent'])test(`${side} Nightcap copies Bench donor but hits Active`,()=>{const h=scene(side,'sm8-106','LAB-SUBSTITUTE',{Psychic:1});const b={...core.makePokemonSlot('sv2-41',1,'donor'),benchSlot:0};h.them.bench=[b];const a=core.legalActions(h.s,side).find(a=>a.type==='attack'&&a.choiceCardId==='sv2-41'&&a.choiceAttackIndex===1&&a.target==='opponentActive');assert.ok(a);core.applyAction(h.s,side,a);assert.equal(h.defender.damage,60);assert.equal(b.damage,0);});

// All independent donor/recipient combinations, including two identical prints.
for(const side of ['player','opponent'])for(const donorIndex of [0,2])for(const targetIndex of [null,0,2])test(`${side} Nightcap duplicate donor ${donorIndex} target ${targetIndex}`,()=>{
 const h=scene(side,'sm8-106','LAB-SUBSTITUTE',{Psychic:1});h.them.bench=[0,2].map(i=>({...core.makePokemonSlot('sv2-41',1,'donor'+i),benchSlot:i}));
 const options=core.legalActions(h.s,side).filter(a=>a.type==='attack'&&a.choiceCardId==='sv2-41'&&a.choiceAttackIndex===1);assert.equal(options.length,6);
 const a=options.find(a=>a.choiceBenchIndex===donorIndex&&(targetIndex===null?a.target==='opponentActive':a.target==='opponentBench'&&a.benchIndex===targetIndex));assert.ok(a);
 const label=ui._test.copiedAttackLabel(a,h.s,side);assert.match(label,new RegExp('COPY Paldean Tauros \\(Bench '+(donorIndex+1)+'\\)'));assert.match(label,new RegExp('Target '+(targetIndex===null?'Active':'Bench '+(targetIndex+1))));
 assert.equal(new Set(options.map(a=>ui._test.copiedAttackLabel(a,h.s,side))).size,6);
 core.applyAction(h.s,side,a);assert.equal(h.defender.damage,targetIndex===null?60:0);for(const b of h.them.bench)assert.equal(b.damage,b.benchSlot===targetIndex?60:0);
});
// Additional users of the same shared board-copy handler.
for(const side of ['player','opponent'])for(const id of ['base1-5','dp1-22','ecard2-36','sv6-79','sv3pt5-151'])test(`${side} ${id} copies Aqua Dive to Bench`,()=>{
 const h=scene(side,id,'sv2-41',{Psychic:3,Water:3,Darkness:3});const b=h.them.bench[0];const a=core.legalActions(h.s,side).find(a=>a.type==='attack'&&a.choiceCardId==='sv2-41'&&a.choiceAttackIndex===1&&a.target==='opponentBench');assert.ok(a);core.applyAction(h.s,side,a);assert.equal(h.defender.damage,0);assert.equal(b.damage,60);
});
