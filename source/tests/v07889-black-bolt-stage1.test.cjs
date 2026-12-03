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
const builder=require('../app/src/main/assets/tcg-classic-deck-builder'),opp=require('../app/src/main/assets/tcg-classic-opponents'),picker=require('../app/src/main/assets/tcg-classic-set-picker');
const slotId=(n,uid,b)=>slot('zsv10pt5-'+n,uid,b);
test('99 enabled prints, canonical metadata and alternate identity',()=>{
 assert.equal(pre.SET.printedTotal,172);assert.equal(pre.SET.complete,false);assert.equal(pre.coverage().registered,99);assert.equal(pre.coverage().battleEnabled,99);
 const canon=rows.map(c=>[c.id,c.number,c.name,c.rarity,c.image,c.imageLarge,c.subtypes,+c.hp||null,c.types||[],c.evolvesFrom||null,c.retreat||0,c.weakness||null,c.weaknessValue||null,c.resistance||null,c.resistanceValue||null,c.attacks?.map(a=>[a.name,a.cost,a.damage,a.text])||[],c.abilities?.map(a=>[a.name,a.text,a.type])||[],c.kind==='trainer'?c.rules:[]]);
 const str=JSON.stringify(canon);let h=2166136261;for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619)>>>0;assert.equal(h.toString(16).padStart(8,'0'),'ab71e16e');
 for(const p of rows){const c=pre.cardById(p.id);assert.equal(c,data.cardById(p.id));assert.equal(c.name,p.name);assert.equal(c.rarity,p.rarity);assert.equal(c.image,p.image);assert.ok(c.battleEnabled);if(p.kind==='pokemon'){assert.equal(c.hp,p.hp);assert.equal(c.evolvesFrom,p.evolvesFrom);assert.deepEqual(c.types,p.types);assert.equal(c.retreat,p.retreat);assert.equal(c.weakness,p.weakness);assert.equal(c.resistance,p.resistance);for(const [i,a] of p.attacks.entries()){assert.equal(c.attacks[i].text,a.text);assert.equal(c.attacks[i].cost,a.cost.map(t=>codes[t]).join(''));assert.ok(fx.supportsEffect(c.attacks[i].effect));}for(const [i,a] of p.abilities.entries()){assert.equal(c.abilities[i].text,a.text);assert.ok(fx.supportsEffect(c.abilities[i].effect));}}else assert.ok(fx.supportsEffect(c.effect));}
 assert.deepEqual(pre.cardById('zsv10pt5-3').attacks,pre.cardById('zsv10pt5-164').attacks);assert.deepEqual(pre.cardById('zsv10pt5-3').abilities,pre.cardById('zsv10pt5-156').abilities);
});
test('ownership mapping, selector and partial standalone guard',()=>{const owned=data.projectOwnedCards([{id:'library:zsv10pt5:001',quantity:2},{setId:'zsv10pt5',number:'001/086',quantity:1},{id:'zsv10pt5-87',quantity:1}]);assert.equal(owned.find(r=>r.gameplayId==='zsv10pt5-1').quantity,3);assert.equal(owned.find(r=>r.gameplayId==='zsv10pt5-87').quantity,1);assert.ok(builder.SET_IDS.includes('zsv10pt5'));assert.ok(opp.SETS.includes('zsv10pt5'));assert.match(picker.html({ids:builder.SET_IDS,selected:['zsv10pt5']}),/data-set-choice="zsv10pt5"/);const sets=['zsv10pt5','sv10'],pool=data.CARDS.filter(c=>sets.includes(c.setId)&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));assert.equal(builder.buildDeck(pool,{sets:['zsv10pt5']}).ok,false);assert.equal(opp.generate({sets:['zsv10pt5']}).ok,false);const a=builder.buildDeck(pool,{sets,types:['Grass'],focusCardId:'zsv10pt5-3',style:'competitive',randomSeed:42});assert.ok(a.ok,JSON.stringify(a.errors));assert.ok(a.cards.includes('zsv10pt5-3'));assert.ok(a.cards.some(id=>data.cardById(id).name==='Snivy'));assert.ok(a.cards.some(id=>data.cardById(id).name==='Servine'));assert.ok(data.validateDeck(a.cards,pool).ok);for(const difficulty of ['Beginner','Intermediate','Advanced','Expert']){const cpu=opp.generate({sets,type:'Grass',seed:42,difficulty});assert.ok(cpu.ok,cpu.error);assert.ok(cpu.cards.every(id=>sets.includes(data.cardById(id).setId)));}});
for(const side of ['player','opponent']){
 test(side+' Regal Cheer stacks and respects ability suppression',()=>{const {s,us,them}=scene(side,'zsv10pt5-1');us.active.energy={Grass:1};us.bench=[slotId(3,'s1',0),slotId(164,'s2',1)];them.active=slot('sv10-119','target');assert.equal(fx.modifierAmount(s,side,us.active,'attackDamageActiveOnly',data.cardById),40);us.bench[0].abilitySuppressed=true;assert.equal(fx.modifierAmount(s,side,us.active,'attackDamageActiveOnly',data.cardById),20);attack(s,side,0);assert.equal(them.active.damage,30);});
 test(side+' Command the Grass searches three chosen cards',()=>{const {s,us,them}=scene(side,'zsv10pt5-156');us.active.energy={Grass:1,Colorless:3};them.active=slot('sv10-119','target');attack(s,side,0);assert.equal(them.active.damage,170);assert.equal(us.hand.length,3);});
 test(side+' Dynamotor recovers Lightning only to Bench once',()=>{const {s,us}=scene(side,'zsv10pt5-31');us.energyDiscard={Lightning:2,Fire:2};act(s,side,a=>a.type==='ability');finish(s);assert.equal(us.energyDiscard.Lightning,1);assert.equal(us.energyDiscard.Fire,2);assert.equal(us.active.energy.Lightning||0,0);assert.equal(us.bench.reduce((n,p)=>n+(p.energy.Lightning||0),0),1);assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));});
 test(side+' Amoonguss damage conditional on Special Condition',()=>{for(const poisoned of [false,true]){const {s,us,them}=scene(side,'zsv10pt5-11');us.active.energy={Grass:1};them.active=slot('sv10-119','target');if(poisoned)them.active.conditions={poison:true};attack(s,side,0);assert.equal(them.active.damage,poisoned?160:30);}});
 test(side+' Krookodile Cursed Slug hand threshold',()=>{for(const n of [3,4]){const {s,us,them}=scene(side,'zsv10pt5-59');us.active.energy={Darkness:3};them.active=slot('sv10-145','target');them.hand=Array.from({length:n},(_,i)=>ref('sv10-2','hand'+i));attack(s,side,1);assert.equal(them.active.damage,n===3?240:120);}});
 test(side+' Krokorok opponent discards two cards',()=>{const {s,us,them}=scene(side,'zsv10pt5-58');us.active.energy={Darkness:2};them.active=slot('sv10-145','target');them.hand=Array.from({length:3},(_,i)=>ref('sv10-2','hand'+i));attack(s,side,0);assert.equal(them.discard.length,2);assert.equal(them.active.damage,40);});
 test(side+' Cinccino bench bonus',()=>{const {s,us,them}=scene(side,'zsv10pt5-76');us.active.energy={Colorless:1};them.active=slot('sv10-145','target');attack(s,side,0);assert.equal(them.active.damage,60);});
 test(side+' Fennel heals team',()=>{const {s,us}=scene(side,'zsv10pt5-3');us.active.damage=80;us.bench[0].damage=20;us.bench[1].damage=60;play(s,side,us,'zsv10pt5-82');assert.equal(us.active.damage,40);assert.deepEqual(us.bench.map(p=>p.damage),[0,20]);});
 test(side+' Cubchoo locks opposing attack',()=>{const {s,us,them}=scene(side,'zsv10pt5-25');us.active.energy={Water:1};them.active.energy={Metal:3};attack(s,side,0);assert.ok(!core.legalActions(s,s.activeSide).some(a=>a.type==='attack'));});
}
test('Expert near-tie accepts substantially stronger prize-adjusted pressure only when setup remains intact',()=>{
 const a={score:97.31,basicSlots:7,readySlots:4,reliableEarlySlots:3,naturalTwoBasicChance:.53,earlyPressure:10.39,peakPressure:55.56,prizeAdjustedPeakPressure:43.48};
 const b={...a,score:96.23,earlyPressure:10,peakPressure:81.82,prizeAdjustedPeakPressure:57.85};
 assert.equal(opp.preferTierRoster('Expert',a,b),true);
 for(const patch of [{readySlots:3},{basicSlots:6},{reliableEarlySlots:2},{naturalTwoBasicChance:.4},{earlyPressure:8},{peakPressure:60},{prizeAdjustedPeakPressure:45},{score:94}])assert.equal(opp.preferTierRoster('Expert',a,{...b,...patch}),false);
});
