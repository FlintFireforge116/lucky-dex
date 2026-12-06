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



const pairs={"14":"swsh2-17","15":"swsh2-35","16":"swsh2-49","26":"swsh1-52","27":"swsh1-144","30":"swsh2-136","31":"swsh45-35","32":"swsh1-140","40":"swsh2-83","42":"swsh45-52","43":"swsh4-174","46":"swsh1-21","47":"swsh1-61","48":"swsh1-39","49":"swsh2-153","50":"swsh3-19","51":"swsh1-48","52":"swsh1-85","53":"swsh35-26","56":"swsh1-79","57":"swsh3-114","58":"swsh2-87","59":"swsh1-119","60":"swsh2-138","61":"swsh4-43","62":"swsh4-44","64":"swsh3-116","78":"swsh4-20","79":"swsh3-36","80":"swsh3-78","81":"swsh3-83","82":"swsh3-150","83":"swsh4-172","84":"swsh2-19","85":"swsh2-67","86":"swsh1-155"};
const id=n=>'swshp-SWSH'+String(n).padStart(3,'0');
const omitted=new Set(['id','setId','number','rarity','image','imageLarge','reprintOf']);
const mechanics=c=>Object.fromEntries(Object.entries(c).filter(([k])=>!omitted.has(k)));
test('Stage 4 reprints preserve mechanics, independent ownership, and complete coverage accounting',()=>{
 const coverage=data.coverage().swshPromos;assert.equal(coverage.total,304);assert.ok(coverage.enabled>=104);
 const cards=data.CARDS.filter(c=>c.setId==='swshp');assert.equal(cards.length,coverage.enabled);assert.equal(new Set(cards.map(c=>c.id)).size,cards.length);
 assert.equal(data.SETS.find(s=>s.id==='swshp').cardCount,cards.length);
 for(const [n,original] of Object.entries(pairs)){
  const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible,c?.id);assert.equal(c.reprintOf,original);assert.deepEqual(mechanics(c),mechanics(data.cardById(original)),c.id);
  for(const row of [{id:c.id},{id:'library:swshp:'+c.number},{setId:'swshp',number:c.number}])assert.equal(data.projectOwnedCards([{...row,quantity:2}])[0]?.gameplayId,c.id);
  for(const x of [...(c.attacks||[]),...(c.abilities||[])])assert.deepEqual(fx.validateEffect(x.effect),[],c.id+' '+x.name);
 }
});


for(const side of ['player','opponent']){
 test(side+' promo Resolute Spear transfers Fighting but not Water Energy on retreat into Active',()=>{const {s,us}=scene(side,'swsh4-83');us.active.energy={Fighting:4,Water:1};us.bench[0].cardId=id(43);us.bench[0].stack=[id(43)];act(s,side,a=>a.type==='retreat'&&a.benchIndex===0);finish(s);assert.equal(us.active.cardId,id(43));assert.ok(us.active.energy.Fighting>0);assert.equal(us.active.energy.Water||0,0);});
 test(side+' promo Mad Party counts both original and promotional attacks in discard',()=>{const {s,us,them}=scene(side,id(80));them.active=slot('swshp-SWSH267','neutral');us.active.energy={Psychic:1,Colorless:2};us.discard=[ref(id(79),'rime'),ref(id(82),'bunny'),ref('swsh3-83','tea'),ref('swsh3-3','notmad')];attack(s,side,0);assert.equal(them.active.damage,60);});
 test(side+' promo Tea Break discards a promo Mad Party card and draws two',()=>{const {s,us}=scene(side,id(81));us.hand=[ref(id(80),'dedenne'),ref('swsh3-3','paras')];act(s,side,a=>a.type==='ability'&&a.cardId===id(81));finish(s);assert.ok(us.discard.some(r=>r.uid==='dedenne'));assert.ok(us.hand.some(r=>r.uid==='paras'));assert.equal(us.hand.length,3);});
 test(side+' promo G-Max Volt Tackle retains optional Energy discard and damage',()=>{for(const boost of [false,true]){const {s,us,them}=scene(side,id(62));them.active=slot('swshp-SWSH267','neutral');us.active.energy={Lightning:3,Fire:1};act(s,side,a=>a.type==='attack'&&a.attackIndex===0&&(a.effectSelection==='boost')===boost);finish(s);assert.equal(them.active.damage,boost?270:120);assert.equal(us.active.energy.Lightning||0,boost?0:3);assert.equal(us.active.energy.Fire||0,boost?0:1);}});
}
