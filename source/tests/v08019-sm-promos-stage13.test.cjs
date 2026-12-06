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
const prints=[121,171,178,185];
test('Stage 13 prints own identity and legal mechanics',()=>{assert.ok(data.coverage().smPromos.enabled>=221);for(const n of prints){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible&&c.image);assert.equal(data.projectOwnedCards([{id:c.id.toUpperCase(),quantity:2}])[0]?.gameplayId,c.id);for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[],c.id);}assert.equal(data.cardById(id(185)).stage,'Stage 2');});
for(const side of ['player','opponent']){
 test(side+' Raikou Thunderous Rain damages only energized foes',()=>{const {s,us,them}=scene(side,id(121));us.active.energy={Lightning:4};them.active.energy={Fire:1};them.bench[0].energy={Water:1};them.bench[1].energy={};attack(s,side,2);assert.equal(them.active.damage,100);assert.equal(them.bench[0].damage,100);assert.equal(them.bench[1].damage,0);});
 test(side+' Flareon Power Burner counts Fire only',()=>{const {s,us,them}=scene(side,id(171));us.active.energy={Fire:1};us.energyDiscard={Fire:3,Water:5};attack(s,side,2);assert.equal(them.active.damage,60);});
 test(side+' Flareon Heat Stage attaches no more than three from hand',()=>{const {s,us}=scene(side,id(171));us.active.energy={Fire:1};const fire=data.CARDS.find(c=>c.basicEnergy&&c.subtype==='Fire').id;const water=data.CARDS.find(c=>c.basicEnergy&&c.subtype==='Water').id;us.hand=[...Array.from({length:4},(_,i)=>ref(fire,'f'+i)),ref(water,'w')];attack(s,side,0);assert.equal([us.active,...us.bench].reduce((n,p)=>n+(p.energy.Fire||0),0),4);assert.equal(us.hand.filter(x=>x.cardId===fire).length,1);assert.ok(us.hand.some(x=>x.uid==='w'));});
 test(side+' Melmetal Metal Blast counts Metal only',()=>{const {s,us,them}=scene(side,id(178));us.active.energy={Metal:2,Fire:2};attack(s,side,0);assert.equal(them.active.damage,150);});
 test(side+' Melmetal Iron Force retrieves only Metal',()=>{const {s,us}=scene(side,id(178));us.active.energy={Metal:1};us.energyDiscard={Metal:3,Fire:2};attack(s,side,1);assert.equal(us.active.energy.Metal,4);assert.equal(us.energyDiscard.Metal,0);assert.equal(us.energyDiscard.Fire,2);});
 test(side+' Typhlosion Exploder selects up to three Fire Energy from Zone',()=>{const {s,us}=scene(side,id(185));us.active.energy={Fire:1};us.energySupply=['Fire','Water','Fire','Fire','Fire'];attack(s,side,0);const flips=s.log.filter(x=>x.type==='coin'&&x.reason==='Hybrid Basic Energy deck search');assert.equal(flips.length,3);assert.equal([us.active,...us.bench].reduce((n,p)=>n+(p.energy.Fire||0),0),1+flips.filter(x=>x.heads).length);assert.equal([us.active,...us.bench].reduce((n,p)=>n+(p.energy.Water||0),0),0);});
 test(side+' Typhlosion Bursting Inferno burns target',()=>{const {s,us,them}=scene(side,id(185));us.active.energy={Fire:2,Water:1};attack(s,side,1);assert.ok(s.log.some(x=>x.type==='status'&&x.status==='burn'&&x.affectedCount===1));assert.equal(them.active.damage,120);});
}
