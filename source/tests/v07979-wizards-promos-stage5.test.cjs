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

test('seven new numbered promo prints and Mew reprint identity',()=>{for(const n of [1,2,5,8,9,10,30])assert.ok(data.cardById('basep-'+n)?.battleEnabled);assert.equal(data.coverage().wizardsPromos.enabled,49);assert.deepEqual(data.cardById('basep-8').attacks,data.cardById('basep-9').attacks);});
for(const side of ['player','opponent']){
 test(side+' Growl and Snivel reduce only the named attacker next turn',()=>{for(const [id,reduction] of [['basep-1',10],['basep-30',20]]){const {s,us,them}=scene(side,id);us.active.energy={Lightning:1};const source=us.active,enemy=them.active;attack(s,side,0);assert.equal(enemy.wpDamageDebuff.sourceUid,source.uid);assert.equal(enemy.wpDamageDebuff.amount,reduction);assert.equal(enemy.wpDamageDebuff.before,id==='basep-30');s.turnNumber=enemy.wpDamageDebuff.turn;const foe=side==='player'?'opponent':'player';assert.equal(fx.attackDamageWithState(s,foe,enemy,side,source,20,data.cardById),id==='basep-1'?30:0);}});
 test(side+' Light Screen halves attack damage rounded down',()=>{const {s,us,them}=scene(side,'basep-2');us.active.energy={Lightning:1};const source=us.active;attack(s,side,0);assert.ok(source.wpLightScreenUntil);s.turnNumber=source.wpLightScreenUntil;const foe=side==='player'?'opponent':'player';assert.equal(fx.attackDamageWithState(s,foe,them.active,side,source,70,data.cardById),70);them.active.cardId='sv1-30';assert.equal(fx.attackDamageWithState(s,foe,them.active,side,source,70,data.cardById),30);});
 test(side+' Dragonite draws then places selected card on top',()=>{const {s,us}=scene(side,'basep-5');us.hand=[ref('sv1-30','old')];const oldTop=us.deck[0];act(s,side,a=>a.type==='ability');finish(s,c=>c.find(a=>a.choiceHandIndex===0));assert.equal(us.deck[0].uid,'old');assert.ok(us.hand.includes(oldTop));});
 test(side+' Supersonic Flight fails on tails and hits on heads',()=>{for(const heads of [false,true]){const {s,us,them}=scene(side,'basep-5');us.active.energy={Fire:3};flip(s,us,heads);const target=them.active;attack(s,side,0);assert.equal(target.damage,heads?60:0);}});
 test(side+' Mew counts Energy cards, not units',()=>{const {s,us,them}=scene(side,'basep-8');us.active.energy={Psychic:1};them.active.energy={Fire:2};them.active.specialEnergy=[ref('base1-96','dce')];const target=them.active;attack(s,side,0);assert.equal(target.damage,30);});
 test(side+' Devolution Beam targets either owner and clears conditions',()=>{for(const own of [false,true]){const {s,us,them}=scene(side,'basep-9');us.active.energy={Psychic:2};const target=(own?us:them).bench[0];target.stack=['sv1-30','sv1-32'];target.cardId='sv1-32';target.conditions={poison:true};attack(s,side,1);assert.equal(target.cardId,'sv1-30');assert.ok(!(target.conditions||{}).poison);assert.ok((own?us:them).hand.some(r=>r.cardId==='sv1-32'));}});
 test(side+' Cat Punch heads hits active; tails lets defender select a Bench',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,'basep-10');us.active.energy={Fire:2};flip(s,us,heads);const target=them.active,bench=them.bench[1];act(s,side,a=>a.type==='attack');if(!heads){assert.equal(s.choiceSide,side==='player'?'opponent':'player');finish(s,c=>c.find(a=>a.choiceBenchIndex===1));}else finish(s);assert.equal(target.damage,heads?20:0);assert.equal(bench.damage,heads?0:20);}});
 test(side+' Mini-Metronome tails does not damage opponent',()=>{const {s,us,them}=scene(side,'basep-30');us.active.energy={Fire:2};flip(s,us,false);const target=them.active;attack(s,side,1);assert.equal(target.damage,0);});
}
