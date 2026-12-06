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
const prints=[34,56,67,68,138,172];
test('Stage 12 GX prints retain separate ownership and rules',()=>{
 assert.ok(data.coverage().smPromos.enabled>=217);const images=new Set();
 for(const n of prints){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible&&c.image,id(n));images.add(c.image);assert.equal(c.rarity,'Promo');assert.equal(c.prizeCards,2);assert.equal(c.pokemonGX,true);assert.equal(c.attacks.filter(a=>a.gxAttack).length,1);for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[],c.id);assert.equal(data.projectOwnedCards([{id:c.id.toUpperCase(),quantity:2}])[0]?.gameplayId,c.id);}
 assert.equal(images.size,prints.length);for(const [n,base] of [[67,'sm5-144'],[68,'sm5-142']])assert.deepEqual(data.cardById(id(n)).attacks,data.cardById(base).attacks);
 assert.equal(data.cardById(id(56)).stage,'Stage 2');
});
for(const side of ['player','opponent']){
 test(side+' Bewear Big Throw discards without taking prizes',()=>{const {s,us,them}=scene(side,id(34));us.active.energy={Water:4};them.active.energy={Fire:2};const prizes=us.prizes.length;const old=them.active.cardId;attack(s,side,2);assert.equal(us.prizes.length,prizes);assert.ok(them.discard.some(c=>c.cardId===old));assert.equal(them.energyDiscard.Fire,2);});
 test(side+' Tsareena Side Eye confuses only a successfully switched target',()=>{for(const withBench of [true,false]){const {s,us,them}=scene(side,id(56));us.active.energy={Grass:1};const old=them.active.uid;if(!withBench)them.bench=[];attack(s,side,0);assert.equal(them.active.uid!==old,withBench);assert.equal(!!them.active.conditions?.confusion,withBench);}});
 test(side+' Tsareena GX discards four opposing hand cards',()=>{const {s,us,them}=scene(side,id(56));us.active.energy={Grass:2,Water:1};them.hand=Array.from({length:6},(_,i)=>ref('sv1-30','h'+i));attack(s,side,2);assert.equal(them.hand.filter(x=>/^h[0-5]$/.test(x.uid)).length,2);assert.equal(them.discard.filter(x=>/^h[0-5]$/.test(x.uid)).length,4);});
 test(side+' Celesteela reveals own prizes',()=>{const {s,us,them}=scene(side,id(67));us.active.energy={Metal:1,Water:3};attack(s,side,2);assert.ok(us.prizes.every(p=>p.faceUp));assert.ok(them.prizes.every(p=>!p.faceUp));});
 test(side+' Xurkitree adds selected hand card to opposing prizes',()=>{const {s,us,them}=scene(side,id(68));us.active.energy={Lightning:1};them.hand=[ref('sv1-30','unique')];const p=them.prizes.length;attack(s,side,1);assert.ok(!them.hand.some(x=>x.uid==='unique'));assert.equal(them.prizes.length,p+1);assert.ok(them.prizes.some(x=>x.uid==='unique'&&!x.faceUp));});
 test(side+' Zekrom Uppercut distinguishes old EX/GX from modern ex',()=>{for(const [target,damage] of [['sm1-89',70],['bw4-54',70],['sv10-104',10],['smp-SM02',10]]){const {s,us,them}=scene(side,id(138));them.active=slot(target,'target');us.active.energy={Water:1};attack(s,side,0);assert.equal(them.active.damage,damage,target);}});
 test(side+' Vaporeon Hydro Pump counts only Water',()=>{const {s,us,them}=scene(side,id(172));us.active.energy={Water:2,Fire:1};attack(s,side,0);assert.equal(them.active.damage,100);});
 test(side+' Vaporeon Hydrating Drops heals only the Active Water Pokemon',()=>{const {s,us}=scene(side,id(172));us.active.damage=60;us.bench[0]=slot('smp-SM03','water',0);us.bench[0].damage=40;const actions=core.legalActions(s,side);const ability=actions.find(a=>a.type==='ability');assert.ok(ability,JSON.stringify(actions));core.applyAction(s,side,ability);finish(s);assert.equal(us.active.damage,30);assert.equal(us.bench[0].damage,40);assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));});
 test(side+' Vaporeon Cure Shower heals Water allies only',()=>{const {s,us}=scene(side,id(172));us.active.energy={Water:1};us.active.damage=100;us.bench=[slot('smp-SM03','water',0),slot('smp-SM02','fire',1)];us.bench.forEach(p=>p.damage=30);attack(s,side,1);assert.equal(us.active.damage,0);assert.equal(us.bench[0].damage,0);assert.equal(us.bench[1].damage,30);});
}
