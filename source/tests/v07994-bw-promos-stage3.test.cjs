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


const id=n=>'bwp-BW'+String(n).padStart(n===4||n===5?3:2,'0');
const nums=[33,34,35,41,42,49,52,54,55,57,60,65,68,69,70,71,72,73,79,80,85,86,98,99,101];
test('25 more issued prints retain their own artwork and valid effects',()=>{
 assert.equal(data.coverage().bwPromos.enabled,93);assert.equal(data.SETS.find(s=>s.id==='bwp').mixedOnly,true);
 for(const n of nums){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible,c?.id);assert.ok(c.image.includes(c.number),c.id);for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[],c.id);if(c.reprintOf){const orig=data.cardById(c.reprintOf);assert.notEqual(c.image,orig.image);assert.deepEqual(c.attacks,orig.attacks);assert.deepEqual(c.abilities,orig.abilities);}}
 for(const n of [57])assert.equal(data.cardById(id(n)).stage,'Stage 2');for(const n of [79,80,86])assert.equal(data.cardById(id(n)).teamPlasma,true);
});
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' Justified boosts Darkness only and only its bearer',()=>{for(const n of [70,71,72]){const {s,us,them}=scene(side,id(n));them.active=slot(id(73),'dark');assert.equal(fx.modifierAmount(s,side,us.active,'attackDamage',data.cardById),50);assert.equal(fx.modifierAmount(s,side,us.bench[0],'attackDamage',data.cardById),0);them.active=slot(id(35),'normal');assert.equal(fx.modifierAmount(s,side,us.active,'attackDamage',data.cardById),0);}});
 test(side+' Weak Barrier checks Psychic rather than any Energy',()=>{const {s,us,them}=scene(side,id(55));them.active=slot(id(68),'psychic');const hit=()=>fx.attackDamageWithState(s,foe,them.active,side,us.active,20,data.cardById);assert.equal(hit(),40);us.active.energy={Fire:1};assert.equal(hit(),40);us.active.energy={Psychic:1};assert.equal(hit(),20);});
 test(side+' Run Around switches and Nap heals',()=>{const {s,us}=scene(side,id(33));us.active.energy={Fighting:1};const old=us.active.uid;attack(s,side,0);assert.notEqual(us.active.uid,old);const q=scene(side,id(35));q.us.active.energy={Grass:1};q.us.active.damage=30;attack(q.s,side,0);assert.equal(q.us.active.damage,10);});
 test(side+' Random Spark respects Active weakness but not Bench weakness',()=>{for(const bench of [false,true]){const {s,us,them}=scene(side,id(34));us.active.energy={Lightning:3};them.active=slot(id(42),'weak');them.bench[0]=slot(id(42),'weakbench',0);const p=bench?them.bench[0]:them.active;act(s,side,x=>x.type==='attack'&&x.attackIndex===1&&x.target===(bench?'opponentBench':'opponentActive'));finish(s);assert.equal(p.damage,bench?40:80);}});
 test(side+' Swords Dance and Overdrive Smash boost only next-turn named attack',()=>{for(const [n,idx,name,base] of [[60,0,'Aqua Blade',0],[86,1,'Overdrive Smash',60]]){const {s,us,them}=scene(side,id(n));us.active.energy={Water:3,Grass:4};them.active.weaknessOverride='None';them.active.resistanceOverride='None';const p=them.active;attack(s,side,idx);assert.equal(p.damage,base);s.activeSide=side;s.turnNumber=10;s.phase='battle';attack(s,side,1);assert.equal(p.damage,base+120);}});
 test(side+' next-turn bonuses clear when the attacker leaves Active',()=>{for(const [n,idx] of [[60,0],[80,1],[86,1]]){const {s,us}=scene(side,id(n));us.active.energy={Water:3,Grass:4,Fire:2};const p=us.active;attack(s,side,idx);assert.ok(p.nextAttackBonuses?.length);fx.clearTemporaryEffects(s,p);assert.ok(!p.nextAttackBonuses?.length);}});
 test(side+' Lead searches only a Supporter',()=>{const {s,us}=scene(side,id(49));us.active.energy={Grass:1};us.deck=[ref('sv1-30','pk'),ref('sv1-189','support')];assert.equal(data.cardById('sv1-189').trainerType,'Supporter');attack(s,side,0);assert.equal(us.hand[0]?.cardId,'sv1-189');});
 test(side+' Intuition draws two only on accepted evolution',()=>{for(const skip of [false,true]){const {s,us}=scene(side,id(33));us.active.playedOnSideTurn=1;us.hand=[ref(id(85),'evo')];act(s,side,a=>a.type==='evolve'&&a.cardId===id(85));finish(s,cs=>cs.find(x=>x.choiceOption===(skip?1:0)));assert.equal(us.active.cardId,id(85));assert.equal(us.hand.length,skip?0:2);}});
 test(side+' Psyscan is Active-only and Psychic Exchange draws six',()=>{const {s,us,them}=scene(side,id(98));us.active.energy={Psychic:1};them.hand=[ref('sv1-30','secret')];act(s,side,a=>a.type==='ability'&&a.cardId===id(98));assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'&&a.cardId===id(98)));us.hand=[ref('sv1-30','h')];attack(s,side,0);assert.equal(us.hand.length,6);const q=scene(side,id(35));q.us.bench[0]=slot(id(98),'mew',0);assert.ok(!core.legalActions(q.s,side).some(a=>a.type==='ability'&&a.cardId===id(98)));});
 test(side+' Breaker Bazooka discards only Grass for both prints',()=>{for(const n of [99,101]){const {s,us,them}=scene(side,id(n));us.active.energy={Grass:3,Fire:2};them.active.weaknessOverride='None';them.active.resistanceOverride='None';const target=them.active;attack(s,side,1);assert.equal(target.damage,100);assert.equal(us.active.energy.Grass||0,0);assert.equal(us.active.energy.Fire,2);}});
 test(side+' Extrasensory compares hands and Plasma tags survive',()=>{for(const equal of [true,false]){const {s,us,them}=scene(side,id(79));us.active.energy={Fighting:2};them.active.weaknessOverride='None';them.active.resistanceOverride='None';if(!equal)us.hand=[ref('sv1-30','h')];const p=them.active;attack(s,side,0);assert.equal(p.damage,equal?50:20);}});
}
