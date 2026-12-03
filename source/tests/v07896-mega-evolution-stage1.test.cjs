'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-mega-evolution');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const stage1Ids=new Set(["me1-1", "me1-2", "me1-4", "me1-5", "me1-6", "me1-7", "me1-8", "me1-9", "me1-13", "me1-14", "me1-16", "me1-19", "me1-21", "me1-22", "me1-23", "me1-26", "me1-27", "me1-29", "me1-32", "me1-33", "me1-35", "me1-37", "me1-39", "me1-40", "me1-42", "me1-44", "me1-45", "me1-46", "me1-49", "me1-52", "me1-53", "me1-54", "me1-55", "me1-57", "me1-58", "me1-59", "me1-62", "me1-65", "me1-67", "me1-68", "me1-70", "me1-72", "me1-73", "me1-76", "me1-77", "me1-78", "me1-79", "me1-81", "me1-82", "me1-83", "me1-88", "me1-89", "me1-90", "me1-91", "me1-96", "me1-97", "me1-100", "me1-102", "me1-103", "me1-109", "me1-111", "me1-112", "me1-133", "me1-134", "me1-135", "me1-138", "me1-139", "me1-140", "me1-143", "me1-149", "me1-151", "me1-154", "me1-156", "me1-160", "me1-163", "me1-179", "me1-181", "me1-188"]);
const rows=require('../data/classic/me1-print-compact.json');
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
test('78 upstream prints match the source and all are battle-enabled',()=>{
 const selected=rows.filter(c=>stage1Ids.has(c.id));assert.equal(selected.length,78);assert.equal(pre.SET.printedTotal,188);assert.ok(pre.coverage().registered>=78);
 const canon=selected.map(c=>[c.id,c.number,c.name,c.rarity,c.image,c.imageLarge,c.subtypes,+c.hp||null,c.types||[],c.evolvesFrom||null,c.retreat||0,c.weakness||null,c.weaknessValue||null,c.resistance||null,c.resistanceValue||null,c.attacks?.map(a=>[a.name,a.cost,a.damage,a.text])||[],c.abilities?.map(a=>[a.name,a.text,a.type])||[],[]]);let h=2166136261;const str=JSON.stringify(canon);for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619)>>>0;assert.equal(h.toString(16).padStart(8,'0'),'06d8fe48');for(const c of selected){assert.ok(pre.cardById(c.id).battleEnabled,c.id);assert.equal(data.cardById(c.id),pre.cardById(c.id));}
 for(const n of [22,156,77,160,179,188,100,163,181]){const c=pre.cardById('me1-'+n);assert.equal(c.megaEvolutionEx,true);assert.equal(data.prizeValue(c),3);}
 assert.equal(data.prizeValue(data.cardById('xy10-26')),2);
});
test('ownership, picker and standalone guard',()=>{const owned=data.projectOwnedCards([{id:'library:me1:001',quantity:2},{setId:'me1',number:'001/132',quantity:1}]);assert.equal(owned.find(r=>r.gameplayId==='me1-1').quantity,3);assert.ok(builder.SET_IDS.includes('me1'));assert.ok(opp.SETS.includes('me1'));assert.match(picker.html({ids:builder.SET_IDS,selected:['me1']}),/data-set-choice="me1"/);if(!pre.SET.complete){assert.equal(opp.generate({sets:['me1']}).ok,false);}});
for(const side of ['player','opponent']){
 test(side+' modern Mega evolves directly from Numel and may attack that turn',()=>{const {s,us}=scene(side,'me1-21');us.active.energy={Fire:1};us.hand=[ref('me1-156','evo')];act(s,side,a=>a.type==='evolve'&&a.cardId==='me1-156');assert.equal(us.active.cardId,'me1-156');assert.equal(s.activeSide,side);assert.ok(!s.log.some(x=>x.type==='megaEvolutionEndTurn'));assert.equal(us.active.energy.Fire,1);assert.ok(core.legalActions(s,side).some(a=>a.type==='attack'&&a.attackIndex===0));});
 test(side+' Mega Camerupt awards three prizes on knockout',()=>{const {s,us,them}=scene(side,'me1-1');us.active.energy={Grass:1};them.active=slot('me1-22','target');them.active.damage=330;them.prizesTaken=0;us.prizes=Array.from({length:6},(_,i)=>ref('me1-1','prize'+i));attack(s,side,0);const ko=s.log.find(x=>x.type==='ko'&&x.cardId==='me1-22');assert.equal(ko?.awarded,3);});
 test(side+' Camerupt burn bonus is conditional',()=>{for(const burn of [false,true]){const {s,us,them}=scene(side,'me1-22');us.active.energy={Fire:1};them.active=slot('sv10-81','target');them.active.conditions=burn?{burn:true}:{};attack(s,side,0);assert.equal(them.active.damage,burn?260:80);}});
 test(side+' Lucario Aura Jab recovers only Fighting Energy to the bench',()=>{const {s,us,them}=scene(side,'me1-188');us.active.energy={Fighting:1};us.energyDiscard={Fighting:3,Water:2};them.active=slot('sv10-81','target');attack(s,side,0);assert.equal(us.bench.reduce((n,p)=>n+Number(p.energy.Fighting||0),0),3);assert.equal(us.active.energy.Fighting,1);assert.equal(us.energyDiscard.Water,2);});
 test(side+' Kadabra evolution draws two',()=>{const {s,us}=scene(side,'me1-54');us.hand=[ref('me1-55','evo')];act(s,side,a=>a.type==='evolve'&&a.cardId==='me1-55');finish(s);assert.equal(us.hand.length,2);});
 test(side+' Mega Latias discards all attached Energy',()=>{const {s,us,them}=scene(side,'me1-181');us.active.energy={Fire:1,Psychic:1,Water:2};them.active=slot('me1-22','target');attack(s,side,1);assert.equal(them.active.damage,300);assert.equal(Object.values(us.active.energy).reduce((a,b)=>a+b,0),0);});
}
test('legacy XY Mega still ends its turn after evolving',()=>{const {s,us}=scene('player','xy10-83');us.hand=[ref('xy10-69','legacy-evo')];act(s,'player',a=>a.type==='evolve'&&a.cardId==='xy10-69');assert.equal(us.active.cardId,'xy10-69');assert.ok(s.log.some(x=>x.type==='megaEvolutionEndTurn'));assert.notEqual(s.activeSide,'player');});
