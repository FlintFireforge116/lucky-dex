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


const numbers=['DP26','DP27','DP32','DP40','DP50','DP52'];
test('DP stage 2 adds six separately collectible prints',()=>{assert.ok(data.coverage().dpPromos.enabled>=44);for(const n of numbers){const c=data.cardById('dpp-'+n);assert.ok(c.battleEnabled&&c.deckEligible);assert.equal(c.number,n);assert.deepEqual(data.projectOwnedCards([{id:'library:dpp:'+n.toLowerCase(),quantity:2}]).map(x=>[x.gameplayId,x.quantity]),[[c.id,2]]);for(const a of c.attacks)for(const t of types)if(a.cost.includes(codes[t]))assert.ok(c.deckMeta.energyTypes.includes(t),t);}for(const [n,id] of [['DP26','dp1-1'],['DP27','dp1-11']]){const c=data.cardById('dpp-'+n),o=data.cardById(id);assert.equal(c.reprintOf,id);for(const k of ['attacks','abilities','hp','types','stage','weakness','resistance','retreat'])assert.deepEqual(c[k],o[k]);}});
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' DP32 Mirror Shot imposes next-turn attack gate',()=>{const {s,us,them}=scene(side,'dpp-DP32');us.active.energy={Metal:1,Fire:1};attack(s,side,0);assert.equal(them.active.damage,40);assert.ok(them.active.attackGate);});
 test(side+' DP32 Magnet Slash discards only Lightning',()=>{const {s,us,them}=scene(side,'dpp-DP32');us.active.energy={Lightning:3,Metal:1,Fire:1};attack(s,side,1);assert.equal(them.active.damage,100);assert.equal(us.active.energy.Lightning,0);assert.equal(us.active.energy.Metal,1);assert.equal(us.active.energy.Fire,1);assert.equal(us.energyDiscard.Lightning,3);});
 test(side+' DP40 Drag Off can choose current or Benched defender',()=>{for(const switchIn of [false,true]){const {s,us,them}=scene(side,'dpp-DP40');us.active.energy={Fire:4};const original=them.active.uid,target=them.bench[1].uid;const actions=core.legalActions(s,side).filter(a=>a.type==='attack'&&a.attackIndex===0);const choice=actions.find(a=>a.effectSelection===(switchIn?target:''));if(choice){core.applyAction(s,side,choice);finish(s);}else{attack(s,side,0,cs=>cs.find(x=>x.effectSelection===(switchIn?target:'')||x.choiceLabel?.includes(switchIn?'Switch in':'Attack current')));}assert.equal(them.active.uid,switchIn?target:original);assert.equal(them.active.damage,30);}});
 test(side+' DP40 Giga Hammer blocks only itself next own turn',()=>{const {s,us,them}=scene(side,'dpp-DP40');us.active.energy={Fire:4};attack(s,side,1);assert.equal(them.active.damage,80);s.activeSide=side;s.turnNumber=10;s.phase='battle';const acts=core.legalActions(s,side).filter(x=>x.type==='attack');assert.ok(acts.some(x=>x.attackIndex===0));assert.ok(!acts.some(x=>x.attackIndex===1));});
 test(side+' DP50 Judgment discards all Energy and hits every opposing bench',()=>{const {s,us,them}=scene(side,'dpp-DP50');us.active.energy={Fire:2,Water:2};attack(s,side,0);assert.equal(them.active.damage,80);assert.deepEqual(them.bench.map(x=>x.damage),[10,10]);assert.equal(us.active.energy.Fire,0);assert.equal(us.active.energy.Water,0);assert.deepEqual(us.bench.map(x=>x.damage),[0,0]);});
 test(side+' DP52 Darkness Aura needs friendly Cresselia; Hypnoblast sleeps on heads',()=>{const {s,us,them}=scene(side,'dpp-DP52');const damage=()=>fx.attackDamageWithState(s,side,us.active,foe,them.active,60,data.cardById);const before=damage();them.bench[0]=slot('dp4-2','foe-cresselia',0);assert.equal(damage(),before);us.bench[0]=slot('dp4-2','our-cresselia',0);assert.equal(damage(),before+20);us.active.energy={Darkness:2,Fire:1};flip(s,us,true);attack(s,side,0);assert.equal(them.active.damage,80);assert.ok(them.active.conditions.sleep||s.log.some(x=>x.status==='sleep'));});
}
