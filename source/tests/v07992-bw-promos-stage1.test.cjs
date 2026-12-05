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
const cards=data.CARDS.filter(c=>c.setId==='bwp'&&c.reprintOf&&!c.reprintOf.startsWith('bwp-'));
test('49 issued BW promos preserve original mechanics and independent identity',()=>{
 const set=data.SETS.find(s=>s.id==='bwp');assert.equal(set.complete,false);assert.equal(set.mixedOnly,true);assert.equal(set.printedTotal,99);assert.equal(cards.length,49);assert.ok(data.coverage().bwPromos.enabled>=49);
 assert.ok(!data.cardById(id(77))&&!data.cardById(id(78)));assert.equal(data.cardById(id(4)).number,'BW004');assert.equal(data.cardById(id(5)).number,'BW005');
 for(const c of cards){const original=data.cardById(c.reprintOf);assert.ok(c.battleEnabled&&c.deckEligible&&original?.battleEnabled,c.id);assert.notEqual(c.id,original.id);assert.notEqual(c.image,original.image);assert.equal(c.name,original.name);for(const key of ['attacks','abilities','effect','stage','hp','types','weakness','resistance','retreat','prizeCards','pokemonEX','teamPlasma','deckMeta'])assert.deepEqual(c[key],original[key],c.id+' '+key);for(const a of [...(c.attacks||[]),...(c.abilities||[]),...(c.effect?[c]:[])])assert.deepEqual(fx.validateEffect(a.effect),[],c.id);}
});
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' Dark Cloak grants free retreat to an Energy-bearing ally',()=>{const {s,us}=scene(side,'bw5-19');us.active.energy={Darkness:1};us.bench[0]=slot(id(46),'darkrai',0);assert.equal(core.retreatCost(s,side),0);us.bench[0]=slot('bw5-1','other',0);assert.ok(core.retreatCost(s,side)>0);});
 test(side+' Fight Song stacks and only boosts Dragon',()=>{const {s,us}=scene(side,id(47));us.bench=[slot(id(48),'alt1',0),slot('bw6-84','alt2',1)];assert.equal(fx.modifierAmount(s,side,us.active,'attackDamage',data.cardById),40);us.active=slot(id(45),'nonDragon');assert.equal(fx.modifierAmount(s,side,us.active,'attackDamage',data.cardById),0);});
 test(side+' Crystal Wall and Edge work on the alternate EX prints',()=>{const {s,us,them}=scene(side,id(62));us.active.tool=ref('bw7-139','wall');assert.equal(core.maxHp(s,side,us.active),300);us.active=slot(id(63),'white');them.active.weaknessOverride='Dragon';const before=fx.attackDamageWithState(s,side,us.active,foe,them.active,60,data.cardById);us.active.tool=ref('bw7-138','edge');assert.equal(fx.attackDamageWithState(s,side,us.active,foe,them.active,60,data.cardById),before+100);});
 test(side+' Rush In is unavailable Active and switches from bench',()=>{const {s,us}=scene(side,id(61));assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));const old=us.active;us.active=slot('bw5-19','active');us.bench[0]=old;old.benchSlot=0;act(s,side,a=>a.type==='ability'&&a.cardId===id(61));assert.equal(us.active.uid,old.uid);});
 test(side+' Inferno Fandango hides when no physical Fire Energy in hand',()=>{const {s}=scene(side,id(21));assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));});
 test(side+' Solar Revelation shields Energy bearer from attack effects',()=>{const {s,us,them}=scene(side,id(45));them.active.energy={Fire:1};them.bench[0]=slot(id(92),'espeon',0);const ctx={state:s,side,foeSide:foe,attacker:us.active,defender:them.active,cardById:data.cardById,isAttack:true,action:{}};fx.applyEffect({type:'status',target:'opponentActive',status:'poison'},ctx);assert.ok(!them.active.conditions.poison);them.bench=[];fx.applyEffect({type:'status',target:'opponentActive',status:'poison'},ctx);assert.ok(them.active.conditions.poison);});
 test(side+' Power Connect boosts other Plasma attackers but excludes Deoxys',()=>{function hit(n,aura){const {s,us,them}=scene(side,id(n));us.active.energy={Lightning:2,Psychic:2};us.bench[0]=slot(aura?id(82):'bw5-1','ally',0);const target=them.active;attack(s,side,0);return target.damage;}assert.equal(hit(81,true)-hit(81,false),10);assert.equal(hit(82,true),hit(82,false));});
}
