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
const prints=[86,89,103,'103a',105,119,120,127,128,143,144,145,153,154,162,166,183,198,199,200,206];
test('stage 6 registers 21 separate prints with valid effects and ownership',()=>{
 assert.ok(data.coverage().smPromos.enabled>=150);const images=new Set();
 for(const n of prints){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible&&c.image,id(n));images.add(c.image);assert.equal(c.rarity,'Promo');for(const a of c.attacks)assert.deepEqual(fx.validateEffect(a.effect),[],c.id);const own=data.projectOwnedCards([{id:c.id.toUpperCase(),quantity:2}]);assert.equal(own[0]?.gameplayId,c.id);assert.equal(own[0].quantity,2);}
 assert.equal(images.size,prints.length);
 const l=data.cardById(id(103)),v=data.cardById(id('103a'));assert.deepEqual(l.attacks,v.attacks);assert.equal(l.hp,230);assert.equal(l.stage,'Stage 2');assert.equal(l.evolvesFrom,'Cosmoem');assert.equal(l.abilities.length,0);assert.equal(data.prizeValue(l),2);assert.equal(data.prizeValue(data.cardById(id(166))),3);assert.deepEqual(data.cardById(id(166)).attacks,data.cardById('sm9-160').attacks);
 for(const [n,parent] of [[89,'Zorua'],[105,'Rockruff'],[127,'Alolan Sandshrew'],[128,'Alolan Vulpix']]){const c=data.cardById(id(n));assert.equal(c.stage,'Stage 1');assert.equal(c.evolvesFrom,parent);assert.ok(c.deckMeta.preferredPartners.includes(parent));}
});
for(const side of ['player','opponent']){
 test(side+' promo Spark targets a single opposing Benched Pokémon',()=>{const {s,us,them}=scene(side,id(86));us.active.energy={Lightning:2};attack(s,side,1);assert.equal(them.active.damage,20);assert.deepEqual(them.bench.map(p=>p.damage).sort((a,b)=>a-b),[0,10]);});
 test(side+' promo Spiral Drain heals self',()=>{const {s,us,them}=scene(side,id(128));us.active.energy={Fairy:3};us.active.damage=40;attack(s,side,1);assert.equal(us.active.damage,10);assert.equal(them.active.damage,80);});
 test(side+' promo Thunder Jolt applies recoil',()=>{const {s,us,them}=scene(side,id(183));us.active.energy={Lightning:2};attack(s,side,0);assert.equal(us.active.damage,20);assert.equal(them.active.damage,40);});
 test(side+' promo Lunar Javelin discards two Psychic Energy, not other types',()=>{const {s,us,them}=scene(side,id(103));us.active.energy={Psychic:2,Water:2};attack(s,side,1);assert.equal(us.active.energy.Psychic||0,0);assert.equal(us.active.energy.Water,2);assert.equal(them.active.damage,200);});
 test(side+' promo Requiem uses GX allowance',()=>{const {s,us,them}=scene(side,id('103a'));us.active.energy={Psychic:4};attack(s,side,2);assert.equal(them.active.damage,250);assert.equal(us.gxAttackUsed,true);s.phase='battle';s.activeSide=side;assert.ok(!core.legalActions(s,side).some(x=>x.type==='attack'&&x.attackIndex===2));});
}

for(const side of ['player','opponent']){
 test(side+' promo Sky Attack and Stone Edge respect coin outcomes',()=>{for(const heads of [true,false]){let {s,us,them}=scene(side,id(143));us.active.energy={Fire:4};flip(s,us,heads);attack(s,side,1);assert.equal(them.active.damage,heads?150:0);({s,us,them}=scene(side,id(105)));us.active.energy={Fighting:3};flip(s,us,heads);attack(s,side,1);assert.equal(them.active.damage,heads?120:90);}});
 test(side+' promo Sheer Cold locks the defending Active only on heads',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,id(144)),foe=side==='player'?'opponent':'player';us.active.energy={Water:3};them.active.energy={Fighting:8,Colorless:8};flip(s,us,heads);attack(s,side,1);assert.equal(them.active.damage,100);s.phase='battle';s.activeSide=foe;assert.equal(core.legalActions(s,foe).some(x=>x.type==='attack'),!heads);}});
 test(side+' promo Towering Splash GX respects eight total Water Energy threshold',()=>{for(const n of [7,8]){const {s,us,them}=scene(side,id(166));us.active.energy={Water:n};attack(s,side,1);assert.equal(us.gxAttackUsed,true);assert.deepEqual(them.bench.map(p=>p.damage),[n===8?100:0,n===8?100:0]);}});
}
