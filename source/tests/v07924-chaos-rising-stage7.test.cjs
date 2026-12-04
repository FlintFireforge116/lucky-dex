'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-chaos-rising');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const rows=require('../data/classic/me4-print-compact.json');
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
function play(s,side,us,id){us.hand=[ref(id,'trainer')];act(s,side,a=>a.type==='trainer'&&a.cardId===id);finish(s);}


test('stage 7 coverage',()=>{for(const n of [18,43,83])assert.ok(pre.cardById('me4-'+n).battleEnabled);assert.ok(pre.coverage().battleEnabled>=119);});
for(const side of ['player','opponent']){
 const other=side==='player'?'opponent':'player';
 test(side+' Pleasing Present gives the opponent first choice and each side up to three physical Basic Energy cards',()=>{
 const {s,us,them}=scene(side,'me4-18');us.active.energy={Water:1};us.hand=Array.from({length:4},(_,i)=>ref('base1-102','u'+i));them.hand=Array.from({length:4},(_,i)=>ref('base1-98','t'+i));act(s,side,a=>a.type==='attack'&&a.attackIndex===0);assert.equal(s.choiceSide,other);const choices=[];finish(s,cs=>{choices.push(s.choiceSide);return cs.find(a=>!a.choiceSkip);});assert.equal(choices.slice(0,6).every(w=>w===other),true);assert.equal(choices.slice(6).every(w=>w===side),true);assert.equal(us.hand.length,1);assert.equal(them.hand.filter(r=>r.cardId==='base1-98').length,1);assert.equal(us.active.energy.Water,4);assert.equal(them.active.energy.Fire,3);
 });
 test(side+' Pleasing Present allows opponent to decline without preventing own attachments',()=>{const {s,us,them}=scene(side,'me4-18');us.active.energy={Water:1};us.hand=[ref('base1-102','u')];them.hand=[ref('base1-98','t')];act(s,side,a=>a.type==='attack'&&a.attackIndex===0);assert.equal(s.choiceSide,other);act(s,other,a=>a.type==='effectChoice'&&a.choiceSkip);assert.equal(s.choiceSide,side);finish(s);assert.equal(them.hand.filter(r=>r.cardId==='base1-98').length,1);assert.equal(us.active.energy.Water,2);});
 test(side+' Transformation Tome needs two copies and preserves slot, damage, attached Energy, Tool, and turn',()=>{const {s,us}=scene(side,'me4-1');const mon=us.active;mon.damage=20;mon.energy={Grass:1};mon.tool=ref('me4-74','tool');mon.conditions={poison:10};const turn=mon.playedOnSideTurn;us.discard=[ref('me4-5','incoming')];us.hand=[ref('me4-83','tome1')];assert.ok(!core.legalActions(s,side).some(a=>a.cardId==='me4-83'));us.hand.push(ref('me4-83','tome2'));act(s,side,a=>a.type==='trainer'&&a.cardId==='me4-83');finish(s);assert.equal(us.active,mon);assert.equal(mon.cardId,'me4-5');assert.deepEqual(mon.stack,['me4-5']);assert.equal(mon.damage,20);assert.deepEqual(mon.energy,{Grass:1});assert.equal(mon.tool.uid,'tool');assert.deepEqual(mon.conditions,{poison:10});assert.equal(mon.playedOnSideTurn,turn);assert.equal(us.discard.filter(x=>x.cardId==='me4-83').length,2);assert.equal(us.discard.filter(x=>x.cardId==='me4-1').length,1);assert.ok(!us.discard.some(x=>x.cardId==='me4-5'));});
 test(side+' Sudowoodo searches for two Transformation Tomes rather than unrelated Items',()=>{const {s,us}=scene(side,'me4-43');us.active.energy={Fighting:1};us.deck=[ref('me4-83','t1'),ref('me4-83','t2'),ref('me4-78','other')];attack(s,side,0);assert.equal(us.hand.filter(x=>x.cardId==='me4-83').length,2);assert.ok(us.deck.some(x=>x.cardId==='me4-78'));});
}
