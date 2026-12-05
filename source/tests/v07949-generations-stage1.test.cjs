'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-generations');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const rows=require('../data/classic/g1-print-compact.json');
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
const origins=require('../docs/G1_CANONICAL_SOURCE.json');
test('45 exact reprint collector IDs and printed metadata are independently registered',()=>{assert.equal(pre.CARDS.length,45);assert.equal(pre.SET.printedTotal,117);assert.equal(pre.SET.complete,false);assert.equal(new Set(pre.CARDS.map(c=>c.id)).size,45);for(const r of rows){const c=pre.cardById('g1-'+r.number);assert.equal(data.cardById(c.id),c);assert.equal(c.name,r.name);assert.equal(c.hp,r.hp);assert.deepEqual(c.types,r.types);assert.equal(c.retreat,r.retreat);assert.equal(c.weakness,r.weakness);assert.equal(c.resistance,r.resistance);assert.equal(c.rarity,r.rarity);assert.equal(c.imageLarge,`https://images.pokemontcg.io/g1/${r.number}_hires.png`);assert.equal(origins.origins[c.id],r.origin);assert.deepEqual(c.attacks.map(a=>[a.name,a.cost,a.damageText||'',a.text||'']),r.attacks);for(const e of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(e.effect),[]);}});
test('Generations aliases do not steal Gym Heroes or map unimplemented Generations to Gym Heroes',()=>{const p=data.projectOwnedCards([{id:'g1-6',count:2},{id:'library:g1-006',name:'Paras',count:1},{setName:'Generations Radiant Collection',number:'29',count:1},{id:'library:g1-006',setName:'Gym Heroes',count:1},{id:'g1-1',setName:'Generations',count:1}]);assert.deepEqual(p.map(x=>[x.gameplayId,x.quantity]),[['g1-6',3],['g1-RC29',1],['gym1-6',1]]);});
test('Pikachu Radiant print preserves separate artwork and identical attacks',()=>{const a=pre.cardById('g1-26'),b=pre.cardById('g1-RC29');assert.notEqual(a.id,b.id);assert.notEqual(a.image,b.image);assert.deepEqual(a.attacks,b.attacks);});
for(const side of ['player','opponent']){
 test(side+' Magmar Ember discards Fire rather than any Energy',()=>{const {s,us,them}=scene(side,'g1-16');us.active.energy={Fire:1,Water:1};attack(s,side,1);assert.equal(us.active.energy.Fire||0,0);assert.equal(us.active.energy.Water,1);assert.equal(them.active.damage,30);});
 test(side+' Gyarados Berserker Splash damages both benches',()=>{const {s,us,them}=scene(side,'g1-23');us.active.energy={Water:1,Fire:2};attack(s,side,0);assert.equal(them.active.damage,80);for(const p of [...us.bench,...them.bench])assert.equal(p.damage,10);});
 test(side+' Gengar Sinister Fog places damage counters despite Bench Barrier',()=>{const {s,us,them}=scene(side,'g1-35');us.active.energy={Psychic:1};them.bench[0]=slot('g1-52','barrier',0);attack(s,side,0);assert.equal(them.bench[0].damage,10);assert.equal(them.bench[1].damage,10);});
 test(side+' Gengar Creep Show knocks out at 30 counters damage',()=>{const {s,us,them}=scene(side,'g1-35');us.active.energy={Psychic:2};them.active.damage=30;const t=them.active;attack(s,side,1);assert.ok(t.damage>=data.cardById(t.cardId).hp);});
 test(side+' Floette Petal Blizzard damages Active and both Bench targets',()=>{const {s,us,them}=scene(side,'g1-RC18');us.active.energy={Fairy:1};attack(s,side,0);assert.equal(them.active.damage,10);for(const p of them.bench)assert.equal(p.damage,10);});
 test(side+' Diancie heals Fairy Pokémon only',()=>{const {s,us}=scene(side,'g1-RC22');us.active.energy={Fairy:3};us.active.damage=40;us.bench[0]=slot('g1-RC17','fairy',0);us.bench[0].damage=30;us.bench[1].damage=40;attack(s,side,1);assert.equal(us.active.damage,10);assert.equal(us.bench[0].damage,0);assert.equal(us.bench[1].damage,40);});
 test(side+' M Gardevoir Brilliant Arrow counts Fairy Energy on own board',()=>{const {s,us,them}=scene(side,'g1-RC31');us.active.energy={Fairy:1,Fire:2};us.bench[0].energy={Fairy:2};them.active.energy={Fairy:2};attack(s,side,0);assert.equal(them.active.damage,90);});
 test(side+' Dodrio grants two fewer retreat Energy when benched',()=>{const {s,us}=scene(side,'g1-8');us.bench[0]=slot('g1-56','dodrio',0);assert.ok(core.legalActions(s,side).some(a=>a.type==='retreat'));});
 test(side+' Articuno Find Ice searches only Water Energy',()=>{const {s,us}=scene(side,'g1-25');us.active.energy={Water:1};us.deck=[ref('base1-98','fire'),ref('base1-102','water'),ref('base1-102','water2'),ref('base1-102','water3'),ref('sv1-30','pokemon')];us.energySupply=['Fire','Water','Water','Water'];attack(s,side,0);assert.ok(us.hand.length>0);assert.ok(us.hand.every(r=>data.cardById(r.cardId)?.energyType==='Water'||data.cardById(r.cardId)?.subtype==='Water'));});
}
