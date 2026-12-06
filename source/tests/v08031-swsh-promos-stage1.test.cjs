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


const pairs={"6":"swsh1-14","7":"swsh1-64","8":"swsh1-128","9":"swsh1-147","18":"swsh1-138","19":"swsh1-139","22":"swsh2-22","23":"swsh2-62","24":"swsh2-107","25":"swsh2-118","35":"swsh3-13","44":"swsh3-116","45":"swsh3-117","54":"swsh2-107","76":"swsh1-138","77":"swsh1-139"};
const id=n=>'swshp-SWSH'+String(n).padStart(3,'0');
const omitted=new Set(['id','setId','number','rarity','image','imageLarge','reprintOf']);
const mechanics=c=>Object.fromEntries(Object.entries(c).filter(([k])=>!omitted.has(k)));
test('SWSH stage 1 exact reprints, set registration, separate ownership and valid effects',()=>{
 const coverage=data.coverage().swshPromos;assert.equal(coverage.total,304);assert.ok(coverage.enabled>=19);
 const set=data.SETS.find(s=>s.id==='swshp');assert.equal(set.cardCount,coverage.enabled);assert.equal(set.mixedOnly,true);assert.equal(set.complete,coverage.enabled===coverage.total);
 for(const [n,original] of Object.entries(pairs)){
  const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible);assert.equal(c.reprintOf,original);assert.deepEqual(mechanics(c),mechanics(data.cardById(original)),c.id);assert.equal(c.image,'https://images.pokemontcg.io/swshp/SWSH'+String(n).padStart(3,'0')+'.png');
  for(const row of [{id:c.id.toUpperCase()},{id:'library:swshp:SWSH'+String(n).padStart(3,'0')},{setId:'swshp',localId:n}])assert.equal(data.projectOwnedCards([{...row,quantity:2}])[0]?.gameplayId,c.id);
  for(const a of [...(c.attacks||[]),...(c.abilities||[])])assert.deepEqual(fx.validateEffect(a.effect),[],c.id+' '+a.name);
 }
 for(const n of [223,229,266])assert.ok(data.cardById(id(n))?.battleEnabled);
 assert.ok(!data.projectOwnedCards([{setId:'swshp',number:'SWSH999',quantity:1}]).length);
 assert.equal(new Set(data.CARDS.filter(c=>c.setId==='swshp').map(c=>c.id)).size,coverage.enabled);
 assert.ok(data.validateDeck([...Array(3).fill(id(18)),...Array(2).fill(id(76))]).errors.some(e=>/Zacian V/.test(e)));
});
for(const side of ['player','opponent']){
 test(side+' Perrserker Steely Spirit applies to Metal and respects suppression',()=>{const {s,us}=scene(side,id(18));us.bench[0]=slot(id(8),'perr',0);assert.equal(fx.modifierAmount(s,side,us.active,'attackDamage',data.cardById),20);us.bench[0].abilitySuppressed={duration:'whileInPlay'};assert.equal(fx.modifierAmount(s,side,us.active,'attackDamage',data.cardById),0);});
 test(side+' Zamazenta variants shield against VMAX attacks',()=>{for(const n of [19,77]){const {s,us,them}=scene(side,id(n));them.active=slot(id(45),'eternatus');assert.ok(fx.attackIsPrevented(s,side,us.active,them.active,data.cardById));them.active=slot(id(44),'ordinaryV');assert.ok(!fx.attackIsPrevented(s,side,us.active,them.active,data.cardById));}});
 test(side+' Decidueye protects against V and GX but not ordinary Pokemon',()=>{const {s,us,them}=scene(side,id(35));for(const c of [id(18),'smp-SM05']){them.active=slot(c,'attacker');assert.ok(fx.attackIsPrevented(s,side,us.active,them.active,data.cardById));}them.active=slot(id(6),'ordinary');assert.ok(!fx.attackIsPrevented(s,side,us.active,them.active,data.cardById));});
 test(side+' Eternatus VMAX Dread End counts only friendly Darkness Pokemon',()=>{const {s,us,them}=scene(side,id(45));us.active.energy={Darkness:2};us.bench=[slot(id(44),'dark',0),slot(id(25),'garb',1)];them.active.weaknessOverride='None';them.active.resistanceOverride='None';attack(s,side,0);assert.equal(s.log.find(x=>x.type==='attack'&&x.attack==='Dread End').damage,90);});
 test(side+' Luxray Head Bolt deals 120 damage',()=>{const {s,us,them}=scene(side,id(23));us.active.energy={Lightning:2};them.active.weaknessOverride='None';them.active.resistanceOverride='None';attack(s,side,1);assert.equal(s.log.find(x=>x.type==='attack'&&x.attack==='Head Bolt').damage,120);});
}
