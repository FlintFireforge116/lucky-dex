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


const map={"DP01": "dp1-103", "DP02": "dp1-76", "DP03": "dp1-93", "DP04": "dp1-35", "DP05": "np-26", "DP06": "dp1-73", "DP07": "dp2-43", "DP08": "dp2-63", "DP09": "dp1-122", "DP10": "dp1-121", "DP11": "dp1-120", "DP12": "dp2-122", "DP13": "dp1-72", "DP14": "dp1-74", "DP15": "dp1-98", "DP16": "dp2-94", "DP17": "dp4-105", "DP18": "dp4-106", "DP19": "dp4-104", "DP20": "dp2-12", "DP21": "dp2-15", "DP22": "dp1-90", "DP23": "dp1-83", "DP25": "np-26", "DP28": "dp6-144", "DP29": "dp6-145", "DP30": "dp7-100", "DP31": "dp7-97", "DP34": "dp1-24", "DP37": "dp4-105", "DP45": "pl3-143", "DP46": "pl3-145", "DP47": "pl3-146", "DP48": "np-26", "DP53": "pl4-94", "DP54": "pl4-82", "DP55": "pl4-91", "DP56": "pl4-95"};

for(const [number,id] of Object.entries(map))test(number+' preserves original mechanics and separate ownership',()=>{
 const c=data.cardById('dpp-'+number),o=data.cardById(id);assert.ok(c?.battleEnabled&&c.deckEligible!==false);assert.equal(c.reprintOf,id);assert.equal(c.number,number);
 for(const k of ['name','kind','hp','retreat','types','weakness','resistance','stage','evolvesFrom','attacks','abilities','prizeCards','isLevelX','levelUpFrom','isPokemonSP','trainerType','effect'])assert.deepEqual(JSON.stringify(c[k]),JSON.stringify(o[k]),k);
 assert.equal(c.image,'https://images.pokemontcg.io/dpp/'+number+'.png');
 assert.deepEqual(data.projectOwnedCards([{id:'library:dpp:'+number.toLowerCase(),quantity:2},{setId:'dpp',number:number+'/56',quantity:1}]).map(x=>[x.gameplayId,x.quantity]),[[c.id,3]]);
 for(const a of c.attacks||[])for(const t of types)if(a.cost.includes(codes[t]))assert.ok(c.deckMeta.energyTypes.includes(t),t);
});
test('DP promos are mixed-only, with unimplemented cards gated',()=>{const set=data.SETS.find(x=>x.id==='dpp');assert.equal(set.complete,data.coverage().dpPromos.enabled===56);assert.equal(set.mixedOnly,true);assert.equal(set.printedTotal,56);assert.ok(data.coverage().dpPromos.enabled>=Object.keys(map).length);assert.equal(data.CARDS.filter(c=>c.setId==='dpp').length,data.coverage().dpPromos.enabled);const builder=require('../app/src/main/assets/tcg-classic-deck-builder'),cpu=require('../app/src/main/assets/tcg-classic-opponents');assert.ok(builder.SET_IDS.includes('dpp'));assert.ok(cpu.SETS.includes('dpp'));assert.equal(builder.buildDeck([],{sets:['dpp']}).ok,false);assert.equal(cpu.generate({sets:['dpp']}).ok,false);});
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' DP28 Psybarrier protects against unevolved but not evolved attacker',()=>{const {s,us,them}=scene(side,'dpp-DP28');them.active=slot('dp6-117','basic');assert.equal(fx.attackIsPrevented(s,side,us.active,them.active,data.cardById)?.reason,'Psybarrier');them.active=slot('dp1-6','evolved');assert.notEqual(fx.attackIsPrevented(s,side,us.active,them.active,data.cardById)?.reason,'Psybarrier');});
 test(side+' DP19 Dark Shadow adds 10 per basic Darkness without stacking',()=>{const {s,us,them}=scene(side,'dp4-3');us.active.energy={Darkness:2};them.active=slot('dp4-61','defender');const damage=()=>fx.attackDamageWithState(s,side,us.active,foe,them.active,50,data.cardById);const a=damage();us.bench[0]=slot('dpp-DP19','lvx1',0);us.bench[1]=slot('dp4-104','lvx2',1);assert.equal(damage()-a,20);});
 for(const id of ['dpp-DP53','dpp-DP56'])test(side+' '+id+' Multitype inherits prior Arceus type',()=>{const {s,us}=scene(side,id);us.active.stack=['pl4-AR3',id];assert.deepEqual(fx.effectiveTypes(s,side,us.active,data.cardById),['Fire']);});
 test(side+' DP12 Lucario offers Stance on actual level-up',()=>{const {s,us}=scene(side,'dp1-6');us.active.stack=['dp1-86','dp1-6'];us.active.playedOnSideTurn=1;us.hand=[ref('dpp-DP12','level')];act(s,side,a=>a.cardId==='dpp-DP12'&&a.type==='evolve');assert.equal(s.phase,'effectChoice');finish(s,cs=>cs.find(x=>x.choiceLabel==='Use Stance to prevent the next attack'));assert.equal(us.active.cardId,'dpp-DP12');assert.ok(us.active.attackGuard?.preventEffects);});
 test(side+' DP55 Ultimate Zone allows repeat transfers',()=>{const {s,us}=scene(side,'pl4-AR3');s.stadium={...ref('dpp-DP55','zone'),ownerSide:side};us.bench[0].energy={Fire:2};for(let i=0;i<2;i++){act(s,side,a=>a.type==='stadiumAction');finish(s,cs=>cs.find(x=>x.choiceLabel?.includes('Fire')));}assert.equal(us.active.energy.Fire,2);assert.equal(us.bench[0].energy.Fire,0);});
 test(side+' DP46 Dragon Rush cooldown applies to reprint',()=>{const {s,us}=scene(side,'dpp-DP46');us.active.energy={Water:3};us.active.pl3DragonRushUsedTurn=s.turnNumber-2;assert.ok(!core.legalActions(s,side).some(a=>a.type==='attack'&&a.attackIndex===0));us.active.pl3DragonRushUsedTurn=s.turnNumber-4;assert.ok(core.legalActions(s,side).some(a=>a.type==='attack'&&a.attackIndex===0));});
 for(const number of ['DP05','DP25','DP48'])test(side+' '+number+' Tropical Wind coin effects apply to both actives',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,'sv10-104');us.active.damage=30;them.active.damage=40;flip(s,us,heads);us.hand=[ref('dpp-'+number,'wind')];act(s,side,a=>a.type==='trainer'&&a.cardId==='dpp-'+number);finish(s);assert.equal(us.active.damage,heads?10:30);assert.equal(them.active.damage,heads?20:40);assert.equal(!!us.active.conditions.sleep,!heads);assert.equal(!!them.active.conditions.sleep,!heads);}});
}
for(const side of ['player','opponent']){
 test(side+' DP53 Omniscient borrows other Arceus attacks',()=>{const {s,us}=scene(side,'dpp-DP53');us.active.stack=['pl4-AR3','dpp-DP53'];us.active.energy={Lightning:5,Fire:5,Water:5,Grass:5,Metal:5,Psychic:5,Fighting:5,Darkness:5};us.bench[0]=slot('pl4-AR6','other-arceus',0);assert.ok(core.legalActions(s,side).some(x=>x.type==='attack'&&x.attackCardId==='pl4-AR6'));});
 test(side+' DP31 Heat Wave restores same-turn Fire attack Energy',()=>{const {s,us}=scene(side,'dp7-22');us.active.energy={Fire:3};us.bench[0]=slot('dpp-DP31','heatran',0);act(s,side,x=>x.type==='attack'&&x.attackIndex===1);assert.ok(us.energyDiscard.Fire>=2);assert.equal(s.phase,'effectChoice');finish(s,cs=>cs.find(x=>x.choiceLabel?.includes('Reattach Energy'))||cs.find(x=>x.choiceLabel?.includes('Fire Basic Energy')));assert.equal(us.active.energy.Fire,3);});
}
