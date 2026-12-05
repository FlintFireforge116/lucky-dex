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

const nums=[12,13,14,15,16,17,18,19,20,21,24,25,40];
test('Nintendo promos has all 36 Pokémon with separate ownership, four Trainers still outstanding',()=>{assert.ok(data.coverage().nintendoPromos.enabled>=36);for(const n of nums){const c=data.cardById('np-'+n);assert.ok(c.battleEnabled&&c.deckEligible&&c.kind==='pokemon');assert.equal(data.projectOwnedCards([{setId:'np',number:String(n),quantity:1}])[0].gameplayId,c.id);for(const a of c.attacks)for(const t of Object.keys(codes))if(t!=='Colorless'&&a.cost.includes(codes[t]))assert.ok(c.deckMeta.energyTypes.includes(t),c.id+' '+t);}});
test('two reprints preserve stats and printed attacks',()=>{for(const [n,id] of [[12,'ex4-43'],[13,'ex4-42']]){const c=data.cardById('np-'+n),o=data.cardById(id);assert.equal(c.reprintOf,id);for(const k of ['name','hp','retreat','types','weakness','resistance','stage'])assert.deepEqual(c[k],o[k]);assert.deepEqual(c.attacks.map(({effect,...a})=>a),o.attacks.map(({effect,...a})=>a));}});
for(const side of ['player','opponent']){
 test(side+' movie Latias and Latios use typed costs and coin-dependent status',()=>{for(const [id,energy,damage,status] of [['np-14',{Fire:1,Water:1},20,'burn'],['np-15',{Water:1,Psychic:1,Lightning:1},30,'paralysis']])for(const heads of [true,false]){const {s,us,them}=scene(side,id);us.active.energy=energy;const target=them.active;flip(s,us,heads);attack(s,side,1);assert.ok(s.log.some(e=>e.type==='status'&&e.status===status)===heads);assert.ok(target.damage>=damage);}});
 test(side+' Treecko heals only on heads',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,'np-16');us.active.energy={Grass:1};us.active.damage=20;const a=us.active;flip(s,us,heads);attack(s,side,1);assert.equal(a.damage,heads?10:20);}});
 test(side+' Torchic Ember discards Fire rather than the Colorless payment',()=>{const {s,us,them}=scene(side,'np-17');us.active.energy={Fire:1,Water:1};const a=us.active,target=them.active;attack(s,side,0);assert.equal(a.energy.Fire||0,0);assert.equal(a.energy.Water,1);assert.equal(target.damage,30);});
 test(side+' Mudkip Whirlpool removes Energy on heads only',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,'np-18');us.active.energy={Water:2};them.active.energy={Grass:2};const t=them.active;flip(s,us,heads);attack(s,side,1);assert.equal(t.energy.Grass,heads?1:2);}});
 test(side+' Whismur confusion is coin-gated',()=>{for(const heads of [true,false]){const {s,us}=scene(side,'np-19');us.active.energy={Fire:1};flip(s,us,heads);attack(s,side,0);assert.equal(s.log.some(e=>e.type==='status'&&e.status==='confusion'),heads);}});
 test(side+' Ludicolo Rain Dish heals Active and Bench in checkup',()=>{const {s,us}=scene(side,'np-20');us.active.damage=30;us.bench[0]=slot('np-20',side+'ludi',0);us.bench[0].damage=20;const a=us.active,b=us.bench[0];act(s,side,x=>x.type==='endTurn');assert.equal(a.damage,20);assert.equal(b.damage,10);});
 test(side+' Jirachi Third Eye pays one Energy and draws three',()=>{const {s,us}=scene(side,'np-21');us.active.energy={Water:1};const a=us.active;attack(s,side,0);assert.equal(a.energy.Water||0,0);assert.equal(us.hand.length,3);});
 test(side+' Psywave counts attached Energy units for Jirachi and Mew',()=>{for(const id of ['np-21','np-40']){const {s,us,them}=scene(side,id);us.active.energy={Psychic:1};them.active.energy={Water:2,Fire:1};const t=them.active;attack(s,side,id==='np-21'?1:0);assert.equal(t.damage,30);}});
 test(side+' Chimecho Resonate is selected by defender',()=>{const {s,us,them}=scene(side,'np-24');us.active.energy={Water:1};const b=them.bench[1];act(s,side,x=>x.type==='attack'&&x.attackIndex===0);assert.equal(s.choiceSide,side==='player'?'opponent':'player');finish(s,cs=>cs.find(x=>x.choiceBenchIndex===1));assert.equal(them.active.uid,b.uid);});
 test(side+' Chimecho Healing Sound heals and sleeps',()=>{const {s,us}=scene(side,'np-24');us.active.energy={Water:2};us.active.damage=40;const a=us.active;attack(s,side,1);assert.equal(a.damage,10);assert.ok(s.log.some(e=>e.type==='status'&&e.status==='sleep'));});
 test(side+' Flygon Dragonbreath does nothing on tails',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,'np-25');us.active.energy={Grass:1,Lightning:1,Fire:2};const t=them.active;flip(s,us,heads);attack(s,side,1);assert.equal(t.damage,heads?80:0);assert.equal(s.log.some(e=>e.type==='status'&&e.status==='paralysis'),heads);}});
 test(side+' Mew Devolution Beam chooses either board only on heads',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,'np-40');us.active.energy={Psychic:1};them.bench[0]=slot('sv1-32',side+'evo',0);them.bench[0].stack=['sv1-30','sv1-32'];const t=them.bench[0];flip(s,us,heads);attack(s,side,1);assert.equal(t.cardId,heads?'sv1-30':'sv1-32');assert.equal(them.hand.some(x=>x.cardId==='sv1-32'),heads);}});
 test(side+' Meowth Plunder removes attached Trainers before calculating damage',()=>{const {s,us,them}=scene(side,'np-13');us.active.energy={Water:1};const target=them.active;const tool=data.CARDS.find(c=>c.name==='Rock Chestplate'&&c.kind==='trainer');assert.ok(tool);target.tool=ref(tool.id,'tool');attack(s,side,0);assert.equal(target.tool,null);assert.equal(target.damage,10);assert.ok(them.discard.some(x=>x.uid==='tool'));});
}
