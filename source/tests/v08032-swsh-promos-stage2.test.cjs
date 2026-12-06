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



const pairs={"36":"swsh3-66","37":"swsh3-110","38":"swsh3-133","66":"swsh4-25","67":"swsh4-87","68":"swsh4-131","69":"swsh4-132","88":"swsh5-8","89":"swsh5-37","90":"swsh5-96","91":"swsh5-102","112":"swsh6-28","113":"swsh6-43","114":"swsh6-64","115":"swsh6-88","122":"swsh7-55","123":"swsh7-63","124":"swsh7-82","125":"swsh7-93","168":"swsh8-42","169":"swsh8-77","170":"swsh8-120","171":"swsh8-193","185":"swsh9-21","186":"swsh9-79","187":"swsh9-91","188":"swsh9-121","205":"swsh10-44","206":"swsh10-69","207":"swsh10-100","208":"swsh10-107"};
const id=n=>'swshp-SWSH'+String(n).padStart(3,'0');
const omitted=new Set(['id','setId','number','rarity','image','imageLarge','reprintOf']);
const mechanics=c=>Object.fromEntries(Object.entries(c).filter(([k])=>!omitted.has(k)));
test('Stage 2 prerelease reprints preserve mechanics, independent ownership, and complete coverage accounting',()=>{
 const coverage=data.coverage().swshPromos;assert.equal(coverage.total,307);assert.ok(coverage.enabled>=50);
 const cards=data.CARDS.filter(c=>c.setId==='swshp');assert.equal(cards.length,coverage.enabled);assert.equal(new Set(cards.map(c=>c.id)).size,cards.length);
 assert.equal(data.SETS.find(s=>s.id==='swshp').cardCount,cards.length);
 for(const [n,original] of Object.entries(pairs)){
  const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible,c?.id);assert.equal(c.reprintOf,original);assert.deepEqual(mechanics(c),mechanics(data.cardById(original)),c.id);
  for(const row of [{id:c.id},{id:'library:swshp:'+c.number},{setId:'swshp',number:c.number}])assert.equal(data.projectOwnedCards([{...row,quantity:2}])[0]?.gameplayId,c.id);
  for(const x of [...(c.attacks||[]),...(c.abilities||[])])assert.deepEqual(fx.validateEffect(x.effect),[],c.id+' '+x.name);
 }
});
for(const side of ['player','opponent']){
 test(side+' promo Crisis Power counts opposing prizes and respects suppression',()=>{const {s,us,them}=scene(side,id(112));const foe=side==='player'?'opponent':'player';them.prizesTaken=2;assert.equal(fx.swsh3ActiveDamageBonus(s,side,us.active,foe,them.active,data.cardById),60);assert.equal(fx.swsh3ActiveDamageBonus(s,side,us.active,foe,them.bench[0],data.cardById),0);us.active.abilitySuppressed={duration:'whileInPlay'};assert.equal(fx.swsh3ActiveDamageBonus(s,side,us.active,foe,them.active,data.cardById),0);});
 test(side+' promo Pitch a Pyukumuku shares once-per-turn limit with original',()=>{for(const first of [id(169),'swsh8-77']){const {s,us}=scene(side,id(169));us.hand=[ref(first,'first'),ref(first===id(169)?'swsh8-77':id(169),'second')];const top=us.deck[0].uid;act(s,side,x=>x.type==='swsh8Pitch'&&x.handIndex===0);assert.equal(us.deck.at(-1).uid,'first');assert.ok(us.hand.some(r=>r.uid===top));assert.ok(!core.legalActions(s,side).some(x=>x.type==='swsh8Pitch'));}});
 test(side+' promo Throwing Coach boosts Bench V/GX only and does not stack',()=>{const {s,us,them}=scene(side,'swsh6-50');const foe=side==='player'?'opponent':'player';us.bench=[slot(id(115),'promo',0),slot('swsh6-88','original',1)];them.bench[0]=slot('swsh6-20','v',0);assert.equal(fx.wideLensBenchMatchup(s,side,us.active,foe,them.bench[0],10,data.cardById),40);assert.equal(fx.wideLensBenchMatchup(s,side,us.active,foe,them.active,10,data.cardById),10);them.bench[0]=slot(id(88),'nonv',0);assert.equal(fx.wideLensBenchMatchup(s,side,us.active,foe,them.bench[0],10,data.cardById),10);});
}
