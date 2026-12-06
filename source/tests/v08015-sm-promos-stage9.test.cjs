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
const prints=[77,82,135,136,157,165,186,207,243];
test('stage 9 retains print identity and ownership',()=>{
 assert.ok(data.coverage().smPromos.enabled>=193);const images=new Set();
 for(const n of prints){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible&&c.image,id(n));images.add(c.image);assert.equal(c.rarity,'Promo');for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[],c.id);assert.equal(data.projectOwnedCards([{id:c.id.toUpperCase(),quantity:2}])[0]?.gameplayId,c.id);}
 assert.equal(images.size,prints.length);
});
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' Mewtwo Pressure reduces opposing attack damage',()=>{const {s,us,them}=scene(side,id(77));us.active=slot('sv10-104','attacker');them.active=slot(id(77),'mewtwo');us.active.energy={Fighting:1};attack(s,side,0);assert.equal(them.active.damage,80);});
 test(side+' Pikachu Pika Shield blocks paralysis but not sleep',()=>{const {s,us}=scene(side,id(157));assert.equal(fx.statusIsPrevented(s,us.active,data.cardById,'paralysis'),true);assert.equal(fx.statusIsPrevented(s,us.active,data.cardById,'sleep'),false);});
 test(side+' Shining Lugia receives Argent Wing bonus only against ability',()=>{for(const ability of [true,false]){const {s,us,them}=scene(side,id(82));them.active=slot(ability?'smp-SM215':'sv10-104','neutral');us.active.energy={Fire:3};attack(s,side,0);if(!ability)assert.equal(them.active.damage,60);else assert.ok(them.discard.some(x=>x.cardId==='smp-SM215'));}});
 test(side+' Sudowoodo requires own Stadium',()=>{for(const owner of [side,foe,null]){const {s,us,them}=scene(side,id(207));us.active.energy={Fighting:2};if(owner)s.stadium={cardId:'sm10-178',uid:'stadium',ownerSide:owner};attack(s,side,1);assert.equal(them.active.damage,owner===side?80:0);}});
 test(side+' Flareon discards Fire only',()=>{const {s,us,them}=scene(side,id(186));us.active.energy={Fire:2,Water:1};attack(s,side,1);assert.equal(us.active.energy.Fire||0,0);assert.equal(us.active.energy.Water,1);});
 test(side+' Regigigas mills one opposing card',()=>{const {s,us,them}=scene(side,id(243));us.active.energy={Water:1,Fighting:1,Metal:1,Fire:2};let before=them.deck.length;attack(s,side,1);assert.equal(them.deck.length,before-2);assert.equal(them.discard.length,1);});
 test(side+' Latios attaches a basic Energy from the zone',()=>{const {s,us}=scene(side,id(136));us.active.energy={Water:1};us.energySupply=['Psychic'];attack(s,side,0);assert.equal(us.active.energy.Psychic,1);});
 test(side+' Latias Mist Ball discards two typed Energy on tails',()=>{const {s,us}=scene(side,id(135));us.active.energy={Fire:1,Psychic:1,Water:1};flip(s,us,false);attack(s,side,1);assert.equal(us.active.energy.Fire||0,0);assert.equal(us.active.energy.Psychic||0,0);assert.equal(us.active.energy.Water,1);});
 test(side+' Ultra Necrozma discards Energy only at combined prize threshold',()=>{for(const n of [3,4]){const {s,us,them}=scene(side,id(165));us.prizes=Array.from({length:n},(_,i)=>ref('sv1-30','p'+i));them.prizes=Array.from({length:n},(_,i)=>ref('sv1-30','q'+i));us.active.energy={Psychic:2,Metal:2};attack(s,side,0);assert.equal(Object.values(us.active.energy).reduce((a,b)=>a+b,0),n===3?0:4);if(n===4)assert.equal(them.active.damage,100);}});
}
