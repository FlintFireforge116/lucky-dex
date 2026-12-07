'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data'),core=require('../app/src/main/assets/tcgp-battle-core'),fx=require('../app/src/main/assets/tcgp-battle-effects'),O=require('../app/src/main/assets/tcg-classic-opponents'),B=require('../app/src/main/assets/tcg-classic-deck-builder');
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
function attack(s,side,index,choose){const actions=core.legalActions(s,side).filter(a=>a.type==='attack'&&a.attackIndex===index);const selected=choose?.(actions)||actions[0];assert.ok(selected);core.applyAction(s,side,selected);finish(s,choose);}
function play(s,side,us,id){us.hand=[ref(id,'trainer')];act(s,side,a=>a.type==='trainer'&&a.cardId===id);finish(s);}


const pairs={"30": "me2pt5-22", "31": "me2pt5-155", "36": "me2pt5-43", "64": "me3-6", "65": "me3-43", "66": "me3-45", "67": "me3-57", "68": "me1-72", "69": "me1-8", "70": "me3-44", "71": "me3-47", "72": "me3-31", "73": "me2-56", "74": "me4-13", "75": "me4-29", "76": "me4-51", "77": "me4-68", "78": "me2-67", "79": "me2-12", "80": "me4-11", "81": "me4-22", "82": "me5-28", "83": "me5-30", "84": "me5-39", "85": "me5-62", "87": "me3-42", "88": "me5-56", "89": "me5-27", "90": "me5-48", "91": "me2pt5-152", "92": "svp-150"};
const omitted=new Set(['id','setId','number','rarity','image','imageLarge','reprintOf']);
const mechanics=c=>Object.fromEntries(Object.entries(c).filter(([k])=>!omitted.has(k)));
for(const [n,src] of Object.entries(pairs))test('MEP '+n+' verified alternate print',()=>{const c=data.cardById('mep-'+n),o=data.cardById(src);assert.ok(c.battleEnabled&&c.deckEligible);assert.equal(c.reprintOf,src);assert.notEqual(c.image,o.image);assert.deepEqual(mechanics(c),mechanics(o));});
test('82 indexed playable prints and correct ownership/pool',()=>{assert.deepEqual(data.coverage().megaPromos,{total:117,enabled:82,indexed:83});for(const n of [...Object.keys(pairs),19,21,86]){const id='mep-'+n,c=data.cardById(id);assert.ok(c.battleEnabled&&B.allowedInSetPool(c,['mep','me1']));for(const e of [c.effect,...(c.attacks||[]).map(a=>a.effect),...(c.abilities||[]).map(a=>a.effect)].filter(Boolean))assert.deepEqual(fx.validateEffect(e),[]);for(const row of [{id},{id:'mebsp-'+String(n).padStart(3,'0')},{id:'library:mep:'+n}])assert.equal(data.projectOwnedCards([{...row,quantity:1}])[0]?.gameplayId,id);assert.deepEqual(O.expertPoolRows([{gameplayId:id,quantity:4}],true),[]);}});
for(const side of ['player','opponent']){
 test(side+' Healing Fluff heals only selected Bench',()=>{const {s,us}=scene(side,'mep-19');us.active.energy={Colorless:1};us.active.damage=20;us.bench[0].damage=60;us.bench[1].damage=40;attack(s,side,0,cs=>cs.find(a=>(a.choiceBenchIndex??a.benchIndex)===1));assert.equal(us.active.damage,20);assert.equal(us.bench[0].damage,60);assert.equal(us.bench[1].damage,0);});
 test(side+' U-turn deals damage and switches',()=>{const {s,us,them}=scene(side,'mep-19');us.active.energy={Psychic:1};them.active=slot('me1-100','neutral');attack(s,side,1,cs=>cs.find(a=>(a.choiceBenchIndex??a.benchIndex)===1));assert.equal(them.active.damage,50);assert.equal(us.active.uid,side+'c');});
 test(side+' Retaliatory Claw activates at exactly 50 HP',()=>{for(const damage of [30,40,80]){const {s,us,them}=scene(side,'mep-21');us.active.energy={Darkness:2};us.active.damage=damage;them.active=slot('me1-100','neutral');attack(s,side,0);assert.equal(them.active.damage,damage>=40?190:20);}});
 test(side+' Dopey Face prevents confusion',()=>{const {s,us,them}=scene(side,'mep-45');us.active.energy={Water:2};them.active=slot('mep-86','slow');attack(s,side,0);assert.ok(!them.active.conditions?.confusion);});
 test(side+' Ancient Bulwark alternate print protects against low energy',()=>{const {s,us,them}=scene(side,'mep-41');us.active=slot('mep-42','piplup');us.active.energy={Water:1};them.bench[0]=slot('mep-85','shield',0);attack(s,side,0);assert.equal(them.active.damage,0);});
}

for(const side of ['player','opponent']){
 test(side+' Photon Cord moves at most two Basic Lightning to one chosen Bench on attack KO',()=>{const {s,us,them}=scene(side,'me5-27');us.active.energy={Lightning:3};them.active=slot('mep-82','ko');them.active.energy={Lightning:3,Fire:2};them.active.specialEnergy=[ref('me5-84','special')];const chosen=them.bench[1],other=them.bench[0];attack(s,side,0,choices=>choices.find(a=>a.choiceOption===2)||choices.find(a=>a.choiceTarget==='bench'&&a.choiceBenchIndex===1)||choices.find(a=>a.choiceOption===0));assert.equal(chosen.energy.Lightning,2);assert.equal(chosen.energy.Fire||0,0);assert.equal(chosen.specialEnergy.length,0);assert.equal(other.energy.Lightning||0,0);});
}

for(const side of ['player','opponent']){
 test(side+' Slimy Sliding flips once with two Goodra and preserves Energy on tails',()=>{let outcomes=new Set();for(let seed=1;seed<=30&&outcomes.size<2;seed++){const {s,us,them}=scene(side,'me4-5');them.bench=[slot('mep-77','g1',0),slot('mep-77','g2',1)];us.active.energy={Grass:3};s.rngState=(seed*123456789)>>>0;const old=us.active.uid;act(s,side,a=>a.type==='retreat');finish(s);const logs=s.log.filter(x=>x.reason==='Slimy Sliding'&&x.type==='coin');assert.equal(logs.length,1);const heads=logs[0].heads;outcomes.add(heads);if(!heads){assert.equal(us.active.uid,old);assert.equal(us.active.energy.Grass,3);}else{assert.notEqual(us.active.uid,old);assert.equal(us.bench.find(p=>p.uid===old).energy.Grass,1);}}assert.equal(outcomes.size,2);});
}

for(const side of ['player','opponent']){
 test(side+' Shadowy Concealment reduces two Prizes to one even with two Gengar sources',()=>{const {s,us,them}=scene(side,'me2-61');us.active.energy={Darkness:2};us.active.damage=10;them.active=slot('me2-61','victim');them.active.damage=100;them.bench=[slot('mep-73','gengar1',0),slot('mep-73','gengar2',1)];us.prizes=Array.from({length:5},(_,i)=>ref('me2-1','p'+i));attack(s,side,1);assert.equal(us.prizes.length,3);});
}
