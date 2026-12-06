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
test('SM complete identities and schema',()=>{assert.deepEqual(data.coverage().smPromos,{total:251,enabled:251});assert.equal(data.SETS.find(x=>x.id==='smp').complete,true);for(const n of [187,246]){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible&&c.image);assert.equal(data.projectOwnedCards([{id:c.id.toUpperCase(),quantity:2}])[0]?.gameplayId,c.id);for(const a of [...(c.attacks||[]),...(c.abilities||[]),...(c.effect?[c]:[])])assert.deepEqual(fx.validateEffect(a.effect),[],c.id);}});
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' Lost Boomerang selects two different targets, sends only damage KOs and attachments to Lost Zone',()=>{const {s,us,them}=scene(side,id(187));them.active.damage=0;them.bench[0]=slot('smp-SM01','victim',0);them.bench[0].damage=10;them.bench[0].energy={Fire:1};them.bench[0].specialEnergy=[ref('xy1-130','special')];them.bench[0].tool=ref('xy1-121','tool');act(s,side,a=>a.type==='attack'&&a.attackIndex===1);act(s,side,a=>a.type==='effectChoice'&&a.choiceTarget==='active');assert.ok(!core.legalActions(s,side).some(a=>a.type==='effectChoice'&&a.choiceTarget==='active'));act(s,side,a=>a.type==='effectChoice'&&a.choiceBenchIndex===0);finish(s);assert.equal(them.active.damage,50);assert.ok(them.lostZone.some(r=>r.cardId==='smp-SM01'));assert.ok(them.lostZone.some(r=>r.uid==='special'));assert.ok(them.lostZone.some(r=>r.uid==='tool'));assert.ok(them.lostZone.some(r=>r.cardId==='base1-98'));assert.equal(them.discard.some(r=>r.uid==='special'),false);assert.equal(us.gxAttackUsed,true);});
 test(side+' Cursed Body confuses the attacker even on knockout',()=>{const {s,us,them}=scene(side,id(195));us.active.energy={Fire:5};them.active=slot(id(187),'marowak');them.active.damage=150;attack(s,side,1);assert.equal(us.active.conditions.confusion,true);assert.ok(them.discard.some(r=>r.cardId===id(187)));});
 test(side+' Sabrina optional five-card cost and distinct-type bonus',()=>{const {s,us}=scene(side,id(187));us.hand=[ref(id(246),'trainer'),...Array.from({length:5},(_,i)=>ref('sv1-188','cost'+i))];us.deck=[ref('base1-98','energy1'),ref('base1-102','energy2'),ref(id(1),'grass1'),ref(id(1),'grass2'),ref(id(2),'fire'),ref(id(3),'water')];act(s,side,a=>a.type==='trainer'&&a.cardId===id(246));act(s,side,a=>a.type==='effectChoice'&&a.choiceOption===1);finish(s);assert.equal(us.discard.filter(r=>r.uid.startsWith('cost')).length,5);assert.equal(us.hand.filter(r=>r.uid.startsWith('grass')).length,1);assert.ok(us.hand.some(r=>r.uid==='fire'));assert.ok(us.hand.some(r=>r.uid==='water'));assert.equal(us.hand.filter(r=>r.uid.startsWith('energy')).length,2);});
 test(side+' Sabrina with four other cards cannot pay bonus',()=>{const {s,us}=scene(side,id(187));us.hand=[ref(id(246),'trainer'),...Array.from({length:4},(_,i)=>ref('sv1-188','cost'+i))];us.deck=[ref('base1-98','energy1'),ref('base1-102','energy2'),ref(id(1),'grass1')];act(s,side,a=>a.type==='trainer'&&a.cardId===id(246));finish(s);assert.equal(us.hand.filter(r=>r.uid.startsWith('cost')).length,4);assert.equal(us.hand.filter(r=>r.uid.startsWith('energy')).length,2);assert.ok(us.deck.some(r=>r.uid==='grass1'));});
}
