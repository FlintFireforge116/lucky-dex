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



const pairs={"92":"swsh4-23","93":"swsh4-41","96":"swsh2-92","97":"swsh2-93","98":"swsh3-104","99":"swsh45-45","104":"swsh1-25","105":"swsh35-16","108":"swsh5-40","109":"swsh5-97","110":"swsh3-104","111":"swsh6-167","116":"swsh45-35","117":"swsh4-86","118":"swsh45-52","120":"swsh1-169","121":"swsh1-169","147":"swsh7-110","148":"swsh7-117","149":"swsh7-169","150":"swsh7-172","151":"swsh7-177","152":"swsh9-147","154":"swsh7-191","167":"swsh12tg-TG26","172":"swsh5-23","173":"swsh6-50","176":"swsh8-253","178":"swsh9-147","179":"swsh7-169","180":"swsh7-18","181":"swsh7-172","182":"swsh7-30","183":"swsh7-177","184":"swsh7-51","194":"swsh12pt5-13","195":"swsh12pt5-14","196":"swsh12pt5-38","197":"swsh12pt5gg-GG40","198":"swsh9-157","199":"swsh7-91","200":"swsh5-109","201":"swsh7-64","202":"swsh7-74","203":"swsh7-94","204":"swsh9-122"};
const id=n=>'swshp-SWSH'+String(n).padStart(3,'0');
const omitted=new Set(['id','setId','number','rarity','image','imageLarge','reprintOf']);
const mechanics=c=>Object.fromEntries(Object.entries(c).filter(([k])=>!omitted.has(k)));
test('Stage 5 reprints preserve mechanics, independent ownership, and complete coverage accounting',()=>{
 const coverage=data.coverage().swshPromos;assert.equal(coverage.total,307);assert.ok(coverage.enabled>=150);
 const cards=data.CARDS.filter(c=>c.setId==='swshp');assert.equal(cards.length,coverage.enabled);assert.equal(new Set(cards.map(c=>c.id)).size,cards.length);
 assert.equal(data.SETS.find(s=>s.id==='swshp').cardCount,cards.length);
 for(const [n,original] of Object.entries(pairs)){
  const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible,c?.id);assert.equal(c.reprintOf,original);assert.deepEqual(mechanics(c),mechanics(data.cardById(original)),c.id);
  for(const row of [{id:c.id},{id:'library:swshp:'+c.number},{setId:'swshp',number:c.number}])assert.equal(data.projectOwnedCards([{...row,quantity:2}])[0]?.gameplayId,c.id);
  for(const x of [...(c.attacks||[]),...(c.abilities||[])])assert.deepEqual(fx.validateEffect(x.effect),[],c.id+' '+x.name);
 }
});



for(const side of ['player','opponent']){
 test(side+' promo Emperor’s Eyes suppresses opposing non-Rule Box Basics in play only',()=>{const {s,us,them}=scene(side,id(108));const foe=side==='player'?'opponent':'player';them.active=slot('swsh1-148','basic');them.bench=[slot('swsh5-6','rulebox',0),slot('swsh5-37','evolved',1)];assert.equal(fx.abilitiesSuppressed(s,foe,them.active,data.cardById),true);assert.equal(fx.abilitiesSuppressed(s,foe,them.active,data.cardById,'hand'),false);assert.equal(fx.abilitiesSuppressed(s,foe,them.bench[0],data.cardById),false);assert.equal(fx.abilitiesSuppressed(s,foe,them.bench[1],data.cardById),false);us.active.abilitySuppressed=true;assert.equal(fx.abilitiesSuppressed(s,foe,them.active,data.cardById),false);});
 test(side+' promo Two-Faced grants both types only while unsuppressed',()=>{const {s,us}=scene(side,id(176));assert.deepEqual(fx.effectiveTypes(s,side,us.active,data.cardById).sort(),['Darkness','Psychic']);us.active.abilitySuppressed=true;assert.deepEqual(fx.effectiveTypes(s,side,us.active,data.cardById),data.cardById(id(176)).types);});
 test(side+' Dark Asset shares the once-per-turn restriction between original and promo prints',()=>{const {s,us}=scene(side,'swsh3-3');us.bench=[];us.hand=[ref(id(98),'crobat'),ref(id(110),'crobat2'),ref('swsh3-104','original')];act(s,side,a=>a.type==='bench'&&a.cardId===id(98));assert.equal(s.phase,'effectChoice');finish(s);assert.equal(us.hand.length,6);us.hand=us.hand.filter(r=>[id(110),'swsh3-104'].includes(r.cardId));act(s,side,a=>a.type==='bench'&&a.cardId==='swsh3-104');assert.notEqual(s.phase,'effectChoice');act(s,side,a=>a.type==='bench'&&a.cardId===id(110));assert.notEqual(s.phase,'effectChoice');assert.equal(us.hand.length,0);});
 test(side+' promo Zen Shot requires a Pokémon V target and damages only that target',()=>{const {s,us,them}=scene(side,id(201));us.active.energy={Psychic:1};them.active=slot('swsh7-55','not-v');them.bench=[slot('swsh7-55','not-v-bench',0),slot('swsh7-55','not-v2',1)];assert.ok(!core.legalActions(s,side).some(a=>a.type==='attack'&&a.attackIndex===0));them.bench[0]=slot('swsh7-28','v-target',0);const legal=core.legalActions(s,side).filter(a=>a.type==='attack'&&a.attackIndex===0);assert.ok(legal.length);assert.ok(legal.every(a=>a.target==='opponentBench'&&a.benchIndex===0));attack(s,side,0);assert.equal(them.bench[0].damage,60);assert.equal(them.active.damage,0);assert.equal(them.bench[1].damage,0);});
 test(side+' promo Ivy Star switches the selected enemy and consumes VSTAR power',()=>{const {s,us,them}=scene(side,id(195));const uid=them.bench[0].uid;act(s,side,a=>a.type==='ability'&&a.cardId===id(195));finish(s);assert.equal(them.active.uid,uid);assert.equal(us.vstarPowerUsed,true);assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'&&a.cardId===id(195)));});
}
