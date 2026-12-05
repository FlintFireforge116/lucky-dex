'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N',Fairy:'Y'};
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless','Fairy'].includes(t));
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


const id=n=>'xyp-XY'+String(n).padStart(2,'0');
const reprints=[1,2,3,5,6,7,28,30,121,122,123,126,149,151,152,161,173,175];
test('all new prints preserve identity, valid effects and source metadata',()=>{
 assert.ok(data.coverage().xyPromos.enabled>=34);assert.equal(data.SETS.find(s=>s.id==='xyp').mixedOnly,true);
 for(const n of reprints){const c=data.cardById(id(n)),o=data.cardById(c.reprintOf);assert.ok(c.battleEnabled&&c.deckEligible&&o.battleEnabled);assert.notEqual(c.image,o.image);for(const k of ['attacks','abilities','hp','prizeCards','stage','types','deckMeta'])assert.deepEqual(c[k],o[k],c.id+' '+k);for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[],c.id);}
 for(let n=203;n<=210;n++){const c=data.cardById(id(n));assert.equal(c.name,'Gym Badge');assert.equal(c.trainerType,'Item');assert.deepEqual(fx.validateEffect(c.effect),[]);assert.ok(c.image.includes(c.number));}
});
for(const side of ['player','opponent']){
 test(side+' Gym Badge draws exactly one card per consecutive heads, then stops',()=>{for(let n=203;n<=210;n++){for(const seed of [1,0x80000000]){const {s,us}=scene(side,id(1));s.rngState=seed;us.hand=[ref(id(n),'badge')];act(s,side,a=>a.type==='trainer'&&a.cardId===id(n));finish(s);const log=s.log.filter(x=>x.type==='coin'&&x.coins==='untilTails').at(-1);assert.ok(log,JSON.stringify(s.log));assert.equal(log.results.at(-1),false);assert.ok(log.results.slice(0,-1).every(Boolean));assert.equal(us.hand.length,log.results.length-1);assert.equal(us.discard.at(-1).cardId,id(n));}}});
 test(side+' Versatile Mew borrows friendly and opposing attacks, not discarded ones',()=>{const {s,us,them}=scene(side,id(126));us.bench[0].cardId=id(1);them.active.cardId=id(2);us.discard=[ref(id(3),'d')];const a=core.attackOptions(s,side);assert.ok(a.some(x=>x.cardId===id(1)&&x.attack.name==='Vine Whip'));assert.ok(a.some(x=>x.cardId===id(2)&&x.attack.name==='Scratch'));assert.ok(!a.some(x=>x.cardId===id(3)));});
 test(side+' Mystic Heart prevents Poison only with Metal Energy, without blocking attack damage',()=>{for(const protect of [false,true]){const {s,us,them}=scene(side,id(28));us.active.energy={Grass:1,Fire:2};them.bench[0].cardId=id(175);them.active.energy=protect?{Metal:1}:{};them.active.weaknessOverride='None';them.active.resistanceOverride='None';const target=them.active;attack(s,side,0);assert.equal(target.damage,protect?60:70);assert.equal(Boolean(target.conditions.poison),!protect);}});
 test(side+' Zygarde EX gains the attack from Power Memory',()=>{const {s,us}=scene(side,id(151));us.active.tool=ref('xy10-108','memory');assert.ok(core.attackOptions(s,side).some(x=>x.attack.name==='All Cells Burn'));});
 test(side+' Steam Up promo supplies a 30 damage bonus to a Basic Fire attacker',()=>{const {s,us}=scene(side,id(121));us.bench[0].cardId=id(173);us.hand=[ref('xy12-92','fire')];if(data.cardById('xy12-92')?.energyType!=='Fire'){const fire=data.CARDS.find(c=>c.basicEnergy&&c.energyType==='Fire');us.hand=[ref(fire.id,'fire')];}act(s,side,a=>a.type==='ability'&&a.cardId===id(173));finish(s);assert.equal(fx.modifierAmount(s,side,us.active,'attackDamage',data.cardById),30);});
}
