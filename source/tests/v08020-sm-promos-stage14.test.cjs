'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const builder=require('../app/src/main/assets/tcg-classic-deck-builder');
const picker=require('../app/src/main/assets/tcg-classic-set-picker');
const opponent=require('../app/src/main/assets/tcg-classic-opponents');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N',Fairy:'Y'};
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless','Psychic'].includes(t));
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
function flip(s,us,result){us.sm12WillTurn=s.turnNumber;us.sm12WillResult=result;}

const id=n=>'smp-SM'+n;
const prints=[93,224,236];
const pid=n=>'smp-SM'+String(n).padStart(2,'0');
test('Stage 14 print identity and effect validation',()=>{assert.ok(data.coverage().smPromos.enabled>=224);for(const n of prints){const c=data.cardById(pid(n));assert.ok(c?.battleEnabled&&c.deckEligible&&c.image);assert.equal(data.projectOwnedCards([{id:c.id.toUpperCase(),quantity:2}])[0]?.gameplayId,c.id);for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[],c.id);}});
for(const side of ['player','opponent']){
 test(side+' Marshadow revives one Basic on each side',()=>{const {s,us,them}=scene(side,pid(93));us.active.energy={Psychic:1};us.discard=[ref('sv1-30','u'),ref('sv1-33','e')];them.discard=[ref('sv1-30','t')];attack(s,side,0);assert.equal(us.bench.length,3);assert.equal(them.bench.length,3);assert.equal(us.discard.length,1);assert.equal(them.discard.length,0);});
 test(side+' Celebi searches distinct GX names only',()=>{const {s,us}=scene(side,pid(224));us.active.energy={Water:1};us.deck=['smp-SM35','smp-SM35','smp-SM36','sv1-30','smp-SM37','smp-SM38','sv1-30'].map((c,i)=>ref(c,'gx'+i));attack(s,side,0);assert.equal(us.hand.length,3);assert.equal(new Set(us.hand.map(r=>data.cardById(r.cardId).name)).size,3);assert.ok(us.hand.every(r=>data.cardById(r.cardId).pokemonGX));});
 test(side+' Sandslash spread hits damaged opponents only',()=>{const {s,us,them}=scene(side,pid(236));us.active.energy={Water:3};them.active.damage=10;them.bench[0].damage=20;attack(s,side,1);assert.equal(them.active.damage,110);assert.equal(them.bench[0].damage,120);assert.equal(them.bench[1].damage,0);});
 test(side+' Sandslash retaliates when damaged as Active',()=>{const {s,us,them}=scene(side,pid(236));us.active=slot(pid(236),'attack');us.active.energy={Water:3};them.active=slot(pid(236),'defend');attack(s,side,0);assert.equal(us.active.damage,30);assert.equal(them.active.damage,120);});
 test(side+' Sandslash retaliates even on knockout',()=>{const {s,us,them}=scene(side,pid(236));us.active.energy={Water:3};them.active=slot(pid(236),'defend');them.active.damage=100;attack(s,side,0);assert.equal(us.active.damage,30);assert.ok(s.log.some(x=>x.type==='spikyShield'));});
}
