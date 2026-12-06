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



const pairs={"231":"pgo-1","232":"pgo-8","233":"pgo-15","240":"swsh11-40","241":"swsh11-66","242":"swsh11-79","243":"swsh11-88","267":"swsh12pt5gg-GG45","268":"swsh12pt5gg-GG46","269":"swsh12-6","270":"swsh12-22","271":"swsh12-68","272":"swsh12-147","277":"swsh6-18","278":"swsh6-28","279":"swsh6-43","292":"swsh1-138","293":"swsh1-139"};
const id=n=>'swshp-SWSH'+String(n).padStart(3,'0');
const omitted=new Set(['id','setId','number','rarity','image','imageLarge','reprintOf']);
const mechanics=c=>Object.fromEntries(Object.entries(c).filter(([k])=>!omitted.has(k)));
test('Stage 3 reprints preserve mechanics, independent ownership, and complete coverage accounting',()=>{
 const coverage=data.coverage().swshPromos;assert.equal(coverage.total,304);assert.ok(coverage.enabled>=68);
 const cards=data.CARDS.filter(c=>c.setId==='swshp');assert.equal(cards.length,coverage.enabled);assert.equal(new Set(cards.map(c=>c.id)).size,cards.length);
 assert.equal(data.SETS.find(s=>s.id==='swshp').cardCount,cards.length);
 for(const [n,original] of Object.entries(pairs)){
  const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible,c?.id);assert.equal(c.reprintOf,original);assert.deepEqual(mechanics(c),mechanics(data.cardById(original)),c.id);
  for(const row of [{id:c.id},{id:'library:swshp:'+c.number},{setId:'swshp',number:c.number}])assert.equal(data.projectOwnedCards([{...row,quantity:2}])[0]?.gameplayId,c.id);
  for(const x of [...(c.attacks||[]),...(c.abilities||[])])assert.deepEqual(fx.validateEffect(x.effect),[],c.id+' '+x.name);
 }
});

for(const side of ['player','opponent']){
 test(side+' promo Crisis Muscles doubles HP only at the opposing prize threshold',()=>{const {s,us,them}=scene(side,id(243));assert.equal(core.maxHp(s,side,us.active),150);them.prizes=them.prizes.slice(0,3);assert.equal(core.maxHp(s,side,us.active),300);us.active.abilitySuppressed={duration:'whileInPlay'};assert.equal(core.maxHp(s,side,us.active),150);});
 test(side+' promo Netherworld Gate preserves physical discard identity and places three counters',()=>{const {s,us}=scene(side,id(242));us.discard=[ref(id(241),'gengar')];act(s,side,a=>a.type==='abilityDiscard'&&a.cardId===id(241));const p=us.bench.find(p=>p.uid==='gengar');assert.equal(p.cardId,id(241));assert.equal(p.damage,30);assert.deepEqual(p.stack,[id(241)]);assert.equal(us.discard.length,0);});
 test(side+' promo Primal Turbo attaches two physical Special Energy to one selected target',()=>{const {s,us}=scene(side,id(272));us.deck=[ref('swsh12-169','guard'),ref('swsh9-151','double'),...us.deck];act(s,side,a=>a.type==='ability'&&a.cardId===id(272));act(s,side,a=>a.type==='effectChoice'&&a.choiceTarget==='bench');finish(s);assert.deepEqual(us.bench[0].specialEnergy.map(r=>r.uid).sort(),['double','guard']);assert.equal(us.active.specialEnergy.length,0);assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'&&a.cardId===id(272)));});
 test(side+' promo Raging Repeated Strike pays one Bench Energy and stops on choice',()=>{const {s,us,them}=scene(side,id(277));them.active=slot('swshp-SWSH267','neutral');us.active.energy={Grass:2,Colorless:1};us.bench[0].energy={Water:1};act(s,side,a=>a.type==='attack'&&a.attackIndex===1);act(s,side,a=>a.type==='effectChoice'&&a.choiceTarget==='bench'&&a.effectEnergyType==='Water');act(s,side,a=>a.type==='effectChoice'&&a.choiceSkip);finish(s);assert.equal(them.active.damage,150);assert.equal(us.bench[0].energy.Water,0);assert.equal(us.active.energy.Grass,2);});
 test(side+' promo Protective DNA stacks across Gallery and promo prints and protects only against VSTAR',()=>{const {s,us,them}=scene(side,id(267));them.active.cardId=id(268);assert.equal(fx.modifierAmount(s,side,us.active,'damageReduction',data.cardById),30);us.bench[0].cardId='swsh12pt5gg-GG45';assert.equal(fx.modifierAmount(s,side,us.active,'damageReduction',data.cardById),60);them.active.cardId='swshp-SWSH266';assert.equal(fx.modifierAmount(s,side,us.active,'damageReduction',data.cardById),0);});
}
