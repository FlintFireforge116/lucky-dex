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
function attack(s,side,index,choose){act(s,side,a=>a.type==='attack'&&a.attackIndex===index);finish(s,choose);}
function play(s,side,us,id){us.hand=[ref(id,'trainer')];act(s,side,a=>a.type==='trainer'&&a.cardId===id);finish(s);}


const ids=[5,6,18,20,22,26,27,...Array.from({length:18},(_,i)=>37+i)];
const id=n=>'mep-'+n;
test('48 MEP prints; stage 2 identities, legality, effects and pool isolation',()=>{
 assert.deepEqual(data.coverage().megaPromos,{total:117,enabled:48,indexed:83});
 const rows=ids.map(n=>({gameplayId:id(n),quantity:4}));assert.deepEqual(O.expertPoolRows(rows,true),[]);assert.equal(O.expertPoolRows(rows,false),rows);
 for(const n of ids){const c=data.cardById(id(n));assert.ok(c.battleEnabled&&c.deckEligible);assert.equal(c.number,String(n));assert.ok(B.allowedInSetPool(c,['mep','me1']));for(const a of c.attacks)assert.deepEqual(fx.validateEffect(a.effect),[]);for(const r of [{id:id(n)},{id:'mebsp-'+String(n).padStart(3,'0')},{id:'library:mep:'+n},{_librarySetKey:'mebsp',localId:String(n).padStart(3,'0')}])assert.equal(data.projectOwnedCards([{...r,quantity:1}])[0]?.gameplayId,id(n));}
 for(const [n,src] of [[22,'me2-19'],[26,'me2-40'],[27,'me2-55']]){const c=data.cardById(id(n)),o=data.cardById(src);assert.deepEqual(c.attacks,o.attacks);assert.equal(c.reprintOf,src);assert.notEqual(c.image,o.image);}
});
for(const side of ['player','opponent']){
 test(side+' starter attacks: cost and damage for every print',()=>{for(const n of ids.filter(n=>n>=37)){const {s,us,them}=scene(side,id(n)),c=data.cardById(id(n)),a=c.attacks[0];const target=them.active;target.cardId='me1-100';us.active.energy={};for(const ch of a.cost){const type=Object.keys(codes).find(t=>codes[t]===ch);us.active.energy[type]=(us.active.energy[type]||0)+1;}assert.ok(core.legalActions(s,side).some(x=>x.type==='attack'&&x.attackIndex===0),c.name);attack(s,side,0);assert.ok(target.damage>=0);if(a.effect.type==='noop')assert.equal(target.damage,a.damage,c.name);}});
 test(side+' Leech Seed heals ten',()=>{const {s,us,them}=scene(side,id(37));us.active.energy={Grass:1};us.active.damage=30;them.active=slot('me1-100','neutral');attack(s,side,0);assert.equal(us.active.damage,20);assert.equal(them.active.damage,10);});
 test(side+' Ember discards exactly one Energy',()=>{for(const n of [38,50]){const {s,us}=scene(side,id(n));us.active.energy={Fire:2,Water:1};attack(s,side,0);assert.equal(Object.values(us.active.energy).reduce((a,b)=>a+b,0),2);}});
 test(side+' coin damage matches logged heads',()=>{for(const [n,energy,base,per] of [[41,{Colorless:2},0,20],[51,{Water:1,Colorless:1},10,30],[53,{Fire:1,Colorless:1},0,20]]){const {s,us,them}=scene(side,id(n));us.active.energy=energy;attack(s,side,0);const rolls=s.log.filter(e=>e.type==='coin').flatMap(e=>e.results||[e.heads]);assert.ok(rolls.length);assert.equal(them.active.damage,base+per*rolls.filter(Boolean).length);}});
 test(side+' Pull chooses opposing Bench on heads only',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,id(5));us.active.energy={Psychic:1};us.sm12WillTurn=s.turnNumber;us.sm12WillResult=heads;if(!heads)us.dp2ForceTailsUntil=s.turnNumber;const old=them.active.uid;act(s,side,a=>a.type==='attack'&&a.attackIndex===0);if(heads)assert.equal(s.choiceSide,side);finish(s,cs=>cs.find(a=>a.choiceBenchIndex===1));assert.equal(them.active.uid,heads?(side==='player'?'opponent':'player')+'c':old);}});
 test(side+' Balloon Return returns evolution and attachments',()=>{const {s,us,them}=scene(side,id(6));us.active.stack=[id(5),id(6)];us.active.energy={Psychic:2};us.active.specialEnergy=[ref('zsv10pt5-86','special')];const old=us.active.uid;attack(s,side,1);assert.equal(them.active.damage,110);assert.notEqual(us.active?.uid,old);for(const cardId of [id(5),id(6),'zsv10pt5-86'])assert.ok(us.hand.some(r=>r.cardId===cardId));assert.equal(us.hand.filter(r=>data.cardById(r.cardId)?.basicEnergy).length,2);});
 test(side+' Collect draws one',()=>{const {s,us}=scene(side,id(18));us.active.energy={Colorless:1};attack(s,side,0);assert.equal(us.hand.length,1);});
}
for(const side of ['player','opponent']){
 test(side+' Bubble applies paralysis only on heads',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,id(39));us.active.energy={Water:1};us.sm12WillTurn=s.turnNumber;us.sm12WillResult=heads;if(!heads)us.dp2ForceTailsUntil=s.turnNumber;attack(s,side,0);assert.equal(s.log.some(e=>e.type==='status'&&e.status==='paralysis'),heads);}});
 test(side+' Burn and confusion applied by correct attacks',()=>{for(const [n,energy,status] of [[44,{Fire:2},'burn'],[45,{Water:2},'confusion'],[6,{Psychic:1},'confusion']]){const {s,us}=scene(side,id(n));us.active.energy=energy;attack(s,side,0);assert.ok(s.log.some(e=>e.type==='status'&&e.status===status),status);}});
}
