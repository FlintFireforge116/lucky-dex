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


const id=n=>'smp-SM'+String(n).padStart(2,'0');
const reprints={"179": "sm10-25", "180": "sm10-106", "181": "sm10-129", "182": "sm10-148", "189": "sm10-35", "191": "sm11-71", "192": "sm10-120", "193": "sm11-146", "201": "sm10-20", "202": "sm11-14", "203": "sm11-53", "204": "sm11-101", "205": "sm11-122", "210": "sm115-44", "218": "sm12-21", "219": "sm12-28", "220": "sm12-57", "221": "sm12-104", "229": "sm12-1", "230": "sm12-22", "240": "sm11-72", "241": "sm11-125", "247": "sm10-20", "248": "sm9-33"};
test('stage 5 registers all 24 distinct reprints with original rules and separate collection IDs',()=>{
 assert.equal(Object.keys(reprints).length,24);assert.ok(data.coverage().smPromos.enabled>=129);
 const images=new Set();for(const [n,src] of Object.entries(reprints)){const c=data.cardById(id(n)),b=data.cardById(src);assert.ok(c?.battleEnabled&&c.deckEligible&&c.image&&b?.battleEnabled,id(n));assert.equal(c.reprintOf,src);assert.equal(c.rarity,'Promo');assert.notEqual(c.image,b.image);images.add(c.image);for(const k of ['attacks','abilities','hp','types','stage','evolvesFrom','retreat','weakness','resistance','deckMeta'])assert.deepEqual(c[k],b[k],c.id+' '+k);assert.equal(data.prizeValue(c),data.prizeValue(b));for(const a of [...c.attacks,...c.abilities||[]])assert.deepEqual(fx.validateEffect(a.effect),[],c.id);const own=data.projectOwnedCards([{id:c.id.toUpperCase(),quantity:2}]);assert.equal(own[0]?.gameplayId,c.id);assert.equal(own[0].quantity,2);}
 assert.equal(images.size,24);
});
const synergy=require('../app/src/main/assets/tcg-deck-synergy');
test('promo Perfection retains deck builder donor route',()=>assert.deepEqual(synergy.copyRoutes(data.cardById(id(191))),synergy.copyRoutes(data.cardById('sm11-71'))));
for(const side of ['player','opponent']){
 test(side+' promo Perfection borrows only own bench and discard GX at printed cost',()=>{const {s,us,them}=scene(side,id(191));us.bench[0].cardId='sm11-54';us.discard=[ref('sm11-47','discard-gx'),ref('sm11-67','discard-basic')];us.hand=[ref('sm11-78','hand-gx')];them.discard=[ref('sm11-126','enemy-gx')];us.active.energy={Lightning:3};const choices=core.attackOptions(s,side);assert.ok(choices.some(x=>x.cardId==='sm11-54'&&x.attack.name==='Tandem Shock'));assert.ok(choices.some(x=>x.cardId==='sm11-47'));assert.ok(!choices.some(x=>['sm11-67','sm11-78','sm11-126'].includes(x.cardId)));act(s,side,a=>a.type==='attack'&&a.attackCardId==='sm11-54'&&a.attackIndex===0);finish(s);assert.ok(them.active.damage>0);});
 test(side+' promo Gathering of Cats removes Caturday cost until suppressed',()=>{const {s,us}=scene(side,'sm10-79');us.active.energy={};us.bench[0].cardId=id(182);assert.ok(core.legalActions(s,side).some(a=>a.type==='attack'&&a.attackIndex===1));us.bench[0].sm10AbilityLockUntil=s.turnNumber;assert.ok(!core.legalActions(s,side).some(a=>a.type==='attack'));});
 test(side+' promo Bursting Spores reacts to Spore played from hand',()=>{const {s,us,them}=scene(side,'sm11-54');us.bench=[slot(id(202),'amoonguss',0)];us.hand=[ref('sm11-13','foongus')];act(s,side,a=>a.type==='bench'&&a.handIndex===0);finish(s);assert.ok(them.active.conditions.sleep);assert.ok(them.active.conditions.poison);});
}
