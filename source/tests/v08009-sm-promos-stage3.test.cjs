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
const reprints={"57": "sm3-21", "58": "sm3-63", "59": "sm3-80", "60": "sm3-20", "62": "sm3-17", "63": "sm3-25", "69": "sm4-57", "71": "sm2-100", "72": "sm4-31", "73": "sm4-47", "74": "sm4-53", "75": "sm4-68", "80": "sm3-21", "83": "sm35-52", "84": "sm35-53", "85": "sm35-45", "88": "sm35-41", "90": "sm35-29", "91": "sm4-90", "94": "sm5-40", "95": "sm5-67", "96": "sm5-88", "97": "sm5-113", "98": "sm3-40", "99": "sm2-58", "76": "smp-SM04", "81": "smp-SM04"};
test('stage 3 registers all 27 distinct reprints with original rules and separate collection IDs',()=>{
 assert.equal(Object.keys(reprints).length,27);assert.ok(data.coverage().smPromos.enabled>=77);
 const images=new Set();for(const [n,src] of Object.entries(reprints)){const c=data.cardById(id(n)),b=data.cardById(src);assert.ok(c?.battleEnabled&&c.deckEligible&&c.image&&b?.battleEnabled,id(n));assert.equal(c.reprintOf,src);assert.equal(c.rarity,'Promo');assert.notEqual(c.image,b.image);images.add(c.image);for(const k of ['attacks','abilities','hp','types','stage','evolvesFrom','retreat','weakness','resistance','deckMeta'])assert.deepEqual(c[k],b[k],c.id+' '+k);assert.equal(data.prizeValue(c),data.prizeValue(b));for(const a of [...c.attacks,...c.abilities||[]])assert.deepEqual(fx.validateEffect(a.effect),[],c.id);const own=data.projectOwnedCards([{id:c.id.toUpperCase(),quantity:2}]);assert.equal(own[0]?.gameplayId,c.id);assert.equal(own[0].quantity,2);}
 assert.equal(images.size,27);
});
for(const side of ['player','opponent']){
 test(side+' promo Marshadow GX borrows discarded Basic attacks with energy requirements',()=>{const {s,us,them}=scene(side,id(59));us.active.energy={Fire:3};us.discard=[ref('sm3-24','borrowed')];const options=()=>core.legalActions(s,side).filter(a=>a.type==='attack'&&a.attackCardId==='sm3-24');assert.ok(options().some(a=>a.attackIndex===1));us.active.energy={};assert.equal(options().length,0);us.active.energy={Fire:3};act(s,side,a=>a.type==='attack'&&a.attackCardId==='sm3-24'&&a.attackIndex===1);finish(s);assert.equal(them.active.damage,80);assert.ok(s.log.some(e=>e.type==="status"&&e.status==="burn"));});
 test(side+' promo Necrozma GX blocks Colorless attack damage but not other types',()=>{for(const [attacker,energy,expected] of [["sm1-113",{Colorless:3},0],['sm3-40',{Lightning:2},10]]){const {s,us,them}=scene(side,attacker);us.active.energy=energy;them.active=slot(id(58),'necrozma');them.active.weaknessOverride='None';them.active.resistanceOverride='None';attack(s,side,0);assert.equal(them.active.damage,expected,attacker);}});
 test(side+' alternate Pikachu prints use the original SM04 Electro Ball damage',()=>{for(const n of [76,81]){const {s,us,them}=scene(side,id(n));us.active.energy={Lightning:3};them.active.weaknessOverride='None';them.active.resistanceOverride='None';attack(s,side,1);assert.equal(them.active.damage,50);}});
}
