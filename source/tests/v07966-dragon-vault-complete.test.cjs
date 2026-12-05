'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N'};
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless'].includes(t));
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
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 const ability=a=>a.type==='ability'&&a.cardId==='dv1-8';
 test(side+' Scornful Storm makes hand owner choose exactly the excess cards',()=>{
  const {s,us,them}=scene(side,'dv1-8');them.hand=Array.from({length:7},(_,i)=>ref('sv1-30','h'+i));
  act(s,side,ability);for(const i of [5,2,0]){assert.equal(s.phase,'effectChoice');assert.equal(s.choiceSide,foe);act(s,foe,a=>a.type==='effectChoice'&&a.choiceHandIndex===i);}
  assert.equal(s.phase,'battle');assert.deepEqual(them.hand.map(r=>r.uid),['h1','h3','h4','h6']);assert.deepEqual(them.discard.map(r=>r.uid),['h5','h2','h0']);assert.equal(s.activeSide,side);
  them.hand.push(ref('sv1-30','new'));assert.ok(!core.legalActions(s,side).some(ability));
 });
 test(side+' Scornful Storm works from Bench, not when suppressed or hand already small',()=>{
  const {s,us,them}=scene(side,'sv10-104');us.bench[0]=slot('dv1-8','sal',0);them.hand=Array.from({length:4},(_,i)=>ref('sv1-30','h'+i));assert.ok(!core.legalActions(s,side).some(ability));them.hand.push(ref('sv1-30','h4'));assert.ok(core.legalActions(s,side).some(ability));us.bench[0].abilitySuppressed={duration:'turn'};assert.ok(!core.legalActions(s,side).some(ability));
 });
 test(side+' Grit modifier covers all five conditions once, never false or suppressed',()=>{
  const {s,us}=scene(side,'dv1-14');const bonus=()=>fx.modifierAmount(s,side,us.active,'attackDamage',data.cardById);
  for(const key of ['sleep','paralysis','confusion','burn','poison']){us.active.conditions={[key]:true};assert.equal(bonus(),40,key);}
  us.active.conditions={poison:true,burn:true,confusion:true};assert.equal(bonus(),40);us.active.abilitySuppressed={duration:'turn'};assert.equal(bonus(),0);delete us.active.abilitySuppressed;us.active.conditions={poison:false};assert.equal(bonus(),0);us.active.conditions={};assert.equal(bonus(),0);
 });
 test(side+' Grit adds 40 to actual Dragon Claw with poison or burn',()=>{
  for(const conditions of [{},{poison:true},{burn:true},{poison:true,burn:true}]){const {s,us,them}=scene(side,'dv1-14');us.active.energy={Fighting:1,Metal:1,Water:1};us.active.conditions=conditions;const expected=Object.keys(conditions).length?100:60;attack(s,side,0);assert.equal(them.active.damage,expected);}
 });
 test(side+' Grit does not allow attacks while asleep or paralyzed',()=>{for(const key of ['sleep','paralysis']){const {s,us}=scene(side,'dv1-14');us.active.energy={Fighting:1,Metal:1,Water:1};us.active.conditions={[key]:true};assert.ok(!core.legalActions(s,side).some(a=>a.type==='attack'));}});
}
