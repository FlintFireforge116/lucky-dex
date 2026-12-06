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



const pairs={"209":"swsh8-106","213":"swsh10-78","219":"swsh8-103","220":"swsh10-19","221":"swsh10-23","222":"swsh10-41","224":"pgo-47","225":"pgo-5","226":"pgo-70","227":"pgo-64","228":"pgo-65","235":"pgo-49","236":"pgo-50","237":"swsh10-53","238":"swsh10-83","239":"swsh10-101","245":"swsh8-165","248":"swsh10-87","249":"swsh10-196","250":"swsh9-40","251":"swsh9-132","253":"swsh10-39","254":"swsh10-40","255":"swsh10-113","256":"swsh10-114","258":"swsh11-181","259":"swsh11-130","260":"swsh9-17","261":"swsh3-20","262":"swsh9-18","263":"swsh12pt5-53","264":"swsh12pt5-54","265":"swsh12pt5-55","274":"swsh10-76","276":"swsh10-56","280":"swsh12-57","281":"swsh12-135","282":"swsh7-63","283":"swsh7-82","284":"swsh7-93","294":"swsh11-172","295":"swsh10-164","297":"swsh11-146","298":"swsh11-147","306":"swsh9-122","307":"swsh9-123"};
const id=n=>'swshp-SWSH'+String(n).padStart(3,'0');
const omitted=new Set(['id','setId','number','rarity','image','imageLarge','reprintOf']);
const mechanics=c=>Object.fromEntries(Object.entries(c).filter(([k])=>!omitted.has(k)));
test('Stage 6 reprints preserve mechanics, independent ownership, and complete coverage accounting',()=>{
 const coverage=data.coverage().swshPromos;assert.equal(coverage.total,304);assert.ok(coverage.enabled>=196);
 const cards=data.CARDS.filter(c=>c.setId==='swshp');assert.equal(cards.length,coverage.enabled);assert.equal(new Set(cards.map(c=>c.id)).size,cards.length);
 assert.equal(data.SETS.find(s=>s.id==='swshp').cardCount,cards.length);
 for(const [n,original] of Object.entries(pairs)){
  const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible,c?.id);assert.equal(c.reprintOf,original);assert.deepEqual(mechanics(c),mechanics(data.cardById(original)),c.id);
  for(const row of [{id:c.id},{id:'library:swshp:'+c.number},{setId:'swshp',number:c.number}])assert.equal(data.projectOwnedCards([{...row,quantity:2}])[0]?.gameplayId,c.id);
  if(c.effect)assert.deepEqual(fx.validateEffect(c.effect),[],c.id);
  for(const x of [...(c.attacks||[]),...(c.abilities||[])])assert.deepEqual(fx.validateEffect(x.effect),[],c.id+' '+x.name);
 }
});



for(const side of ['player','opponent']){
 test(side+' promo Luminous Sign searches a Supporter on benching from hand',()=>{const {s,us}=scene(side,id(250));us.bench=[];us.deck=[ref('swsh9-130','supporter'),ref('swsh9-1','mon')];us.hand=[ref(id(250),'lumi')];act(s,side,a=>a.type==='bench'&&a.cardId===id(250));finish(s);assert.ok(us.hand.some(r=>r.uid==='supporter'));assert.ok(!us.hand.some(r=>r.uid==='mon'));});
 test(side+' promo Starbirth searches two cards and consumes VSTAR allowance',()=>{const {s,us,them}=scene(side,id(307));us.deck=[ref('swsh9-130','supporter'),ref('swsh9-1','mon'),ref('swsh9-132','boss')];act(s,side,a=>a.type==='ability');finish(s);assert.equal(us.hand.length,2);assert.equal(us.vstarPowerUsed,true);assert.ok(!them.vstarPowerUsed);assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));});
 test(side+' promo Star Portal attaches Water only to Water Pokémon',()=>{const {s,us}=scene(side,id(254));us.bench=[slot('swsh10-35','water',0),slot('swsh10-99','dark',1)];us.energyDiscard={Water:3,Fire:2};act(s,side,a=>a.type==='ability');finish(s);assert.equal((us.active.energy.Water||0)+(us.bench[0].energy.Water||0),3);assert.equal(us.bench[1].energy.Water||0,0);assert.equal(us.energyDiscard.Fire,2);assert.equal(us.vstarPowerUsed,true);});
 test(side+' promo Draconic Star uses only top twelve Water or Lightning and consumes VSTAR power',()=>{const {s,us}=scene(side,id(236));us.active.energy={Fire:1};us.deck=[ref('base1-102','water'),ref('base1-100','lightning'),ref('base1-98','fire'),...Array.from({length:9},(_,i)=>ref('pgo-1','filler'+i)),ref('base1-102','outside')];attack(s,side,1);assert.equal([us.active,...us.bench].reduce((n,p)=>n+Number(p.energy.Water||0)+Number(p.energy.Lightning||0),0),2);assert.ok(us.deck.some(x=>x.uid==='outside'));assert.ok(us.deck.some(x=>x.uid==='fire'));assert.ok(us.vstarPowerUsed);});
}
