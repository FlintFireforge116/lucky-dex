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

const prints=['104','104a','122'];const id=n=>'smp-SM'+n;
test('Stage 15 print identity and validation',()=>{assert.ok(data.coverage().smPromos.enabled>=227);for(const n of prints){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible&&c.image);assert.equal(data.projectOwnedCards([{id:c.id.toUpperCase(),quantity:2}])[0]?.gameplayId,c.id);for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[],c.id);}});
for(const side of ['player','opponent']){
 for(const n of ['104','104a']){
 test(side+' '+n+' Turbo Strike recovers two Energy onto one Bench',()=>{const {s,us,them}=scene(side,id(n));us.active.energy={Metal:2};us.energyDiscard={Fire:1,Water:1};attack(s,side,0);assert.equal(them.active.damage,120);assert.equal(us.bench.filter(p=>Object.values(p.energy).reduce((a,b)=>a+b,0)===2).length,1);assert.equal(us.energyDiscard.Fire||0,0);assert.equal(us.energyDiscard.Water||0,0);});
 test(side+' '+n+' Prominence heals all friendly Pokemon',()=>{const {s,us,them}=scene(side,id(n));us.active.energy={Metal:2};us.active.damage=60;us.bench[0].damage=90;us.bench[1].damage=30;them.active.damage=20;attack(s,side,1);assert.equal(us.active.damage,0);assert.ok(us.bench.every(p=>p.damage===0));assert.equal(them.active.damage,20);});
 test(side+' '+n+' Shining Mane prevents weakness for allies from the Bench',()=>{const {s,us,them}=scene(side,'smp-SM23');us.active.energy={Fire:1};them.active=slot('smp-SM01','weak');them.bench[0]=slot(id(n),'guard',0);attack(s,side,0);assert.equal(them.active.damage,10);});
 }
 test(side+' no Shining Mane means weakness applies',()=>{const {s,us,them}=scene(side,'smp-SM23');us.active.energy={Fire:1};them.active=slot('smp-SM01','weak');attack(s,side,0);assert.equal(them.active.damage,20);});
 test(side+' Zygarde Cell Storm heals 30',()=>{const {s,us,them}=scene(side,id('122'));us.active.energy={Fighting:3};us.active.damage=50;attack(s,side,1);assert.equal(us.active.damage,20);assert.equal(them.active.damage,80);});
 test(side+' Zygarde Liberation counts Energy cards, not Trainers or Pokemon',()=>{const {s,us,them}=scene(side,id('122'));us.active.energy={Fighting:4};const e=data.CARDS.find(c=>c.basicEnergy&&c.subtype==='Fire').id;them.hand=[ref(e,'e1'),ref(e,'e2'),ref('sv1-30','p'),ref('sv1-188','t')];attack(s,side,2);assert.equal(them.active.damage,240);});
}
