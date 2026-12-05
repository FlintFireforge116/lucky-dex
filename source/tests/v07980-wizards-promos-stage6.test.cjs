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

test('four more numbered prints',()=>{assert.equal(data.coverage().wizardsPromos.enabled,53);for(const n of [15,16,32,38])assert.ok(data.cardById('basep-'+n)?.battleEnabled);});
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' Texture Magic independently changes resistance and weakness',()=>{const {s,us,them}=scene(side,'basep-15');us.active.energy={Fire:3};const a=us.active,d=them.active;attack(s,side,0,c=>c.find(x=>x.choiceOption===1));assert.equal(a.resistanceOverride,'Fire');assert.equal(d.weaknessOverride,'Fire');fx.clearTemporaryEffects(s,a,false);assert.equal(a.resistanceOverride,undefined);assert.equal(d.weaknessOverride,'Fire');});
 test(side+' Texture Magic can decline both changes',()=>{const {s,us,them}=scene(side,'basep-15');us.active.energy={Fire:3};attack(s,side,0,c=>c.find(x=>x.choiceSkip));assert.equal(us.active.resistanceOverride,undefined);assert.equal(them.active.weaknessOverride,undefined);});
 test(side+' Paint marker survives switching and clears on evolution; tails does nothing',()=>{for(const heads of [false,true]){const {s,us,them}=scene(side,'basep-32');us.active.energy={Fire:1};flip(s,us,heads);const d=them.active;attack(s,side,0,c=>c.find(x=>x.choiceOption===3));assert.equal(d.wpColoring,heads?'Lightning':undefined);if(heads){fx.clearTemporaryEffects(s,d,false);assert.deepEqual(fx.effectiveTypes(s,foe,d,data.cardById),['Lightning']);fx.clearTemporaryEffects(s,d,true);assert.equal(d.wpColoring,undefined);}}});
 test(side+' Computer Error offers independent draw counts then ends turn',()=>{const {s,us,them}=scene(side,'basep-50');us.hand=[ref('basep-16','err')];const turn=s.turnNumber;act(s,side,a=>a.type==='trainer');assert.equal(s.choiceSide,side);act(s,side,a=>a.choiceOption===2);assert.equal(s.choiceSide,foe);act(s,foe,a=>a.choiceOption===1);assert.equal(us.hand.length,2);assert.equal(them.hand.length,2);assert.equal(s.activeSide,foe);assert.equal(s.turnNumber,turn+1);});
 test(side+' JOIN requires four specified benched letters',()=>{const {s,us}=scene(side,'basep-50');us.benchLimit=5;us.bench=['basep-38','neo2-69','neo2-68','neo2-50'].map((id,i)=>slot(id,'letter'+i,i));const get=()=>core.legalActions(s,side).find(a=>a.type==='ability'&&a.benchIndex===0);assert.ok(get());const n=us.hand.length;core.applyAction(s,side,get());finish(s);assert.equal(us.hand.length,n+1);assert.ok(!get());const x=scene(side,'basep-50');x.us.bench=us.bench.slice(0,3);assert.ok(!core.legalActions(x.s,side).some(a=>a.type==='ability'&&a.benchIndex===0));x.us.active=slot('neo2-50','activeN');assert.ok(core.legalActions(x.s,side).some(a=>a.type==='ability'&&a.benchIndex===0));});
}
