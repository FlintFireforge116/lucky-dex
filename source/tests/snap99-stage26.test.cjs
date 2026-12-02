'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const effects=require('../app/src/main/assets/tcgp-battle-effects'),snap=require('../app/src/main/assets/tcg-classic-snap99'),data=require('../app/src/main/assets/tcg-classic-battle-data'),core=require('../app/src/main/assets/tcgp-battle-core');
const deck=[...Array(4).fill('sv1-30'),...Array(4).fill('sv1-32'),...Array(4).fill('sv1-33'),...Array(4).fill('sv1-36'),...Array(4).fill('sv1-188'),...Array(4).fill('sv1-180'),...Array(4).fill('sv1-189'),...Array(2).fill('sv1-194')];
const ref=(cardId,uid)=>({cardId,uid});
function scene(side,id,foeId='sv8-133'){const foe=side==='player'?'opponent':'player',s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:32,firstSide:side,playerEnergyTypes:['Fighting','Fire'],opponentEnergyTypes:['Fighting','Fire']});s.phase='battle';s.activeSide=side;s.turnNumber=8;for(const who of [side,foe]){const b=s.sides[who];b.turnCount=4;b.active=core.makePokemonSlot(who===side?id:foeId,1,who+'a');b.active.energy={Grass:4,Lightning:4,Fire:4,Water:4,Darkness:4,Psychic:4,Fighting:4};b.bench=[{...core.makePokemonSlot('sv1-36',1,who+'b'),benchSlot:0}];}return {s,foe,us:s.sides[side],them:s.sides[foe]};}
// Scripted RNG is used only by unit tests: test formerly truncated streaks
// beyond each historic cap, including the actual terminal tails.
const cases=[['neo3-49',1,20,115],['ecard1-75',0,20,115],['ex12-61',1,10,45],['ex12-93',1,20,45],['ex13-45',1,30,45],['ex8-107',0,30,115],['ex10-X',0,20,115],['sv9-34',1,90,115]];
for(const side of ['player','opponent']){
 for(const [id,index,mult,n] of cases){test(side+' '+id+' ends on first tails beyond previous cap',()=>{
  const {s,foe,us,them}=scene(side,id,'SNAP99-130');let calls=0;
  const ctx={state:s,side,foeSide:foe,attacker:us.active,defender:them.active,action:{},cardById:data.cardById,isAttack:true,random:()=>calls++<n?.1:.9};
  const a=data.cardById(id).attacks[index],result=effects.resolveAttack(a,ctx);
  assert.equal(result.damage,mult*n);assert.equal(calls,n+1);
  const logs=s.log.filter(x=>x.type==='coin'&&Array.isArray(x.results));
  assert.deepEqual(logs.flatMap(x=>x.results.map(Boolean)),[...Array(n).fill(true),false]);
 });}
 test(side+' real Evaluation coin outcomes match a seeded long streak',()=>{
  const {s}=scene(side,'neo3-49','SNAP99-130');let seed=1,n=0;
  for(;seed<200000;seed++){let x=seed;for(n=0;n<20;n++){x^=x<<13;x^=x>>>17;x^=x<<5;if((x>>>0)>=2147483648)break;}if(n>=8&&n<20)break;}
  assert.ok(n>=8&&seed<200000);const before=JSON.stringify(s),r=core.snap99EvaluationDemonstrate(s,side,1,seed);
  assert.equal(r.technique.damage,20*n);assert.deepEqual(r.coins.flatMap(x=>x.results),[...Array(n).fill(true),false]);assert.equal(JSON.stringify(s),before);
 });
 test(side+' fixed four-coin attack still uses exactly four flips',()=>{
  const {s,foe,us,them}=scene(side,'SNAP99-078','SNAP99-130');let calls=0;const ctx={state:s,side,foeSide:foe,attacker:us.active,defender:them.active,action:{},cardById:data.cardById,isAttack:true,random:()=>{calls++;return .1;}};
  const r=effects.resolveAttack({name:'Fixed',damage:0,effect:{type:'coinDamage',coins:4,amount:50,mode:'replace'}},ctx);assert.equal(r.damage,200);assert.equal(calls,4);
 });
 test(side+' impossible all-head RNG throws instead of awarding capped score',()=>{
  const {s,foe,us,them}=scene(side,'neo3-49','SNAP99-130');const ctx={state:s,side,foeSide:foe,attacker:us.active,defender:them.active,action:{},cardById:data.cardById,isAttack:true,random:()=>.1};assert.throws(()=>effects.resolveAttack(data.cardById('neo3-49').attacks[1],ctx),/Coin sequence exceeded/);
 });
}
for(const side of ['player','opponent']){
 for(const [id,heads,expectedDraws] of [['dp7-65',35,35],['ex12-26',45,90]])test(side+' '+id+' support attack continues beyond old cap',()=>{
  const {s,foe,us,them}=scene(side,id,'SNAP99-130');let calls=0,draws=0;
  const ctx={state:s,side,foeSide:foe,attacker:us.active,defender:them.active,action:{},cardById:data.cardById,isAttack:true,random:()=>calls++<heads?.1:.9,drawCard:()=>{draws++;}};
  effects.applyEffect(data.cardById(id).attacks[0].effect,ctx);
  assert.equal(draws,expectedDraws);assert.equal(calls,heads+1);
  const coins=s.log.filter(x=>x.type==='coin'&&Array.isArray(x.results));assert.deepEqual(coins.flatMap(x=>x.results),[...Array(heads).fill(true),false]);
 });
 test(side+' Hyper Whirlpool resolves full streak then requests Energy choice',()=>{
  const {s,foe,us,them}=scene(side,'dp5-34','SNAP99-130');let calls=0,choice;
  const ctx={state:s,side,foeSide:foe,attacker:us.active,defender:them.active,action:{},cardById:data.cardById,isAttack:true,random:()=>calls++<35?.1:.9,requestChoice:x=>{choice=x;}};
  effects.applyEffect(data.cardById('dp5-34').attacks[1].effect,ctx);
  assert.equal(calls,36);assert.ok(choice);assert.equal(choice.effect.remaining,35);assert.deepEqual(s.log.find(x=>x.reason==='Hyper Whirlpool').results,[...Array(35).fill(true),false]);
 });
}
