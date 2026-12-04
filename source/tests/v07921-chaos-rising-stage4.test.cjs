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

test('stage 4 independent alternate prints',()=>{assert.ok(pre.coverage().battleEnabled>=108);for(const [n,b] of [[96,69],[112,81],[121,81]]){const a=pre.cardById('me4-'+n),c=pre.cardById('me4-'+b);assert.ok(a.battleEnabled);assert.notEqual(a.id,c.id);assert.deepEqual(a.attacks,c.attacks);assert.deepEqual(a.effect,c.effect);}});
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' Needly Armor counts Grass Energy cards only and retaliates even if KO',()=>{for(const lethal of [false,true]){const {s,us,them}=scene(side,'me4-7');us.active.energy={Grass:2,Water:1};us.active.specialEnergy=[ref('me3-86','growing')];if(lethal)us.active.damage=175;them.active=slot('me1-100','attacker');them.active.energy={Water:2};s.activeSide=foe;const target=them.active;attack(s,foe,0);assert.equal(target.damage,90);}});
 test(side+' Gloomy Garbage reduces damage only from opposing Active with Tool, including from Bench',()=>{for(const tool of [false,true]){const {s,us,them}=scene(side,'me4-57');us.bench[0]=us.active;us.bench[0].benchSlot=0;us.active=slot('me1-100','target');them.active=slot('me1-100','attacker');them.active.energy={Water:2};if(tool)them.active.tool=ref('me4-115','tool');s.activeSide=foe;attack(s,foe,0);assert.equal(us.active.damage,tool?20:40);}});
 test(side+' Metallic Hammer chooses exactly three Metal-providing cards or keeps them',()=>{for(const boost of [false,true]){const {s,us,them}=scene(side,'me4-61');us.active.energy={Metal:3,Fire:1};us.active.specialEnergy=[ref('me4-85','mag')];them.active=slot('me1-100','target');const target=them.active;const actions=core.legalActions(s,side).filter(a=>a.type==='attack'&&a.attackIndex===1);assert.ok(actions.some(a=>a.effectSelection===''));assert.ok(actions.some(a=>a.effectSelection?.includes('special:mag')));assert.ok(!actions.some(a=>a.effectSelection?.includes('Fire')));act(s,side,a=>a.type==='attack'&&a.attackIndex===1&&(boost?a.effectSelection?.includes('special:mag'):a.effectSelection===''));finish(s);assert.equal(target.damage,boost?300:150);assert.equal(us.active.energy.Fire,1);assert.equal(us.active.energy.Metal,boost?1:3);assert.equal(us.active.specialEnergy.length,boost?0:1);}});
 test(side+' Tauros selects a target and flips for each own named Tauros only',()=>{const {s,us,them}=scene(side,'me4-69');us.active.energy={Fire:2};us.bench[0]=slot('me2-48','tauros',0);them.bench[0]=slot('me4-69','otherTauros',0);them.bench[1]=slot('me1-100','target',1);const target=them.bench[1];act(s,side,a=>a.type==='attack'&&a.attackIndex===0&&a.target==='opponentBench'&&a.benchIndex===1);finish(s);const log=s.log.find(l=>l.type==='coin'&&l.coins===2);assert.ok(log);assert.equal(target.damage,50*log.heads);assert.equal(them.active.damage,0);});
 test(side+' Great Haul Net recovers each Water category, never off-type cards',()=>{const {s,us}=scene(side,'me4-20');us.discard=[ref('me4-20','water'),ref('me4-14','fire'),ref('base1-102','waterEnergy'),ref('base1-98','fireEnergy')];us.energyDiscard={Water:1,Fire:1};play(s,side,us,'me4-78');assert.ok(us.deck.some(r=>r.uid==='water'));assert.ok(us.deck.some(r=>r.uid==='waterEnergy'));assert.equal(us.energyDiscard.Water,0);assert.ok(us.discard.some(r=>r.uid==='fire'));assert.ok(us.discard.some(r=>r.uid==='fireEnergy'));assert.equal(us.energyDiscard.Fire,1);});
 test(side+' Roxie blocks retreat only when Poisoned, including newly Poisoned, until the end of next turn',()=>{const {s,us,them}=scene(side,'me4-20');them.active=slot('me4-20','target');them.active.energy={Water:3};play(s,side,us,'me4-81');act(s,side,a=>a.type==='endTurn');finish(s);assert.ok(core.legalActions(s,foe).some(a=>a.type==='retreat'));them.active.conditions.poison={amount:10};assert.ok(!core.legalActions(s,foe).some(a=>a.type==='retreat'));delete them.active.conditions.poison;assert.ok(core.legalActions(s,foe).some(a=>a.type==='retreat'));them.active.conditions.poison={amount:10};assert.ok(fx.isActionLocked(s,foe,'RetreatPoisoned',data.cardById));s.turnNumber+=2;assert.ok(!fx.isActionLocked(s,foe,'RetreatPoisoned',data.cardById));});
}
