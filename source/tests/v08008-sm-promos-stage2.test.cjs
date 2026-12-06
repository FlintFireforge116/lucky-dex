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
const reprints={"26": "sm1-20", "27": "sm3-26", "32": "sm3-130", "33": "sm2-47", "35": "sm1-61", "36": "sm1-80", "37": "sm1-12", "38": "sm1-27", "39": "sm1-42", "42": "sm1-64", "46": "sm3-50", "47": "sm3-74", "48": "sm3-100", "49": "sm3-111", "50": "sm2-47", "52": "sm2-9", "53": "sm2-59", "54": "sm3-71", "55": "sm1-11"};
const native=[29,30,'30a',31,40,43,44,51];
const neutral=p=>{p.weaknessOverride='None';p.resistanceOverride='None';return p;};
test('stage 2 registers all 27 new prints and ownership without duplicating identity',()=>{
 const ids=[...Object.keys(reprints),...native].map(id);assert.equal(ids.length,27);assert.equal(new Set(ids).size,27);assert.ok(data.coverage().smPromos.enabled>=50);
 for(const key of ids){const c=data.cardById(key);assert.ok(c?.battleEnabled&&c.deckEligible&&c.image,key);assert.equal(c.rarity,'Promo');for(const a of [...c.attacks,...c.abilities||[]])assert.deepEqual(fx.validateEffect(a.effect),[],key);const own=data.projectOwnedCards([{id:key.toUpperCase(),quantity:2}]);assert.equal(own[0]?.gameplayId,key);assert.equal(own[0].quantity,2);}
 for(const [n,src] of Object.entries(reprints)){const c=data.cardById(id(n)),b=data.cardById(src);assert.equal(c.reprintOf,src);for(const key of ['attacks','abilities','hp','types','stage','evolvesFrom','retreat','weakness','resistance','deckMeta'])assert.deepEqual(c[key],b[key],c.id+' '+key);assert.notEqual(c.image,b.image);assert.equal(data.prizeValue(c),data.prizeValue(b));}
 for(const n of [30,'30a',31])assert.equal(data.cardById(id(n)).retreat,0);
 assert.equal(new Set([30,'30a',31].map(n=>data.cardById(id(n)).image)).size,3);
});
for(const side of ['player','opponent']){
 test(side+' Flying Flip hits every opposing Pokemon once',()=>{for(const n of [30,'30a',31]){const {s,us,them}=scene(side,id(n));us.active.energy={Lightning:2};neutral(them.active);for(const p of them.bench){p.weaknessOverride='Lightning';p.resistanceOverride='Lightning';}attack(s,side,0);assert.equal(them.active.damage,20);assert.deepEqual(them.bench.map(p=>p.damage),[20,20]);}});
 test(side+' Haunt places a counter without Weakness and Astonish returns a random card',()=>{let {s,us,them}=scene(side,id(29));us.active.energy={Psychic:1};them.active.weaknessOverride='Psychic';attack(s,side,0);assert.equal(them.active.damage,10);({s,us,them}=scene(side,id(29)));us.active.energy={Psychic:2};them.hand=[ref('sv1-30','astonish')];const len=them.deck.length;attack(s,side,1);assert.equal(them.hand.length,1);assert.equal(them.deck.length,len);assert.ok([...them.deck,...them.hand].some(r=>r.uid==='astonish'));assert.ok(s.log.some(e=>e.type==='revealHand'&&e.cards.includes('sv1-30')));});
 test(side+' Jangmo-o Iron Defense is coin-gated',()=>{const {s,us}=scene(side,id(40));us.active.energy={Fighting:1};flip(s,us,true);attack(s,side,0);assert.ok(s.log.some(e=>e.type==='coin'&&e.heads));});
 test(side+' Meowth Scratch requires no Energy; Nasty Plot searches only on heads',()=>{let {s,us,them}=scene(side,id(43));neutral(them.active);attack(s,side,0);assert.equal(them.active.damage,10);for(const heads of [false,true]){({s,us}=scene(side,id(51)));flip(s,us,heads);attack(s,side,0);assert.equal(us.hand.length,heads?1:0);}});
 test(side+' Togedemaru Nuzzle requires Lightning',()=>{const {s,us}=scene(side,id(44));assert.ok(!core.legalActions(s,side).some(a=>a.type==='attack'));us.active.energy={Lightning:1};flip(s,us,true);attack(s,side,0);assert.ok(s.log.some(e=>e.type==='coin'&&e.heads));});
 test(side+' Decidueye GX Hollow Hunt returns three discard cards',()=>{const {s,us}=scene(side,id(37));us.active.energy={Grass:1};us.discard=[ref('sm1-9','hunt1'),ref('sm1-10','hunt2'),ref('sm1-11','hunt3')];attack(s,side,1);assert.equal(us.discard.length,0);assert.equal(us.hand.length,3);assert.equal(us.gxAttackUsed,true);});
 test(side+' Tapu Bulu GX retains healing and GX allowance',()=>{const {s,us,them}=scene(side,id(32));us.active.energy={Grass:3};us.active.damage=50;neutral(them.active);attack(s,side,2);assert.equal(us.active.damage,0);assert.equal(us.gxAttackUsed,true);});
}
