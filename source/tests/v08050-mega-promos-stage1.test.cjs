'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data'),core=require('../app/src/main/assets/tcgp-battle-core'),fx=require('../app/src/main/assets/tcgp-battle-effects'),O=require('../app/src/main/assets/tcg-classic-opponents'),B=require('../app/src/main/assets/tcg-classic-deck-builder');
const pairs={"1":["me1-10","https://pkmncards.com/wp-content/uploads/mebsp_en_001_std.jpg"],"2":["me1-41","https://pkmncards.com/wp-content/uploads/mebsp_en_002_std.jpg"],"3":["me1-56","https://pkmncards.com/wp-content/uploads/mebsp_en_003_std.jpg"],"4":["me1-74","https://pkmncards.com/wp-content/uploads/mebsp_en_004_std.jpg"],"7":["me2pt5-39","https://pkmncards.com/wp-content/uploads/mebsp_en_007_std.jpg"],"8":["me2pt5-40","https://pkmncards.com/wp-content/uploads/mebsp_en_008_std.jpg"],"9":["me1-56","https://pkmncards.com/wp-content/uploads/mebsp_en_009_std.jpg"],"10":["me1-76","https://pkmncards.com/wp-content/uploads/mebsp_en_010_std.jpg"],"11":["me1-100","https://pkmncards.com/wp-content/uploads/mebsp_en_011_std.jpg"],"12":["me1-77","https://pkmncards.com/wp-content/uploads/mebsp_en_012_std.jpg"],"13":["me1-3","https://pkmncards.com/wp-content/uploads/mebsp_en_013_std-1.jpg"],"14":["me2-20","https://pkmncards.com/wp-content/uploads/mebsp_en_014_std.jpg"],"15":["me2-45","https://pkmncards.com/wp-content/uploads/mebsp_en_015_std.jpg"],"16":["me2-53","https://pkmncards.com/wp-content/uploads/mebsp_en_016_std.jpg"],"17":["me2-68","https://pkmncards.com/wp-content/uploads/mebsp_en_017_std.jpg"],"23":["me2-13","https://pkmncards.com/wp-content/uploads/mebsp_en_023_std.jpg"],"24":["me2-18","https://pkmncards.com/wp-content/uploads/mebsp_en_024_std.jpg"],"25":["me1-104","https://pkmncards.com/wp-content/uploads/mebsp_en_025_std-1.jpg"],"29":["me2-13","https://pkmncards.com/wp-content/uploads/mebsp_en_029_std.jpg"],"32":["me1-60","https://pkmncards.com/wp-content/uploads/mebsp_en_032_std.jpg"],"33":["me1-77","https://pkmncards.com/wp-content/uploads/mebsp_en_033_std.jpg"],"34":["me2pt5-10","https://pkmncards.com/wp-content/uploads/mebsp_en_034_std.jpg"],"35":["me2pt5-31","https://pkmncards.com/wp-content/uploads/mebsp_en_035_std.jpg"]};
const omitted=new Set(['id','setId','number','rarity','image','imageLarge','reprintOf']);
const mechanics=c=>Object.fromEntries(Object.entries(c).filter(([k])=>!omitted.has(k)));
for(const [n,[original,image]] of Object.entries(pairs))test('MEP '+n+' distinct print and identical mechanics',()=>{
 const id='mep-'+n,c=data.cardById(id);assert.ok(c?.battleEnabled&&c.deckEligible);assert.equal(c.reprintOf,original);assert.equal(c.image,image);assert.deepEqual(mechanics(c),mechanics(data.cardById(original)));
 for(const row of [{id},{id:'library:mep:'+n},{id:'mebsp-'+n.padStart(3,'0')},{_libraryCanonicalId:'mebsp-'+n.padStart(3,'0')},{_librarySetKey:'mebsp',localId:n.padStart(3,'0')}])assert.equal(data.projectOwnedCards([{...row,quantity:2}])[0]?.gameplayId,id,JSON.stringify(row));
 for(const e of [c.effect,...(c.attacks||[]).map(x=>x.effect),...(c.abilities||[]).map(x=>x.effect)].filter(Boolean))assert.deepEqual(fx.validateEffect(e),[]);
 assert.ok(B.allowedInSetPool(c,['mep','me1']));
});
test('MEP scope and stable Expert pool',()=>{const set=data.SETS.find(s=>s.id==='mep');assert.ok(set.mixedOnly);assert.equal(set.cardCount,data.CARDS.filter(c=>c.setId==='mep').length);assert.ok(set.cardCount>=23);assert.ok(O.SETS.includes('mep')&&B.SET_IDS.includes('mep'));const rows=Object.keys(pairs).map(n=>({gameplayId:'mep-'+n,quantity:4}));assert.deepEqual(O.expertPoolRows(rows,true),[]);assert.equal(O.expertPoolRows(rows,false),rows);assert.equal(O.generate({sets:['mep'],type:'Grass',seed:42}).ok,false);});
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

for(const side of ["player","opponent"]){
 test(side+' Wild Growth doubles Basic Grass for all allies, does not stack',()=>{const {s,us}=scene(side,'me1-100');us.active.energy={Grass:2,Fire:1};us.bench=[slot('mep-1','m1',0),slot('mep-1','m2',1)];assert.equal(core.effectiveEnergy(s,side,us.active).Grass,4);assert.equal(core.effectiveEnergy(s,side,us.active).Fire,1);us.bench=[];assert.equal(core.effectiveEnergy(s,side,us.active).Grass,2);});
 test(side+' Solar Transfer moves only Basic Grass and remains repeatable',()=>{const {s,us}=scene(side,'mep-13');us.bench[0].energy={Grass:2,Fire:1};us.active.energy={};act(s,side,a=>a.type==='ability');finish(s,choices=>choices.find(a=>a.choiceTarget==='bench'&&a.effectEnergyType==='Grass')||choices.find(a=>a.choiceTarget==='active')||choices.find(a=>a.choiceLabel==='Done'));assert.equal(us.active.energy.Grass,1);assert.equal(us.bench[0].energy.Grass,1);assert.equal(us.bench[0].energy.Fire,1);assert.ok(core.legalActions(s,side).some(a=>a.type==='ability'));});
 test(side+' Venusaur pays four Grass with two under Wild Growth and heals 30',()=>{const {s,us,them}=scene(side,'mep-13');us.active.energy={Grass:2};us.active.damage=40;us.bench=[slot('mep-1','meg',0)];them.active=slot('me1-100','target');attack(s,side,0);assert.equal(us.active.damage,10);assert.equal(them.active.damage,240);});
 test(side+' Alakazam places counters rather than weakness-adjusted damage',()=>{const {s,us,them}=scene(side,'mep-3');us.active.energy={Psychic:1};us.hand=[ref('me1-1','h1'),ref('me1-8','h2'),ref('me1-114','h3')];them.active=slot('me1-100','target');attack(s,side,0);assert.equal(them.active.damage,60);assert.ok(s.log.some(e=>e.type==='damageCounters'&&e.amount===60));});
 test(side+' Gardevoir counts Psychic across the field, ignores other Energy',()=>{const {s,us,them}=scene(side,'mep-32');us.active.energy={Psychic:1,Grass:1};us.bench[0].energy={Psychic:2};us.bench[1].energy={Water:2};them.active=slot('me1-100','target');attack(s,side,1);assert.equal(them.active.damage,150);});
 test(side+' Overflowing Wishes attaches once to each Bench, not the Active',()=>{const {s,us}=scene(side,'mep-32');us.active.energy={Psychic:1};us.energySupply=['Psychic','Psychic','Psychic','Water'];attack(s,side,0);assert.equal(us.active.energy.Psychic,1);assert.deepEqual(us.bench.map(p=>p.energy.Psychic),[1,1]);});
}

for(const side of ["player","opponent"]){
 test(side+' Latios moves Basic and Special Energy to promoted Mega Latias',()=>{const {s,us}=scene(side,'me1-101');us.active.energy={Water:1};us.bench=[slot('mep-11','latias',0),slot('me1-1','donor',1)];us.bench[1].specialEnergy=[ref('zsv10pt5-86','special')];us.hand=[ref('me1-130','switch')];act(s,side,a=>a.type==='trainer'&&a.cardId==='me1-130'&&(a.benchIndex===0||a.benchIndex==null));finish(s);assert.equal(us.active.uid,'latias');assert.equal(us.active.energy.Water,1);assert.ok(us.active.specialEnergy.some(r=>r.uid==='special'));});
}

for(const side of ["player","opponent"]){
 test(side+' Flygon mills on Active attack KO',()=>{const {s,us,them}=scene(side,'me2-17');us.active.energy={Fire:4};them.active=slot('mep-16','flygon');attack(s,side,1);assert.equal(us.discard.length,2);});
}

for(const side of ["player","opponent"]){
 test(side+' Damp blocks self-KO abilities on both sides and not ordinary abilities',()=>{const {s,us,them}=scene(side,'sv6pt5-20');them.bench[0]=slot('mep-7','damp',0);us.bench[0]=slot('sv2-5','forretress',0);us.bench[1]=slot('me2pt5-3','ordinary',1);assert.ok(fx.abilitiesSuppressed(s,side,us.active,data.cardById));assert.ok(fx.abilitiesSuppressed(s,side,us.bench[0],data.cardById));assert.ok(!fx.abilitiesSuppressed(s,side,us.bench[1],data.cardById));assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'&&a.sourceUid===us.active.uid));them.bench[0].abilitySuppressed={duration:'whileInPlay'};assert.ok(!fx.abilitiesSuppressed(s,side,us.active,data.cardById));});
}
