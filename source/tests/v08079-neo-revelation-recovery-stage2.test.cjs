'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data'),core=require('../app/src/main/assets/tcgp-battle-core'),fx=require('../app/src/main/assets/tcgp-battle-effects'),O=require('../app/src/main/assets/tcg-classic-opponents'),B=require('../app/src/main/assets/tcg-classic-deck-builder');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N'};
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless'].includes(t));
const ref=(cardId,uid)=>({cardId,uid});
const slot=(id,uid,benchSlot)=>({...core.makePokemonSlot(id,1,uid),...(benchSlot===undefined?{}:{benchSlot})});
const deck=[...Array(4).fill('sv1-30'),...Array(4).fill('sv1-32'),...Array(4).fill('sv1-33'),...Array(4).fill('sv1-36'),...Array(4).fill('sv1-188'),...Array(4).fill('sv1-180'),...Array(4).fill('sv1-189'),...Array(2).fill('sv1-194')];
function scene(side,id){
 const foe=side==='player'?'opponent':'player',s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:32,firstSide:side,playerEnergyTypes:types,opponentEnergyTypes:types});
 s.phase='battle';s.activeSide=side;s.turnNumber=8;
 for(const who of [side,foe]){const b=s.sides[who];b.turnCount=4;b.active=slot(who===side?id:'sv10-104',who+'a');b.active.energy={};b.bench=[slot('sv10-104',who+'b',0),slot('sv10-104',who+'c',1)];b.hand=[];b.discard=[];b.energySupply=[];b.energyDiscard={};b.deck=Array.from({length:10},(_,i)=>ref('sv1-30',who+'d'+i));}
 return {s,us:s.sides[side],them:s.sides[foe]};
}
function act(s,side,pred){const a=core.legalActions(s,side).find(pred);assert.ok(a,JSON.stringify(core.legalActions(s,side)));core.applyAction(s,side,a);}
function finish(s,choose){for(let i=0;i<30&&s.phase==='effectChoice';i++){const who=s.choiceSide;const choices=core.legalActions(s,who);const a=choose?.(choices)||choices.find(x=>x.type==='effectChoice'&&!x.choiceSkip)||choices.find(x=>x.type==='effectChoice'&&x.choiceSkip);assert.ok(a,JSON.stringify(choices));core.applyAction(s,who,a);}assert.notEqual(s.phase,'effectChoice');}
function attack(s,side,index,choose){act(s,side,a=>a.type==='attack'&&a.attackIndex===index);finish(s,choose);}
function play(s,side,us,id){us.hand=[ref(id,'trainer')];act(s,side,a=>a.type==='trainer'&&a.cardId===id);finish(s);}


const ids=[4,20,21,38,42];
test('five cards restored, 23 Neo Revelation cards still restricted',()=>{for(const n of ids){const c=data.cardById('neo3-'+n);assert.equal(c.support.status,'FULL');assert.ok(data.isBattleEnabled(c));for(const a of c.attacks)assert.deepEqual(fx.validateEffect(a.effect),[]);}assert.equal(data.CARDS.filter(c=>c.setId==='neo3'&&c.support?.status==='PARTIAL').length,23);});
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' Aerowing safe damage and both coin outcomes',()=>{let x=scene(side,'neo3-20');x.us.active.energy={Water:4};attackWith(x,side,0,'keep');assert.equal(x.them.active.damage,40);const seen=new Set();for(let seed=1;seed<=60&&seen.size<2;seed++){x=scene(side,'neo3-20');x.s.rngState=seed*1234567;x.us.active.energy={Water:4};attackWith(x,side,0,'flip');const h=x.s.log.find(l=>l.reason==='Aerowing').heads;assert.equal(x.them.active.damage,h?80:0);seen.add(h);}assert.equal(seen.size,2);});
 test(side+' Lightning Strike optional typed discard',()=>{for(const sel of ['keep','discard']){const x=scene(side,'neo3-21');x.us.active.energy={Lightning:3,Water:1};attackWith(x,side,1,sel);assert.equal(x.them.active.damage,sel==='keep'?40:80);assert.equal(x.us.active.energy.Lightning,sel==='keep'?3:0);assert.equal(x.us.active.energy.Water,1);assert.equal(x.us.energyDiscard.Lightning||0,sel==='keep'?0:3);}});
 test(side+' Cross Attack shares four flips for damage and confusion',()=>{const seen=new Set();for(let seed=1;seed<=100&&seen.size<2;seed++){const x=scene(side,'neo3-4');x.s.rngState=seed*1234567;x.us.active.energy={Grass:3};x.them.active=slot('sv1-32','neutral');attack(x.s,side,1);const heads=x.s.log.find(l=>l.type==='coin'&&l.results?.length===4).heads;assert.equal(x.them.active.damage,heads*20);assert.equal(!!x.them.active.conditions.confusion,heads>=2);seen.add(heads>=2);}assert.equal(seen.size,2);});
 test(side+' Triggered Poison responds to normal Energy Zone attachment on next turn',()=>{const x=scene(side,'neo3-4');x.us.active.energy={Grass:1};attack(x.s,side,0);assert.ok(x.them.active.energyAttachStatusTrap);assert.equal(!!x.them.active.conditions.poison,false);x.them.energyType='Water';x.them.energyUsed=false;x.them.energyAvailable=true;act(x.s,foe,a=>a.type==='attach'&&a.target==='active');assert.ok(x.them.active.conditions.poison);});
 test(side+' Terrorize selects one attack of a Basic only',()=>{const x=scene(side,'neo3-38');x.us.active.energy={Water:1};x.them.active=slot('sv1-30','basic');attack(x.s,side,0);assert.equal(x.them.active.locks?.length,1);assert.equal(x.them.active.locks[0].attackName,data.cardById(x.them.active.cardId).attacks[0].name);const y=scene(side,'neo3-38');y.us.active.energy={Water:1};y.them.active=slot('neo3-21','evolved');attack(y.s,side,0);assert.equal(y.them.active.locks?.length||0,0);});
 test(side+' Overhead Toss only damages a selected own Bench on tails',()=>{const seen=new Set();for(let seed=1;seed<=60&&seen.size<2;seed++){const x=scene(side,'neo3-38');x.us.active.energy={Water:3};x.s.rngState=seed*1234567;attack(x.s,side,1,cs=>cs.find(a=>a.choiceBenchIndex===1));const h=x.s.log.find(l=>l.reason==='Overhead Toss').heads;assert.equal(x.us.bench[0].damage,0);assert.equal(x.us.bench[1].damage,h?0:10);seen.add(h);}assert.equal(seen.size,2);const x=scene(side,'neo3-38');x.us.active.energy={Water:3};x.us.bench=[];attack(x.s,side,1);assert.ok(!x.s.log.some(l=>l.reason==='Overhead Toss'));});
 test(side+' Negative Ion applies before Weakness to only the tagged attacker and Chinchou',()=>{const x=scene(side,'neo3-42');x.us.active.energy={Water:1};attack(x.s,side,1);const debuff=x.them.active.wpDamageDebuff;assert.equal(debuff.amount,10);assert.equal(debuff.before,true);const hit=()=>fx.attackDamageWithState(x.s,foe,x.them.active,side,x.us.active,30,data.cardById);const tagged=hit();delete x.them.active.wpDamageDebuff;const clean=hit();assert.equal(clean-tagged,20);x.them.active.wpDamageDebuff=debuff;x.s.turnNumber++;assert.equal(hit(),clean);});
}
function attackWith(x,side,index,selection){act(x.s,side,a=>a.type==='attack'&&a.attackIndex===index&&a.effectSelection===selection);finish(x.s);}
