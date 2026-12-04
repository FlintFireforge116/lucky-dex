'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-mega-evolution');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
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
const ids=new Set('38,87,117,129,132,141,148,176,186'.split(',').map(n=>'me1-'+n));
test('9 new prints match canonical metadata',()=>{const selected=rows.filter(c=>ids.has(c.id));assert.equal(selected.length,9);const canon=selected.map(c=>[c.id,c.number,c.name,c.rarity,c.image,c.imageLarge,c.subtypes,+c.hp||null,c.types||[],c.evolvesFrom||null,c.retreat||0,c.weakness||null,c.weaknessValue||null,c.resistance||null,c.resistanceValue||null,c.attacks?.map(a=>[a.name,a.cost,a.damage,a.text])||[],c.abilities?.map(a=>[a.name,a.text,a.type])||[],c.kind==='trainer'?c.rules:[]]);let h=2166136261;const str=JSON.stringify(canon);for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619)>>>0;assert.equal(h.toString(16).padStart(8,'0'),'0c3b2d13');for(const c of selected){assert.ok(pre.cardById(c.id).battleEnabled,c.id);assert.equal(data.cardById(c.id),pre.cardById(c.id));}});
for(const side of ['player','opponent']){
 test(side+' Forest allows same-turn Grass evolution except first turn',()=>{const {s,us}=scene(side,'me1-1');s.stadium={cardId:'me1-117',uid:'forest',ownerSide:side};us.hand=[ref('me1-2','ivysaur')];us.active.playedOnSideTurn=4;assert.ok(core.legalActions(s,side).some(a=>a.type==='evolve'));us.turnCount=1;us.active.playedOnSideTurn=1;assert.ok(!core.legalActions(s,side).some(a=>a.type==='evolve'));us.turnCount=4;us.active=slot('me1-23','litleo');us.active.playedOnSideTurn=4;us.hand=[ref('me1-24','pyroar')];assert.ok(!core.legalActions(s,side).some(a=>a.type==='evolve'));});
 test(side+' Surfing Beach requires Water at both ends, once per turn',()=>{const {s,us}=scene(side,'me1-32');us.bench=[slot('me1-37','water',0),slot('me1-1','grass',1)];s.stadium={cardId:'me1-129',uid:'beach',ownerSide:side};act(s,side,a=>a.type==='stadiumAction');finish(s);assert.equal(us.active.uid,'water');assert.ok(!core.legalActions(s,side).some(a=>a.type==='stadiumAction'));});
 test(side+' Surfing Beach rejects non-Water Active',()=>{const {s,us}=scene(side,'me1-1');us.bench=[slot('me1-37','water',0)];s.stadium={cardId:'me1-129',uid:'beach',ownerSide:side};assert.ok(!core.legalActions(s,side).some(a=>a.type==='stadiumAction'));});
 test(side+' Wally heals only damaged modern Mega and returns basic and special energy',()=>{const {s,us}=scene(side,'me1-100');us.active.damage=100;us.active.energy={Fire:2,Psychic:1};us.active.specialEnergy=[ref('zsv10pt5-86','special')];us.bench[0].damage=30;play(s,side,us,'me1-186');assert.equal(us.active.damage,0);assert.equal(us.bench[0].damage,30);assert.equal(Object.values(us.active.energy).reduce((a,b)=>a+b,0),0);assert.equal(us.active.specialEnergy.length,0);assert.ok(us.hand.some(r=>r.uid==='special'));assert.equal(us.hand.filter(r=>data.cardById(r.cardId)?.basicEnergy).length,3);});
 test(side+' Clawitzer reloads from hand after a switch',()=>{const {s,us}=scene(side,'me1-141');us.hand=[ref('me1-130','switch'),ref('base1-102','w1'),ref('base1-102','w2'),ref('base1-98','fire')];act(s,side,a=>a.type==='trainer'&&a.cardId==='me1-130');finish(s);const p=us.bench.find(p=>p.cardId==='me1-141');assert.equal(p.energy.Water,2);assert.ok(us.hand.some(r=>r.uid==='fire'));});
 test(side+' Wally is not legal on an undamaged Mega',()=>{const {s,us}=scene(side,'me1-100');us.hand=[ref('me1-132','wally')];us.active.energy={Fire:1};assert.ok(!core.legalActions(s,side).some(a=>a.type==='trainer'&&a.cardId==='me1-132'));});
 test(side+' Spiritomb does not counter when Active is not Darkness',()=>{const {s,us,them}=scene(side,'me1-77');us.active.energy={Fighting:2};them.active=slot('me1-1','grass');them.bench=[slot('me1-87','spirit',0)];attack(s,side,1);assert.equal(us.active.damage,0);});
 test(side+' Spiritomb counters on damage to Active Darkness even on KO',()=>{const {s,us,them}=scene(side,'me1-77');us.active.energy={Fighting:2};them.active=slot('me1-89','dark');them.bench=[slot('me1-87','spirit',0),slot('me1-148','spirit2',1)];attack(s,side,1);assert.equal(us.active.damage,20);});
}
