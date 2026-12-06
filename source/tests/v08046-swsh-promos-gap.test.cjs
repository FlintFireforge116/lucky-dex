'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const builder=require('../app/src/main/assets/tcg-classic-deck-builder');
const picker=require('../app/src/main/assets/tcg-classic-set-picker');
const opponent=require('../app/src/main/assets/tcg-classic-opponents');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N',Fairy:'Y'};
const types=['Psychic','Lightning','Water','Fire','Metal','Fighting'];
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



const pairs={'swshp-SWSH299':'swsh10-170','swshp-SWSH300':'swsh12-65','swshp-SWSH301':'swsh12-138'};
const omitted=new Set(['id','setId','number','rarity','image','imageLarge','reprintOf']);
const mechanics=c=>Object.fromEntries(Object.entries(c).filter(([k])=>!omitted.has(k)));
test('all 307 numbered prints exist with distinct ownership, verified reprint mechanics and correct coverage',()=>{
 const cards=data.CARDS.filter(c=>c.setId==='swshp');assert.equal(cards.length,307);assert.equal(new Set(cards.map(c=>c.id)).size,307);assert.deepEqual(data.coverage().swshPromos,{total:307,enabled:307});
 assert.equal(data.SETS.find(s=>s.id==='swshp').complete,true);
 for(let n=1;n<=307;n++)assert.ok(data.cardById('swshp-SWSH'+String(n).padStart(3,'0'))?.battleEnabled,n);
 for(const [id,original] of Object.entries(pairs)){const c=data.cardById(id);assert.equal(c.reprintOf,original);assert.deepEqual(mechanics(c),mechanics(data.cardById(original)));assert.equal(data.prizeValue(c),2);assert.ok(c.deckEligible);assert.equal(data.projectOwnedCards([{id:'library:swshp:'+c.number,quantity:2}])[0]?.gameplayId,id);for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[]);}
});
test('three extra reprints retain manual and restricted availability while broad Expert pool stays stable',()=>{const rows=Object.keys(pairs).map(gameplayId=>({gameplayId,quantity:4}));assert.deepEqual(opponent.expertPoolRows(rows,true),[]);assert.equal(opponent.expertPoolRows(rows,false),rows);for(const id of Object.keys(pairs))assert.ok(builder.allowedInSetPool(data.cardById(id),['swshp','swsh12']));});
for(const side of ['player','opponent']){
 test(side+' promo Wish Connector triggers when a friendly Basic V is knocked out',()=>{const {s,us,them}=scene(side,'swsh10-4');us.active.energy={Grass:2};them.active=slot('swsh10-1','victim');them.active.damage=200;them.active.energy={Water:2};them.bench=[slot('swshp-SWSH299','jirachi',0),slot('sv10-104','receiver',1)];act(s,side,a=>a.type==='attack'&&a.attackIndex===0);assert.equal(s.phase,'effectChoice');assert.equal(s.pendingChoice.effect.rule,'swsh10WishConnector');const receiver=them.bench[1];finish(s,choices=>choices.find(a=>a.choiceOption===1));assert.equal(receiver.energy.Water,1);assert.equal(them.energyDiscard.Water,1);});
 test(side+' promo Victory Symbol wins with precisely one Prize remaining',()=>{for(const n of [1,2]){const {s,us}=scene(side,'swshp-SWSH300');us.active.energy={Psychic:3};us.prizes=Array.from({length:n},(_,i)=>ref('sv1-30','prize'+i));attack(s,side,1);assert.equal(s.phase==='finished',n===1);if(n===1)assert.equal(s.winner,side);}});
 test(side+' promo Lugia V discards a hand card and draws three',()=>{const {s,us}=scene(side,'swshp-SWSH301');us.active.energy={Psychic:1};us.hand=[ref('sv1-30','payment')];attack(s,side,0);assert.equal(us.hand.length,3);assert.ok(us.discard.some(x=>x.uid==='payment'));});
 test(side+' promo Lugia V can discard or retain Stadium',()=>{for(const discard of [true,false]){const {s,us}=scene(side,'swshp-SWSH301');us.active.energy={Psychic:4};s.stadium={cardId:'swsh9-137',ownerSide:side,uid:'stadium'};attack(s,side,1,choices=>choices.find(a=>a.choiceOption===(discard?0:1)));assert.equal(!!s.stadium,!discard);}});
}
