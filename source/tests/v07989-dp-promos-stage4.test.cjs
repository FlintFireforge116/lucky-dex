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


test('Five distinct DP promos are registered with supported effects',()=>{assert.ok(data.coverage().dpPromos.enabled>=54);for(const n of [35,39,41,43,44]){const c=data.cardById('dpp-DP'+n);assert.ok(c.battleEnabled&&c.deckEligible);for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[]);assert.equal(data.projectOwnedCards([{id:'library:dpp:dp'+n,quantity:1}])[0].gameplayId,c.id);}});
for(const side of ['player','opponent']){
 test(side+' Learning levels up an eligible target from the deck',()=>{const {s,us}=scene(side,'dpp-DP35');us.bench[0]=slot('dp1-1','dialga',0);us.deck=[ref('dpp-DP37','lvx'),...us.deck];attack(s,side,0);assert.equal(us.bench[0].cardId,'dpp-DP37');assert.equal(us.bench[0].stack.length,2);});
 test(side+' Install can move the same TM twice; Overload counts TM only',()=>{const {s,us,them}=scene(side,'dpp-DP35');us.active.energy={Fire:2};us.bench[0].tool=ref('ecard1-144','tm');us.bench[1].tool=ref('sv1-166','other');act(s,side,a=>a.type==='ability');finish(s,cs=>cs.find(x=>x.choiceOption===0&&!x.choiceSkip));assert.equal(us.active.tool?.uid,'tm');act(s,side,a=>a.type==='ability');finish(s);assert.equal(us.bench[0].tool?.uid,'tm');act(s,side,a=>a.type==='ability');finish(s);attack(s,side,1);assert.equal(them.active.damage,60);});
 test(side+' Revenge Seed only counts Grass attack damage KOs last turn',()=>{for(const ids of [['dp1-103'],['dp1-76'],[]]){const {s,us,them}=scene(side,'dpp-DP39');us.active.energy={Grass:1,Fire:1};them.active=slot('sv1-32','neutral');us.dppLastDamageKoTurn=s.turnNumber-1;us.dppLastDamageKoIds=ids;attack(s,side,0,cs=>cs.find(x=>x.choiceSkip));assert.equal(them.active.damage,ids[0]==='dp1-103'?110:50);}});
 test(side+' Energy Flare can move an attached Energy to another friendly slot',()=>{const {s,us}=scene(side,'dpp-DP39');us.active.energy={Grass:1,Fire:1};attack(s,side,0,cs=>cs.find(x=>x.effectEnergyType==='Grass'&&!x.choiceSkip)||cs.find(x=>x.choiceTarget==='bench'&&!x.choiceSkip)||cs.find(x=>x.choiceOption===1&&!x.choiceSkip));assert.equal(us.bench.reduce((sum,p)=>sum+(p.energy.Grass||0),0),1);});
 test(side+' Poison Revenge adds damage only with recent opposing attack damage KO',()=>{for(const recent of [false,true]){const {s,us,them}=scene(side,'dpp-DP41');us.active.energy={Psychic:1,Fire:1};if(recent){us.dppLastDamageKoTurn=s.turnNumber-1;us.dppLastDamageKoIds=['dp1-103'];}attack(s,side,0);assert.equal(them.active.damage,recent?70:20);assert.equal(!!them.active.conditions.poison,recent);}});
 test(side+' Leap Away returns attachments on heads but not tails',()=>{for(const heads of [true,false]){const {s,us}=scene(side,'dpp-DP41');us.active.energy={Psychic:1};us.active.tool=ref('ecard1-144','tm');flip(s,us,heads);act(s,side,a=>a.type==='ability');finish(s);assert.equal(us.hand.some(r=>r.cardId==='dpp-DP41'),heads);assert.equal(us.hand.some(r=>r.uid==='tm'),heads);}});
 test(side+' Nose Unit hits only opponents with printed Poké-Bodies',()=>{const {s,us,them}=scene(side,'dpp-DP43');us.active.energy={Metal:1,Fire:1};them.active=slot('dpp-DP51','cress');them.bench[0]=slot('dpp-DP51','cress2',0);attack(s,side,1);assert.equal(them.active.damage,20);assert.equal(them.bench[0].damage,20);assert.equal(them.bench[1].damage,0);});
 test(side+' Loud Snort removes retreat cost on next own turn only',()=>{const {s,us}=scene(side,'dpp-DP43');us.active.energy={Metal:1,Fire:3};attack(s,side,0);assert.equal(core.retreatCost(s,side),0);s.turnNumber+=3;assert.equal(core.retreatCost(s,side),3);});
 test(side+' Charge Beam recovers Basic or Special Energy from discard',()=>{for(const special of [false,true]){const {s,us}=scene(side,'dpp-DP44');us.active.energy={Lightning:1};if(special)us.discard=[ref('base1-96','special')];else us.energyDiscard={Metal:1};attack(s,side,0);if(special)assert.equal(us.active.specialEnergy[0]?.uid,'special');else{assert.equal(us.active.energy.Metal,1);assert.equal(us.energyDiscard.Metal,0);}}});
 test(side+' Metallic Bolt pays exactly two differently typed cards only on boost',()=>{for(const boost of [false,true]){const {s,us,them}=scene(side,'dpp-DP44');us.active.energy={Lightning:1,Metal:1,Fire:2};act(s,side,a=>a.type==='attack'&&a.attackIndex===1&&(boost?a.effectSelection!=='keep':a.effectSelection==='keep'));finish(s);assert.equal(them.active.damage,boost?120:60);assert.equal(us.active.energy.Lightning,boost?0:1);assert.equal(us.active.energy.Metal,boost?0:1);assert.equal(us.active.energy.Fire,2);}});
}
