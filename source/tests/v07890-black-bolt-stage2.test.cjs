'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-black-bolt');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const rows=require('../data/classic/zsv10pt5-print-compact.json');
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
function play(s,side,us,id){us.hand=[ref(id,'trainer')];act(s,side,a=>a.type==='trainer'&&a.cardId===id);finish(s);}
const slotId=(n,uid,b)=>slot('zsv10pt5-'+n,uid,b);
const ids=[8,15,19,20,21,24,27,34,36,38,39,46,49,50,52,53,56,66,67,70,93,99,103,104,105,108,111,117,119,127,128,130,131,134,144,147,158,160,161,166,168,169,172];
test('43 new prints match canonical upstream metadata and are enabled',()=>{
 const batch=rows.filter(c=>ids.includes(Number(c.number)));assert.equal(batch.length,43);assert.ok(pre.coverage().registered>=142);assert.equal(batch.filter(p=>pre.cardById(p.id)?.battleEnabled).length,43);
 const canon=batch.map(c=>[c.id,c.number,c.name,c.rarity,c.image,c.imageLarge,c.subtypes,+c.hp||null,c.types||[],c.evolvesFrom||null,c.retreat||0,c.weakness||null,c.weaknessValue||null,c.resistance||null,c.resistanceValue||null,c.attacks?.map(a=>[a.name,a.cost,a.damage,a.text])||[],c.abilities?.map(a=>[a.name,a.text,a.type])||[],c.kind==='trainer'?c.rules:[]]);
 const str=JSON.stringify(canon);let h=2166136261;for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619)>>>0;assert.equal(h.toString(16).padStart(8,'0'),'b6b4e37d');
 for(const p of batch){const c=data.cardById(p.id);assert.ok(c.battleEnabled);assert.equal(c.hp,p.hp);assert.equal(c.evolvesFrom,p.evolvesFrom);assert.equal(c.retreat,p.retreat);assert.equal(c.rarity,p.rarity);for(const [i,a] of p.attacks.entries()){assert.equal(c.attacks[i].text,a.text);assert.equal(c.attacks[i].cost,a.cost.map(t=>codes[t]).join(''));assert.ok(fx.supportsEffect(c.attacks[i].effect));}for(const [i,a] of p.abilities.entries()){assert.equal(c.abilities[i].text,a.text);assert.ok(fx.supportsEffect(c.abilities[i].effect));}}
 for(const n of [158,166,172])assert.deepEqual(pre.cardById('zsv10pt5-'+n).attacks,pre.cardById('zsv10pt5-34').attacks);
});
for(const side of ['player','opponent']){
 test(side+' Round counts own matching attacks, including other prints',()=>{const {s,us,them}=scene(side,'zsv10pt5-21');us.active.energy={Water:3};us.bench=[slotId(103,'r1',0),slotId(104,'r2',1),slotId(1,'notround',2)];them.active=slot('sv10-145','target');attack(s,side,0);assert.equal(them.active.damage,210);});
 test(side+' Zekrom ex scales with prizes taken and suffers recoil',()=>{const {s,us,them}=scene(side,'zsv10pt5-172');us.active.energy={Lightning:3};them.active=slot('sv10-145','target');them.prizesTaken=2;attack(s,side,1);assert.equal(them.active.damage,230);assert.equal(us.active.damage,30);});
 test(side+' Maractus gains damage only after healing this turn',()=>{for(const healed of [true,false]){const {s,us,them}=scene(side,'zsv10pt5-8');us.active.energy={Grass:1};them.active=slot('sv10-145','target');if(healed){us.active.damage=20;play(s,side,us,'zsv10pt5-82');}attack(s,side,0);assert.equal(them.active.damage,healed?90:0);}});
 test(side+' Gentle Fin retrieves only low-HP Basics from discard',()=>{const {s,us}=scene(side,'zsv10pt5-24');us.discard=[ref('zsv10pt5-1','valid'),ref('zsv10pt5-13','high'),ref('zsv10pt5-2','evo')];act(s,side,a=>a.type==='ability');finish(s);assert.ok(us.bench.some(p=>p.cardId==='zsv10pt5-1'));assert.deepEqual(us.discard.map(r=>r.cardId),['zsv10pt5-13','zsv10pt5-2']);assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));});
 test(side+' Genesect searches only Metal evolutions',()=>{const {s,us}=scene(side,'zsv10pt5-67');us.deck=[ref('zsv10pt5-62','klang'),ref('zsv10pt5-65','bisharp'),ref('zsv10pt5-61','basic'),ref('zsv10pt5-2','grass')];act(s,side,a=>a.type==='ability');finish(s);assert.deepEqual(us.hand.map(r=>r.cardId).sort(),['zsv10pt5-62','zsv10pt5-65']);});
 test(side+' Craftsmanship counts Fighting Energy only',()=>{const {s,us}=scene(side,'zsv10pt5-49');us.active.energy={Fighting:2,Water:3};assert.equal(fx.maxHp(s,side,us.active,data.cardById),220);us.active.abilitySuppressed=true;assert.equal(fx.maxHp(s,side,us.active,data.cardById),140);});
 test(side+' Cellular Evolution evolves chosen Pokemon from deck',()=>{const {s,us}=scene(side,'zsv10pt5-38');us.active.energy={Psychic:1};us.bench=[slotId(37,'sol',0)];us.deck=[ref('zsv10pt5-38','duo'),ref('zsv10pt5-1','other')];attack(s,side,0);assert.equal(us.bench[0].cardId,'zsv10pt5-38');});
 test(side+' Reuniclus evolves Bench only and each once',()=>{const {s,us}=scene(side,'zsv10pt5-39');us.active.energy={Psychic:1};us.bench=[slotId(1,'snivy',0),slotId(37,'solosis',1)];us.deck=[ref('zsv10pt5-2','servine'),ref('zsv10pt5-38','duosion'),ref('zsv10pt5-39','reuniclus'),ref('zsv10pt5-3','serperior')];attack(s,side,0);assert.deepEqual(us.bench.map(p=>p.cardId),['zsv10pt5-2','zsv10pt5-38']);});
 test(side+' Excadrill hits damaged Bench only',()=>{const {s,us,them}=scene(side,'zsv10pt5-46');us.active.energy={Fighting:2};them.active=slot('sv10-145','target');them.bench=[slotId(49,'healthy',0),slotId(49,'damaged',1)];them.bench[1].damage=10;attack(s,side,0);assert.equal(them.active.damage,60);assert.deepEqual(them.bench.map(p=>p.damage),[0,70]);});
 test(side+' Landorus recovers Fighting and not other Energy',()=>{const {s,us}=scene(side,'zsv10pt5-53');us.active.energy={Water:1};us.energyDiscard={Fighting:2,Water:2};attack(s,side,0);assert.equal(us.active.energy.Fighting,1);assert.equal(us.energyDiscard.Fighting,1);assert.equal(us.energyDiscard.Water,2);});
}

for(const side of ['player','opponent']){
 test(side+' Cryogonal switches chosen target and hits only new Active',()=>{const {s,us,them}=scene(side,'zsv10pt5-27');us.active.energy={Water:1};const previous=them.active;them.bench=[slotId(24,'first',0),slotId(49,'second',1)];attack(s,side,0,a=>a.find(x=>x.choiceBenchIndex===1));assert.notEqual(them.active.uid,previous.uid);assert.equal(them.active.damage,20);assert.equal(previous.damage,0);});
 test(side+' Scolipede Poison Point triggers on lethal damage',()=>{const {s,us,them}=scene(side,'zsv10pt5-49');us.active.energy={Fighting:4};them.active=slotId(56,'scolipede');them.active.damage=150;const attacker=us.active;attack(s,side,0);assert.ok(attacker.conditions.poison);assert.notEqual(them.active?.uid,'scolipede');});
 test(side+' Sturdy saves only a full-health Crustle from lethal attack damage',()=>{const {s,us,them}=scene(side,'zsv10pt5-43');us.active.energy={Psychic:5};them.active=slotId(52,'crustle');attack(s,side,1);assert.equal(them.active.uid,'crustle');assert.equal(them.active.damage,140);});
 test(side+' Haxorus Axe Blast knocks out Basic but not evolved target',()=>{for(const basic of [true,false]){const {s,us,them}=scene(side,'zsv10pt5-70');us.active.energy={Fighting:1,Metal:1,Colorless:1};them.active=slotId(basic?24:49,'target');const a=core.legalActions(s,side).find(x=>x.type==='attack'&&x.attackIndex===1);if(a){core.applyAction(s,side,a);finish(s);}if(basic){assert.ok(a);assert.notEqual(them.active?.uid,'target');}else{assert.equal(them.active.uid,'target');assert.equal(them.active.damage,0);}}});
}
