'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-mcdonalds');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const sets=['mcd17','mcd18','mcd19','mcd21','mcd22'];
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N',Fairy:'Y'};
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless','Metal'].includes(t));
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
test('all 76 later prints are distinct, complete and supported',()=>{
 const counts=[12,12,12,25,15];assert.equal(pre.CARDS.filter(c=>sets.includes(c.setId)).length,76);assert.equal(new Set(pre.CARDS.filter(c=>sets.includes(c.setId)).map(c=>c.id)).size,76);
 for(let i=0;i<sets.length;i++){const id=sets[i],rows=require('../data/classic/'+id+'-print-compact.json');assert.equal(rows.length,counts[i]);assert.equal(data.SETS.find(s=>s.id===id).complete,true);for(const r of rows){const c=data.cardById(r.id);assert.ok(c?.battleEnabled&&c.deckEligible);assert.equal(c.setId,id);assert.equal(c.hp,r.hp);assert.equal(c.name,r.name);assert.deepEqual(c.types,r.types);assert.equal(c.evolvesFrom,r.evolvesFrom);assert.deepEqual(c.attacks.map(({effect,...a})=>a),r.attacks);assert.deepEqual(c.abilities.map(({effect,...a})=>a),r.abilities);for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[]);}}
});
test('new collection identities resolve by canonical ID and numbered artwork',()=>{const p=data.projectOwnedCards([{id:'library:mcd21-25',count:1},{id:'holo',setId:'mcd21',number:'25/25',count:2},{id:'other',setId:'mcd22',number:'02/15',count:1}]);assert.deepEqual(p.map(x=>[x.gameplayId,x.quantity]),[['mcd21-25',3],['mcd22-2',1]]);});
for(const side of ['player','opponent']){
 test(side+' Signs of Evolution searches the three named Pokemon',()=>{const {s,us}=scene(side,'mcd18-9');us.active.energy={Grass:1};us.deck=['sm1-94','sm1-95','sm1-96','sm1-9'].map((id,i)=>ref(id,'search-'+i));attack(s,side,0);assert.deepEqual(us.hand.map(x=>x.cardId).sort(),['sm1-94','sm1-95','sm1-96']);});
 test(side+' Sky Circus requires Bird Keeper this turn and respects printed cost otherwise',()=>{const {s,us}=scene(side,'mcd22-2');assert.equal(core.attackAvailability(s,side,0).cost,'CCC');us.sm10SupporterTurns={'Bird Keeper':s.turnNumber};assert.equal(core.attackAvailability(s,side,0).cost,'');assert.ok(core.legalActions(s,side).some(a=>a.type==='attack'));s.turnNumber++;assert.equal(core.attackAvailability(s,side,0).cost,'CCC');});
 test(side+' Eevee Energy Evolution preserves the McDonalds print in the stack',()=>{const {s,us}=scene(side,'mcd18-11');us.deck=[ref('sm1-80','dark-evo')];us.hand=[ref('lental-basic-darkness','basic-dark')];us.handEnergyUsed=false;act(s,side,a=>a.type==='attachSpecial'&&a.target==='active');finish(s);assert.equal(us.active.cardId,'sm1-80');assert.deepEqual(us.active.stack,['mcd18-11','sm1-80']);});
 test(side+' Tynamo Levitate permits retreat with one Energy',()=>{const {s,us}=scene(side,'mcd22-10');assert.equal(core.legalActions(s,side).some(a=>a.type==='retreat'),false);us.active.energy={Lightning:1};assert.ok(core.legalActions(s,side).some(a=>a.type==='retreat'));});
 test(side+' Iron Tail counts consecutive heads rather than adding printed base damage',()=>{const seen=new Set();for(let i=1;i<=40&&seen.size<3;i++){const {s,us,them}=scene(side,'mcd19-6');s.rngState=(i*2654435761)>>>0;s.rng=i;us.active.energy={Lightning:1};them.active=slot('me55-2','target');const t=them.active;attack(s,side,0);const c=s.log.find(e=>e.type==='coin'&&typeof e.heads==='number');assert.ok(c,JSON.stringify(s.log));seen.add(c.heads);assert.equal(t.damage,c.heads*20);}assert.ok(seen.size>=2);});
}
