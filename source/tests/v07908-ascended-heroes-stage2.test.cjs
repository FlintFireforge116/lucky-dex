'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-ascended-heroes');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const rows=require('../data/classic/me2pt5-print-compact.json');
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
const ledger=require('../docs/ME2PT5_CANONICAL_SOURCE.json');
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)>>>0;return h.toString(16).padStart(8,'0');}
const ids=new Set('1,2,3,4,5,6,7,8,9,10,11,14,16,20,21,22,25,27,28,29,30,31,41,42,43,46,47,48,49,50,52,54,55,56,58,59,60,63,73,77,83,85,218,221,223,227,232,233,265,272,273,274,275,294'.split(','));
test('54 additional prints match pinned upstream and compile',()=>{const selected=rows.filter(c=>ids.has(c.number));assert.equal(selected.length,54);assert.ok(pre.coverage().registered>=157);for(const c of selected){const canon=[c.id,c.number,c.name,c.rarity,c.image,c.imageLarge,c.subtypes,+c.hp||null,c.types||[],c.evolvesFrom||null,c.retreat||0,c.weakness||null,c.weaknessValue||null,c.resistance||null,c.resistanceValue||null,c.attacks?.map(a=>[a.name,a.cost,a.damage,a.text])||[],c.abilities?.map(a=>[a.name,a.text,a.type])||[],[]];assert.equal(hash(JSON.stringify(canon)),ledger.metadataFNV1aByNumber[c.number],c.id);const card=pre.cardById(c.id);assert.ok(card.battleEnabled,c.id);assert.equal(data.cardById(c.id),card);for(const a of [...card.attacks,...card.abilities])assert.ok(fx.supportsEffect(a.effect),c.id);if(c.subtypes.includes('MEGA'))assert.equal(data.prizeValue(card),3);}});
for(const side of ['player','opponent']){
 test(side+' Erika Victreebel counts only Erika Pokemon in play',()=>{const {s,us,them}=scene(side,'me2pt5-6');us.active.energy={Grass:1,Water:1};us.bench[0]=slot('me2pt5-218','erika',0);them.active=slot('me1-100','target');them.bench[0]=slot('me2pt5-1','enemyErika',0);attack(s,side,0);assert.equal(them.active.damage,80);});
 test(side+' Erika Vileplume heals team then inflicts sleep and poison',()=>{const {s,us,them}=scene(side,'me2pt5-3');us.active.damage=60;us.bench[0].damage=50;us.bench[1].damage=10;act(s,side,a=>a.type==='ability');finish(s);assert.equal(us.active.damage,30);assert.equal(us.bench[0].damage,20);assert.equal(us.bench[1].damage,0);assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));us.active.energy={Grass:2,Water:1};them.active=slot('me1-100','target');attack(s,side,0);assert.equal(them.active.damage,170);assert.ok(them.active.conditions.poison);});
 test(side+' Erika Tangela searches only Erika Pokemon',()=>{const {s,us}=scene(side,'me2pt5-218');us.deck=[ref('me2pt5-4','match'),ref('me2pt5-20','wrong')];act(s,side,a=>a.type==='ability');finish(s);assert.deepEqual(us.hand.map(x=>x.uid),['match']);});
 test(side+' Mega Meganium counts attached Grass not other Energy',()=>{const {s,us,them}=scene(side,'me2pt5-272');us.active.energy={Grass:2,Water:1};us.bench[0].energy={Grass:3};them.active=slot('me1-100','target');attack(s,side,0);assert.equal(them.active.damage,170);});
 test(side+' Mega Charizard Y targets Bench and discards three Energy',()=>{const {s,us,them}=scene(side,'me2pt5-294');us.active.energy={Fire:3,Water:1};const target=them.bench[0];act(s,side,a=>a.type==='attack'&&a.attackIndex===0&&a.target==='opponentBench'&&a.benchIndex===0);finish(s);assert.equal(target.damage,280);assert.equal(them.active.damage,0);assert.equal(Object.values(us.active.energy).reduce((a,b)=>a+b,0),1);});
 test(side+' Camerupt attack needs Burn',()=>{for(const burn of [false,true]){const {s,us,them}=scene(side,'me2pt5-28');us.active.energy={Fire:1};them.active=slot('me1-100','target');if(burn)them.active.conditions={burn:true};attack(s,side,0);assert.equal(them.active.damage,burn?130:0);}});
 test(side+' Mega Feraligatr damaged target bonus',()=>{for(const injured of [false,true]){const {s,us,them}=scene(side,'me2pt5-274');us.active.energy={Water:2,Fire:1};them.active=slot('me2pt5-10','target');them.active.damage=injured?10:0;const target=them.active;attack(s,side,0);assert.equal(target.damage,injured?410:200);}});
 test(side+' Mega Froslass counts all opposing hand cards',()=>{const {s,us,them}=scene(side,'me2pt5-265');us.active.energy={Water:1};us.hand=[ref('base1-98','own')];them.active=slot('me1-100','target');them.hand=[ref('base1-98','one'),ref('me2pt5-1','two'),ref('me2pt5-183','three')];attack(s,side,0);assert.equal(them.active.damage,150);});
 test(side+' Dynamotor recovers Lightning to Bench only',()=>{const {s,us}=scene(side,'me2pt5-60');us.energyDiscard={Lightning:1,Fire:1};act(s,side,a=>a.type==='ability');finish(s);assert.equal(us.active.energy.Lightning||0,0);assert.equal(us.bench.reduce((n,p)=>n+(p.energy.Lightning||0),0),1);assert.equal(us.energyDiscard.Lightning,0);assert.equal(us.energyDiscard.Fire,1);});
 test(side+' Raichu discards typed Lightning Energy',()=>{const {s,us,them}=scene(side,'me2pt5-56');us.active.energy={Water:1,Lightning:2};them.active=slot('me1-100','target');attack(s,side,1);assert.equal(them.active.damage,150);assert.equal(us.active.energy.Lightning,1);assert.equal(us.active.energy.Water,1);});
}
