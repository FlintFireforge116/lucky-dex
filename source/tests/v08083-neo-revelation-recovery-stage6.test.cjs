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


const ids=[17,22,27];
test('three beasts restored, 96 remaining',()=>{for(const n of ids){const c=data.cardById('neo3-'+n);assert.ok(data.isBattleEnabled(c));for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[]);}assert.equal(data.CARDS.filter(c=>c.setId==='neo3'&&c.support?.status==='PARTIAL').length,8);assert.equal(data.CARDS.filter(c=>c.support?.status==='PARTIAL').length,96);});
for(const side of ['player','opponent']){
 test(side+' Mega Flame discards one chosen Energy per tails, including non-Fire',()=>{const seen=new Set();for(let seed=1;seed<=100&&seen.size<3;seed++){const x=scene(side,'neo3-17');x.s.rngState=seed*1234567;x.us.active.energy={Fire:3,Water:1};x.us.active.specialEnergy=[ref('base1-96','dce')];attack(x.s,side,0,cs=>cs.find(a=>a.choiceOption===cs.length-1));const roll=x.s.log.find(l=>l.reason==='Mega Flame');assert.ok(roll);const tails=2-roll.heads;assert.equal(x.them.active.damage,50);assert.equal(Object.values(x.us.active.energy).reduce((a,b)=>a+b,0)+x.us.active.specialEnergy.length,5-tails);assert.equal(x.us.active.specialEnergy.length,tails?0:1);if(tails===2)assert.equal(x.us.active.energy.Water,0);seen.add(tails);}assert.equal(seen.size,3);});
 test(side+' Lightning Spark chooses a bench target only on heads',()=>{const seen=new Set();for(let seed=1;seed<=100&&seen.size<2;seed++){const x=scene(side,'neo3-22');x.s.rngState=seed*1234567;x.us.active.energy={Lightning:3};attack(x.s,side,0,cs=>cs.find(a=>a.choiceBenchIndex===1));const h=x.s.log.find(l=>l.reason==='Lightning Spark')?.heads;assert.equal(typeof h,'boolean');assert.equal(x.them.active.damage,30);assert.equal(x.them.bench[0].damage,0);assert.equal(x.them.bench[1].damage,h?20:0);seen.add(h);}assert.equal(seen.size,2);});
 test(side+' Lightning Spark no bench means no flip',()=>{const x=scene(side,'neo3-22');x.us.active.energy={Lightning:3};x.them.bench=[];attack(x.s,side,0);assert.equal(x.them.active.damage,30);assert.ok(!x.s.log.some(l=>l.reason==='Lightning Spark'));});
 test(side+' Crystal Wave damages before opponent chooses switch on tails',()=>{const seen=new Set();for(let seed=1;seed<=100&&seen.size<2;seed++){const x=scene(side,'neo3-27');x.s.rngState=seed*1234567;x.us.active.energy={Water:3};const old=x.them.active;act(x.s,side,a=>a.type==='attack');const h=x.s.log.find(l=>l.reason==='Crystal Wave')?.heads;assert.equal(typeof h,'boolean');assert.equal(old.damage,h?40:30);if(!h){assert.equal(x.s.choiceSide,side==='player'?'opponent':'player');finish(x.s,cs=>cs.find(a=>a.choiceBenchIndex===1));assert.equal(x.them.active.uid,(side==='player'?'opponent':'player')+'c');}else assert.equal(x.them.active,old);seen.add(h);}assert.equal(seen.size,2);});
 for(const n of ids)test(side+' Legendary Body '+n+' both Trainer sides, Stadium/attack exempt, status and tools',()=>{const x=scene(side,'neo3-'+n),p=x.us.active,foe=side==='player'?'opponent':'player';p.energy={Fire:1};p.specialEnergy=[ref('base1-96','sp')];p.damage=20;p.conditions={sleep:true};p.tool={...ref('neo3-60','tool'),ownerSide:side};p.temporaryTrainers=[{...ref('neo3-60','temporary'),ownerSide:foe}];fx.applyContinuousRules(x.s,data.cardById);assert.equal(p.tool,null);assert.equal(p.temporaryTrainers.length,0);assert.ok(x.us.discard.some(r=>r.uid==='tool'));assert.ok(x.them.discard.some(r=>r.uid==='temporary'));
 const ctx=(actor,flags={})=>({state:x.s,side:actor,foeSide:actor===side?foe:side,attacker:x.s.sides[actor].active,defender:x.s.sides[actor===side?foe:side].active,cardById:data.cardById,action:{},...flags});
 fx.applyEffect({type:'heal',target:'selfActive',amount:20},ctx(side,{trainerRef:ref('base1-94','potion')}));assert.equal(p.damage,20);
 fx.applyEffect({type:'discardEnergyCard',target:'opponentActive',amount:1},ctx(foe,{trainerRef:ref('base1-92','er'),action:{effectSpecialEnergyUid:'sp'}}));assert.equal(p.specialEnergy.length,1);assert.equal(p.energy.Fire,1);
 fx.applyEffect({type:'heal',target:'selfActive',amount:10},ctx(side,{isStadium:true,trainerRef:ref('neo3-61','stadium')}));assert.equal(p.damage,10);
 fx.applyEffect({type:'discardEnergyCard',target:'opponentActive',amount:1},ctx(foe,{isAttack:true,action:{effectSpecialEnergyUid:'sp'}}));assert.equal(p.specialEnergy.length,0);
 p.conditions={};const bench=x.us.bench[0];x.us.active=bench;x.us.bench[0]=p;p.benchSlot=0;bench.benchSlot=null;
 fx.applyEffect({type:'heal',target:'selfPokemon',amount:10},ctx(side,{trainerRef:ref('base1-94','potion'),action:{target:'bench',benchIndex:0}}));assert.equal(p.damage,0);
 });
}
