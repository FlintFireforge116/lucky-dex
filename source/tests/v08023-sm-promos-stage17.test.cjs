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

const prints=['79','92','151'];const id=n=>'smp-SM'+n;
test('Stage 17 identity and validation',()=>{assert.ok(data.coverage().smPromos.enabled>=234);for(const n of prints){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible&&c.image);assert.equal(data.projectOwnedCards([{id:c.id.toUpperCase(),quantity:2}])[0]?.gameplayId,c.id);for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[],c.id);}});
for(const side of ['player','opponent']){
 test(side+' Time Recall grants both prior evolution attacks at normal cost',()=>{const {s,us}=scene(side,'base1-2');us.active.stack=['base1-63','base1-42','base1-2'];us.active.energy={Water:4};assert.ok(!core.legalActions(s,side).some(a=>a.type==='attack'&&a.attackCardId==='base1-63'));us.bench[0]=slot(id('79'),'celebi',0);for(const prior of ['base1-63','base1-42'])assert.ok(core.legalActions(s,side).some(a=>a.type==='attack'&&a.attackCardId===prior));us.active.energy={};assert.ok(!core.legalActions(s,side).some(a=>a.type==='attack'&&a.attackCardId==='base1-63'));});
 test(side+' Time Recall does not affect the opposing team',()=>{const {s,us,them}=scene(side,'base1-2');us.active.stack=['base1-63','base1-42','base1-2'];us.active.energy={Water:4};them.bench[0]=slot(id('79'),'foe-celebi',0);assert.ok(!core.legalActions(s,side).some(a=>a.type==='attack'&&a.attackCardId==='base1-63'));});
 for(const kind of ['Water','Fire','none','stale'])test(side+' Shining Currents with '+kind+' healing',()=>{const {s,us,them}=scene(side,id('92'));us.active.energy={Water:3};if(kind==='Water'||kind==='Fire'){us.bench[0]=slot(kind==='Water'?'base1-63':'sv1-32','heal-target',0);us.bench[0].damage=30;us.hand=[ref('base1-94','potion')];act(s,side,a=>a.type==='trainer'&&a.target==='bench'&&a.benchIndex===0);finish(s);assert.ok(us.bench[0].damage<30);if(kind==='Water')assert.equal(us.smpWaterHealedTurn,s.turnNumber);else assert.notEqual(us.smpWaterHealedTurn,s.turnNumber);}else if(kind==='stale')us.smpWaterHealedTurn=s.turnNumber-1;attack(s,side,1);assert.equal(them.active.damage,kind==='Water'?120:60);});
 test(side+' Water Pulse inflicts sleep and damage',()=>{const {s,us,them}=scene(side,id('92'));us.active.energy={Water:2};attack(s,side,0);assert.equal(them.active.damage,30);assert.ok(s.log.some(x=>x.type==='status'||x.status==='sleep')||them.active.conditions.sleep||s.log.some(x=>JSON.stringify(x).includes('sleep')));});
 for(const g of ['sm8-97',id('151')])test(side+' '+g+' Distortion Door revives physical card and selects distinct targets',()=>{const {s,us,them}=scene(side,'sv10-104');us.discard=[ref(g,'door')];act(s,side,a=>a.type==='abilityDiscard'&&a.cardId===g);finish(s);assert.ok(us.bench.some(p=>p.cardId===g&&p.uid==='door'));assert.equal(us.discard.length,0);assert.deepEqual(them.bench.map(p=>p.damage),[10,10]);assert.equal(them.active.damage,0);});
 test(side+' Distortion Door disallowed on a full Bench',()=>{const {s,us}=scene(side,'sv10-104');us.bench.push(slot('sv10-104','third',2));us.discard=[ref(id('151'),'door')];assert.ok(!core.legalActions(s,side).some(a=>a.type==='abilityDiscard'&&a.cardId===id('151')));});
 test(side+' Giratina Shadow Impact places four friendly counters',()=>{const {s,us,them}=scene(side,id('151'));us.active.energy={Psychic:3};attack(s,side,0);assert.equal(them.active.damage,130);assert.equal([us.active,...us.bench].reduce((n,p)=>n+(p?.damage||0),0),40);});
}
