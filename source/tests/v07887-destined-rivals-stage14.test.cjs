'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-destined-rivals');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const rows=require('../scripts/sv10-stage14-rows.json');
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
test('stage 14 metadata and four reprints',()=>{assert.equal(rows.length,11);assert.equal(pre.coverage().registered,239);assert.deepEqual(pre.coverage().disabled,[]);for(const p of rows){const c=pre.cardById(p.id);assert.equal(c,data.cardById(p.id));assert.equal(c.name,p.name);assert.equal(c.hp,p.hp);assert.equal(c.evolvesFrom,p.evolvesFrom);assert.equal(c.rarity,p.rarity);assert.equal(c.image,p.image);for(const [i,a] of p.attacks.entries()){assert.equal(c.attacks[i].text,a.text);assert.equal(c.attacks[i].cost,a.cost.map(t=>codes[t]).join(''));assert.ok(fx.supportsEffect(c.attacks[i].effect));}for(const [i,a] of p.abilities.entries()){assert.equal(c.abilities[i].text,a.text);assert.ok(fx.supportsEffect(c.abilities[i].effect));}}for(const [a,b] of [[193,45],[198,89],[206,3],[228,3]]){const x=pre.cardById('sv10-'+a),y=pre.cardById('sv10-'+b);assert.notEqual(x.image,y.image);assert.deepEqual(x.attacks,y.attacks);assert.deepEqual(x.abilities,y.abilities);}});
const ability=(s,side,id)=>act(s,side,a=>a.type==='ability'&&a.cardId===id);
const energy=(type,i)=>ref(({Grass:'neo1-108',Fire:'neo1-107',Water:'neo1-111',Psychic:'neo1-110',Metal:'lental-basic-metal',Darkness:'lental-basic-darkness'})[type],type+i);
for(const side of ['player','opponent']){
 test(side+' Buzzing Boost searches up to three Grass on own-turn Bench promotion',()=>{const {s,us}=scene(side,'sv10-104');us.active.energy={Colorless:4};us.bench[0]=slot('sv10-228','yan',0);us.deck=[energy('Grass',1),energy('Grass',2),energy('Grass',3),energy('Fire',4)];act(s,side,a=>a.type==='retreat'&&a.benchIndex===0);finish(s);assert.equal(us.active.cardId,'sv10-228');assert.equal(us.active.energy.Grass,3);assert.equal(us.deck.length,1);});
 test(side+' Jet Cyclone transfers three chosen cards to one Bench Pokémon',()=>{const {s,us,them}=scene(side,'sv10-206');us.active.energy={Grass:3,Fire:1};them.active=slot('sv10-145','durable');const d=them.active;attack(s,side,0);assert.equal(d.damage,180);assert.equal(Object.values(us.active.energy).reduce((a,b)=>a+b,0),1);assert.equal(Object.values(us.bench[0].energy).reduce((a,b)=>a+b,0),3);assert.equal(Object.values(us.bench[1].energy).reduce((a,b)=>a+b,0),0);});
 test(side+' Magcargo discards up to five Fire Energy before damage, not six',()=>{const {s,us,them}=scene(side,'sv10-36');us.active.energy={Fire:6,Grass:1};them.active=slot('sv10-145','durable');const d=them.active;attack(s,side,0);assert.equal(d.damage,700);assert.equal(us.active.energy.Fire,1);assert.equal(us.active.energy.Grass,1);});
 test(side+' Magcargo has free retreat only without Energy',()=>{const {s,us}=scene(side,'sv10-36');assert.ok(core.legalActions(s,side).some(a=>a.type==='retreat'));us.active.energy={Water:1};assert.ok(!core.legalActions(s,side).some(a=>a.type==='retreat'));});
 test(side+' Flustered Leap discards bottom and attachments and places Psyduck on top',()=>{const {s,us}=scene(side,'sv10-104');const p=us.bench[0]=slot('sv10-193','duck',0);p.energy={Water:2};p.tool=ref('sv10-179','tool');const bottom=us.deck.at(-1);ability(s,side,'sv10-193');finish(s);assert.equal(us.deck[0].cardId,'sv10-193');assert.ok(us.discard.some(r=>r.uid===bottom.uid));assert.ok(us.discard.some(r=>r.uid==='tool'));assert.ok(!us.bench.includes(p));assert.equal(us.energyDiscard.Water,2);});
 test(side+' Crescendo Wave attaches hand Water before multiplying damage',()=>{const {s,us,them}=scene(side,'sv10-56');us.active.energy={Water:1};us.hand=[energy('Water',1),energy('Water',2),energy('Fire',3)];them.active=slot('sv10-145','durable');const d=them.active;attack(s,side,0);assert.equal(d.damage,90);assert.equal(us.active.energy.Water,3);assert.equal(us.hand.length,1);assert.equal(us.hand[0].cardId,'neo1-107');});
 test(side+' Rocket Brain moves one counter from Rocket only and can repeat',()=>{const {s,us}=scene(side,'sv10-198');us.active.damage=30;us.bench[0].damage=20;const dest=us.bench[1];ability(s,side,'sv10-198');finish(s);assert.equal(us.active.damage,20);assert.equal(us.bench[0].damage+dest.damage,30);assert.ok(core.legalActions(s,side).some(a=>a.type==='ability'&&a.cardId==='sv10-198'));});
 test(side+' Punk Up hand evolution searches Darkness for Marnie only',()=>{const {s,us}=scene(side,'sv10-135');us.hand=[ref('sv10-136','evolve')];us.deck=[1,2,3,4,5].map(i=>energy('Darkness',i));act(s,side,a=>a.type==='evolve'&&a.target==='active');finish(s);assert.equal(us.active.cardId,'sv10-136');assert.equal(us.active.energy.Darkness,5);assert.equal(us.bench[0].energy.Darkness||0,0);});
 test(side+' X-Boot searches one Psychic and one Metal, not two of either',()=>{const {s,us}=scene(side,'sv10-145');us.deck=[energy('Psychic',1),energy('Psychic',2),energy('Metal',3),energy('Metal',4)];ability(s,side,'sv10-145');finish(s);assert.equal(us.active.energy.Psychic,1);assert.equal(us.active.energy.Metal,1);assert.equal(us.deck.length,2);assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'&&a.cardId==='sv10-145'));});
}
test('Expert Rocket Brain transfers away from Active without oscillation',()=>{
 const ai=require('../app/src/main/assets/tcgp-battle-ai');const {s,us}=scene('opponent','sv10-198');us.active.damage=20;us.bench[0].damage=10;
 ability(s,'opponent','sv10-198');
 for(let i=0;i<10&&s.phase==='effectChoice';i++){const a=ai.chooseAction(s,'opponent','Expert',i);assert.ok(a);core.applyAction(s,'opponent',a);}
 assert.equal(us.active.damage,10);assert.equal(us.bench.reduce((n,p)=>n+p.damage,0),20);
});
test('Magcargo and Gorebyss previews reflect maximum available damage',()=>{
 const m=scene('player','sv10-36');m.us.active.energy={Fire:4};assert.equal(core.attackDamagePreview(m.s,'player',0).text,'0–280');
 const g=scene('player','sv10-56');g.us.active.energy={Water:1};g.us.hand=[energy('Water',1),energy('Fire',2)];assert.equal(core.attackDamagePreview(g.s,'player',0).text,'30–60');
});
