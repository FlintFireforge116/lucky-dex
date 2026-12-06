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


const id=n=>'smp-SM'+String(n).padStart(2,'0');
const included=Array.from({length:24},(_,i)=>i+1).filter(n=>n!==5);
const neutral=p=>{p.weaknessOverride='None';p.resistanceOverride='None';return p;};
test('23 source-checked SM promos, unique identity, valid effects and promo ownership',()=>{
 assert.ok(data.coverage().smPromos.enabled>=23);assert.equal(data.coverage().smPromos.total,251);
 assert.ok(data.SETS.some(s=>s.id==='smp'&&s.mixedOnly));assert.ok(builder.SET_IDS.includes('smp'));assert.ok(picker.rows.some(r=>r[0]==='smp'));
 for(const n of included){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible&&c.image&&c.rarity==='Promo',id(n));for(const a of [...c.attacks,...c.abilities||[]])assert.deepEqual(fx.validateEffect(a.effect),[],id(n));const owned=data.projectOwnedCards([{id:'SMP-SM'+String(n).padStart(2,'0'),quantity:2}]);assert.equal(owned.length,1);assert.equal(owned[0].gameplayId,id(n));assert.equal(owned[0].quantity,2);}
 assert.ok(data.cardById(id(5))?.battleEnabled,'Snorlax-GX enabled in Stage 16');assert.equal(data.projectOwnedCards([{setId:'SMP',number:'SM04',quantity:3}])[0].quantity,3);
});
test('reprint mechanics are inherited but collector ID and art are distinct',()=>{for(const [n,source] of [[9,'sm1-53'],[10,'sm1-17'],[12,'sm1-73'],[13,'sm1-113'],[14,'sm3-136'],[16,'sm1-89'],[17,'sm1-66'],[18,'sm2-20'],[19,'sm2-56'],[20,'sm2-76'],[21,'sm2-97'],[22,'sm1-9'],[24,'sm1-39']]){const a=data.cardById(id(n)),b=data.cardById(source);assert.equal(a.reprintOf,source);assert.deepEqual(a.attacks,b.attacks);assert.deepEqual(a.abilities,b.abilities);assert.notEqual(a.image,b.image);assert.equal(data.prizeValue(a),data.prizeValue(b));}});
for(const side of ['player','opponent']){
 test(side+' Rowlet rolls exactly three coins and deals damage per heads',()=>{const {s,us,them}=scene(side,id(1));us.active.energy={Grass:1};neutral(them.active);flip(s,us,true);attack(s,side,0);const roll=s.log.find(x=>x.type==='coin'&&x.coins===3);assert.ok(roll);assert.equal(them.active.damage,roll.heads*10);});
 test(side+' Popplio inflicts sleep without attack damage',()=>{const {s,us,them}=scene(side,id(3));us.active.energy={Water:1};attack(s,side,0);assert.equal(them.active.damage,0);assert.ok(them.active.conditions.sleep||s.log.some(e=>JSON.stringify(e).includes('sleep')));});
 test(side+' Pikachu Thunder Wave is coin gated and Electro Ball retains its cost',()=>{const {s,us,them}=scene(side,id(4));us.active.energy={Lightning:1};assert.ok(!core.legalActions(s,side).some(a=>a.type==='attack'&&a.attackIndex===1));flip(s,us,true);attack(s,side,0);assert.equal(them.active.damage,0);assert.ok(s.log.some(e=>e.type==='coin'&&e.heads));});
 test(side+' Pikipek Nosedive damages the opponent and itself',()=>{const {s,us,them}=scene(side,id(7));us.active.energy={Water:2};neutral(them.active);attack(s,side,0);assert.equal(them.active.damage,40);assert.equal(us.active.damage,20);});
 test(side+' Litten Collect draws exactly one',()=>{const {s,us}=scene(side,id(8));us.active.energy={Fire:1};const before=us.deck.length;attack(s,side,0);assert.equal(us.hand.length,1);assert.equal(us.deck.length,before-1);});
 test(side+' Sol Burst-GX attaches actual searchable Energy and uses GX allowance',()=>{const {s,us}=scene(side,'smp-SM16');us.active.energy={Metal:1};us.deck.unshift(ref('base1-102','water'));attack(s,side,1);assert.equal(us.deck.some(r=>r.uid==='water'),false);assert.equal(us.gxAttackUsed,true);assert.equal([us.active,...us.bench].reduce((n,p)=>n+(p.energy.Water||0),0),1);});
 test(side+' Oranguru Instruct draws only to three',()=>{const {s,us}=scene(side,id(13));us.hand=[ref('sv1-30','one')];act(s,side,a=>a.type==='ability');finish(s);assert.equal(us.hand.length,3);});
}
