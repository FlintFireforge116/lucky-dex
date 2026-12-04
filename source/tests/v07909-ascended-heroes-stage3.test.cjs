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
const ids=new Set('93,94,95,98,100,102,103,104,108,114,115,118,119,121,130,131,132,134,138,139,140,141,144,145,146,147,150,151,152,153,155,156,157,163,164,165,166,167,168,169,170,173,174,176,236,240,241,245,246,249,252,271,290,295'.split(','));
test('54 additional prints match pinned upstream and compile',()=>{const selected=rows.filter(c=>ids.has(c.number));assert.equal(selected.length,54);assert.ok(pre.coverage().registered>=211);for(const c of selected){const canon=[c.id,c.number,c.name,c.rarity,c.image,c.imageLarge,c.subtypes,+c.hp||null,c.types||[],c.evolvesFrom||null,c.retreat||0,c.weakness||null,c.weaknessValue||null,c.resistance||null,c.resistanceValue||null,c.attacks?.map(a=>[a.name,a.cost,a.damage,a.text])||[],c.abilities?.map(a=>[a.name,a.text,a.type])||[],[]];assert.equal(hash(JSON.stringify(canon)),ledger.metadataFNV1aByNumber[c.number],c.id);const card=pre.cardById(c.id);assert.ok(card.battleEnabled,c.id);assert.equal(data.cardById(c.id),card);for(const a of [...card.attacks,...card.abilities])assert.ok(fx.supportsEffect(a.effect),c.id);if(c.subtypes.includes('MEGA'))assert.equal(data.prizeValue(card),3);}});
for(const side of ['player','opponent']){
 test(side+' Medicham needs exactly seven cards',()=>{for(const n of [6,7,8]){const {s,us,them}=scene(side,'me2pt5-241');us.active.energy={Fighting:1};us.hand=Array.from({length:n},(_,i)=>ref('me2pt5-1','h'+i));them.active=slot('me1-100','target');attack(s,side,0);assert.equal(them.active.damage,n===7?150:0);}});
 test(side+' Galarian Obstagoon counts opposing damage counters',()=>{const {s,us,them}=scene(side,'me2pt5-245');us.active.energy={Darkness:1,Water:1};them.active=slot('me1-100','target');them.active.damage=20;attack(s,side,0);assert.equal(them.active.damage,160);});
 test(side+' Pangoro needs an injured Benched Pancham',()=>{for(const [id,damage,want] of [['me2pt5-115',10,200],['me2pt5-115',0,80],['me2pt5-103',10,80]]){const {s,us,them}=scene(side,'me2pt5-140');us.active.energy={Darkness:2,Water:1};us.bench[0]=slot(id,'pancham',0);us.bench[0].damage=damage;them.active=slot('me1-100','target');attack(s,side,1);assert.equal(them.active.damage,want);}});
 test(side+' Dragonair searches only Evolution Pokemon when charged',()=>{const {s,us}=scene(side,'me2pt5-151');us.deck=[ref('me2pt5-150','basic'),ref('me2pt5-152','evo')];assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));us.active.energy={Water:1};act(s,side,a=>a.type==='ability');finish(s);assert.deepEqual(us.hand.map(x=>x.uid),['evo']);assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));});
 test(side+' Mega Dragonite switches from Bench, attacks and discards two Energy',()=>{const {s,us,them}=scene(side,'me2pt5-150');us.bench[0]=slot('me2pt5-295','dragonite',0);us.bench[0].energy={Water:1,Lightning:2};act(s,side,a=>a.type==='ability');finish(s);assert.equal(us.active.cardId,'me2pt5-295');assert.equal(data.prizeValue(data.cardById(us.active.cardId)),3);them.active=slot('me2pt5-31','target');attack(s,side,0);assert.equal(them.active.damage,330);assert.equal(Object.values(us.active.energy).reduce((a,b)=>a+b,0),1);});
 test(side+' Delcatty counts Energy on entire opposing field',()=>{const {s,us,them}=scene(side,'me2pt5-166');us.active.energy={Water:2};them.active=slot('me1-100','target');them.active.energy={Water:1};them.bench[0].energy={Fire:2};attack(s,side,1);assert.equal(them.active.damage,120);});
 test(side+' Noibat searches Tools, not other trainers',()=>{const {s,us}=scene(side,'me2pt5-156');us.active.energy={Water:1};us.deck=[ref('me2pt5-183','boss'),ref('me1-166','tool')];attack(s,side,0);assert.deepEqual(us.hand.map(x=>x.uid),['tool']);});
 test(side+' Hitmontop resets hand to six cards',()=>{const {s,us}=scene(side,'me2pt5-240');us.active.energy={Water:1};us.hand=[ref('me2pt5-183','shuffle')];attack(s,side,0);assert.equal(us.hand.length,6);});
 test(side+' Registeel recovers only Metal Energy',()=>{const {s,us}=scene(side,'me2pt5-145');us.active.energy={Metal:1};us.energyDiscard={Metal:2,Water:2};attack(s,side,0);assert.equal(us.active.energy.Metal,3);assert.equal(us.energyDiscard.Water,2);});
 test(side+' Spectrier places counters rather than attack damage',()=>{const {s,us,them}=scene(side,'me2pt5-98');us.active.energy={Psychic:2,Water:1};them.active=slot('me1-100','target');attack(s,side,1);assert.equal(them.active.damage+them.bench.reduce((n,p)=>n+p.damage,0),120);assert.equal(Object.values(us.active.energy).reduce((a,b)=>a+b,0),0);});
}
