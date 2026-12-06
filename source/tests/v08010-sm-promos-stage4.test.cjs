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
const reprints={"100": "sm6-122", "101": "sm5-63", "102": "sm5-90", "115": "sm6-11", "116": "sm6-39", "117": "sm6-51", "118": "sm6-76", "125": "sm6-56", "126": "sm6-95", "129": "sm7-46", "130": "sm7-52", "131": "sm7-100", "132": "sm7-121", "140": "sm7-106", "142": "sm75-47", "146": "sm5-13", "147": "sm5-39", "149": "sm8-59", "150": "sm8-79", "155": "sm75-18", "156": "sm75-37", "158": "sm9-14", "159": "sm9-40", "160": "sm9-56", "161": "sm9-99", "167": "sm9-1", "168": "sm9-33", "169": "sm9-120"};
test('stage 4 registers all 28 distinct reprints with original rules and separate collection IDs',()=>{
 assert.equal(Object.keys(reprints).length,28);assert.ok(data.coverage().smPromos.enabled>=105);
 const images=new Set();for(const [n,src] of Object.entries(reprints)){const c=data.cardById(id(n)),b=data.cardById(src);assert.ok(c?.battleEnabled&&c.deckEligible&&c.image&&b?.battleEnabled,id(n));assert.equal(c.reprintOf,src);assert.equal(c.rarity,'Promo');assert.notEqual(c.image,b.image);images.add(c.image);for(const k of ['attacks','abilities','hp','types','stage','evolvesFrom','retreat','weakness','resistance','deckMeta'])assert.deepEqual(c[k],b[k],c.id+' '+k);assert.equal(data.prizeValue(c),data.prizeValue(b));for(const a of [...c.attacks,...c.abilities||[]])assert.deepEqual(fx.validateEffect(a.effect),[],c.id);const own=data.projectOwnedCards([{id:c.id.toUpperCase(),quantity:2}]);assert.equal(own[0]?.gameplayId,c.id);assert.equal(own[0].quantity,2);}
 assert.equal(images.size,28);
});
for(const side of ['player','opponent']){
 test(side+' promo Manectric Electric Start only when going second during setup',()=>{const {s,us}=scene(side,'sm7-1');s.phase='setup';s.setupSide=side;s.openingToss={stage:'done'};us.hand=[ref(id(130),'manectric'),ref('sm7-1','basic')];us.active=null;us.bench=[];s.firstSide=side;assert.ok(!core.legalActions(s,side).some(a=>a.cardId===id(130)));s.firstSide=side==='player'?'opponent':'player';assert.ok(core.legalActions(s,side).some(a=>a.cardId===id(130)&&a.type==='setupActive'));act(s,side,a=>a.type==='setupActive'&&a.cardId==='sm7-1');act(s,side,a=>a.type==='setupBench'&&a.cardId===id(130));assert.ok(us.bench.some(p=>p.uid==='manectric'));s.phase='battle';s.activeSide=side;us.hand=[ref(id(130),'later')];assert.ok(!core.legalActions(s,side).some(a=>a.type==='bench'&&a.cardId===id(130)));});
 test(side+' promo Celesteela Moon Raker costs one Metal only at six combined prizes',()=>{const {s,us,them}=scene(side,id(131));const a=data.cardById(id(131)).attacks[0];us.prizes.length=3;them.prizes.length=3;assert.equal(fx.attackCostOverride(s,side,us.active,a,data.cardById),'M');them.prizes.length=2;assert.notEqual(fx.attackCostOverride(s,side,us.active,a,data.cardById),'M');});
 test(side+' Tag Team promo grants three prizes and keeps its GX restriction',()=>{for(const n of [167,168,169]){const c=data.cardById(id(n));assert.equal(data.prizeValue(c),3);const {s,us}=scene(side,id(n));us.active.energy={Grass:8,Lightning:8,Colorless:8};const gx=c.attacks.findIndex(a=>a.name.endsWith('-GX'));assert.ok(gx>=0);us.gxAttackUsed=true;assert.ok(!core.legalActions(s,side).some(a=>a.type==='attack'&&a.attackIndex===gx));}});
}
for(const side of ['player','opponent']){
 test(side+' Eclipse GX promos only legal when behind on prizes',()=>{for(const n of [101,102]){const {s,us,them}=scene(side,id(n));us.active.energy={Psychic:5,Metal:5};const gx=data.cardById(id(n)).attacks.findIndex(a=>a.name.endsWith('-GX'));const available=()=>core.legalActions(s,side).some(a=>a.type==='attack'&&a.attackIndex===gx);us.prizes.length=them.prizes.length=4;assert.equal(available(),false);them.prizes.length=3;assert.equal(available(),true);attack(s,side,gx);assert.equal(us.gxAttackUsed,true);}});
 test(side+' Ultra Necrozma promo GX only legal with six or fewer combined prizes',()=>{const {s,us,them}=scene(side,id(126));us.active.energy={Psychic:5,Metal:5};const gx=1,available=()=>core.legalActions(s,side).some(a=>a.type==='attack'&&a.attackIndex===gx);us.prizes.length=them.prizes.length=4;assert.equal(available(),false);us.prizes.length=them.prizes.length=3;assert.equal(available(),true);attack(s,side,gx);assert.equal(them.active.damage,60);assert.equal(them.bench[0].damage,60);});
}
