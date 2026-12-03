'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-destined-rivals');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const rows=require('../scripts/sv10-stage8-rows.json');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N'};
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless'].includes(t));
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
test('stage 8 registers eight authentic prints with supported effects and distinct reprint art',()=>{
 assert.equal(pre.coverage().total,244);assert.ok(pre.coverage().registered>=136);assert.deepEqual(pre.coverage().disabled,[]);
 for(const p of rows){const c=pre.cardById(p.id);assert.ok(c?.battleEnabled,p.id);assert.equal(data.cardById(p.id),c);assert.equal(c.name,p.name);assert.equal(c.image,p.image);assert.equal(c.rarity,p.rarity);if(p.kind==='trainer'){assert.equal(c.text,p.rules[0]);assert.ok(fx.supportsEffect(c.effect));}else{assert.equal(c.hp,p.hp);assert.equal(c.evolvesFrom,p.evolvesFrom);for(const [i,a] of p.attacks.entries()){assert.equal(c.attacks[i].text,a.text);assert.equal(c.attacks[i].cost,a.cost.map(t=>codes[t]).join(''));assert.ok(fx.supportsEffect(c.attacks[i].effect));}}}
 for(const [a,b] of [[212,69],[214,101],[220,163]]){const x=pre.cardById('sv10-'+a),y=pre.cardById('sv10-'+b);assert.notEqual(x.image,y.image);assert.deepEqual(x.attacks,y.attacks);assert.deepEqual(x.effect,y.effect);}
});
for(const side of ['player','opponent']){
 test(side+' Abomasnow requires two Grass units, not two additional arbitrary Energy',()=>{for(const g of [0,1,2]){const {s,us,them}=scene(side,'sv10-60');us.active.energy={Water:4,Grass:g};const d=them.active;attack(s,side,1);assert.equal(d.damage,g===2?240:120);}});
 test(side+' Electivire Dual Bolt hits two distinct opposing Pokémon',()=>{const {s,us,them}=scene(side,'sv10-212');us.active.energy={Lightning:2};const targets=[them.active,...them.bench];attack(s,side,0);assert.deepEqual(targets.map(p=>p.damage).sort((a,b)=>a-b),[0,50,50]);assert.deepEqual(us.bench.map(p=>p.damage),[0,0]);});
 test(side+' Electivire High-Voltage Press requires five payable Energy units',()=>{for(const n of [3,4,5]){const {s,us,them}=scene(side,'sv10-69');us.active.energy={Lightning:n};const d=them.active;attack(s,side,1);assert.equal(d.damage,n===5?280:180);}});
 test(side+' Regirock selects zero, one or two recovered Fighting units without touching the fresh Zone',()=>{for(const n of [0,1,2]){const {s,us}=scene(side,'sv10-214');const a=us.active;a.energy={Fighting:1};us.energyDiscard={Fighting:3,Water:2};us.energySupply=['Fighting','Water'];attack(s,side,0,choices=>{const selected=choices.find(x=>x.type==='effectChoice'&&Number(x.choiceOption)===2-n);assert.ok(selected,JSON.stringify(choices));return selected;});assert.equal(a.energy.Fighting,1+n);assert.equal(us.energyDiscard.Fighting,3-n);assert.equal(us.energyDiscard.Water,2);assert.equal(us.energySupply.filter(x=>x==='Water').length,1);}});
 test(side+' Regirock recovery cannot create Energy when the discard is empty',()=>{const {s,us}=scene(side,'sv10-101');const a=us.active;a.energy={Fighting:1};us.energySupply=['Fighting'];attack(s,side,0);assert.equal(a.energy.Fighting,1);});
 test(side+' Giant Rock doubles only against Stage 2',()=>{for(const [id,amount] of [['sv10-104',280],['sv10-101',140]]){const {s,us,them}=scene(side,'sv10-101');us.active.energy={Fighting:4};them.active=slot(id,them.active.uid);const d=them.active;attack(s,side,1);assert.equal(d.damage,amount);}});
 test(side+' Love Impact checks the friendly Bench and accepts Rocket Nidoking ex',()=>{for(const where of ['none','enemy','friendly']){const {s,us,them}=scene(side,'sv10-116');us.active.energy={Darkness:1};if(where==='enemy')them.bench[0]=slot('sv10-119','enemy-king',0);if(where==='friendly')us.bench[0]=slot('sv10-119','friendly-king',0);const d=them.active;attack(s,side,0);assert.equal(d.damage,where==='friendly'?180:60);}});
 test(side+' Emcee Hype draws two or four based only on opposing prizes',()=>{for(const n of [4,3,1]){const {s,us,them}=scene(side,'sv10-60');them.prizes=Array.from({length:n},(_,i)=>ref('sv1-30','prize'+i));us.hand=[ref('sv10-220','hype')];const before=us.deck.length;act(s,side,a=>a.type==='trainer'&&a.cardId==='sv10-220');finish(s);assert.equal(us.hand.length,n<=3?4:2);assert.equal(before-us.deck.length,n<=3?4:2);}});
}
