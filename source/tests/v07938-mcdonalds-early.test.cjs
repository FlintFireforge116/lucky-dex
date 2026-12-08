'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-mcdonalds');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const sets=['mcd11','mcd12','mcd14','mcd15','mcd16'];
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
test('all 60 prints have independent identities, exact metadata and supported effects',()=>{
 assert.equal(pre.CARDS.filter(c=>sets.includes(c.setId)).length,60);assert.equal(new Set(pre.CARDS.filter(c=>sets.includes(c.setId)).map(c=>c.id)).size,60);
 for(const id of sets){const rows=require('../data/classic/'+id+'-print-compact.json');assert.equal(rows.length,12);assert.equal(data.SETS.find(s=>s.id===id).complete,true);for(const r of rows){const c=data.cardById(r.id);assert.ok(c?.battleEnabled&&c.deckEligible);assert.equal(c.setId,id);assert.equal(c.hp,r.hp);assert.deepEqual(c.types,r.types);assert.equal(c.evolvesFrom,r.evolvesFrom);assert.deepEqual(c.attacks.map(({effect,...a})=>a),r.attacks);for(const a of c.attacks)assert.deepEqual(fx.validateEffect(a.effect),[]);}}
});
test('collection identities remain separate even for identical attacks and holo variants',()=>{
 const p=data.projectOwnedCards([{id:'library:mcd15-6',count:1},{id:'mcd16-6',count:2},{id:'holo-variant',setId:'mcd15',number:'06/12',count:3}]);assert.deepEqual(p.map(x=>[x.gameplayId,x.quantity]),[['mcd15-6',4],['mcd16-6',2]]);assert.equal(data.cardById('mcd12-1').evolvesFrom,'Snivy');assert.equal(data.cardById('mcd12-8').attacks.length,2);
});
test('mixed set deck selection accepts all five sets and prevents promo-only random deck generation',()=>{
 const opp=require('../app/src/main/assets/tcg-classic-opponents');const b=require('../app/src/main/assets/tcg-classic-deck-builder');for(const id of sets){assert.ok(opp.SETS.includes(id));assert.ok(b.SET_IDS.includes(id));assert.equal(opp.generate({sets:[id],type:'Grass',seed:5}).ok,false);}
});
for(const side of ['player','opponent']){
 const seed=(s,i)=>{s.rngState=(i*2654435761)>>>0;s.rng=i;};
 test(side+' Epic Splash requires both heads',()=>{const seen=new Set();for(let i=1;i<=40&&seen.size<3;i++){const {s,us,them}=scene(side,'mcd16-4');seed(s,i);us.active.energy={Water:1};them.active=slot('me55-2','target');const t=them.active;attack(s,side,0);const c=s.log.find(e=>e.type==='coin'&&e.coins===2);assert.ok(c);seen.add(c.heads);assert.equal(t.damage,c.heads===2?30:0);}assert.equal(seen.size,3);});
 test(side+' Snivy Slam scales damage with two coin flips',()=>{const seen=new Set();for(let i=1;i<=40&&seen.size<3;i++){const {s,us,them}=scene(side,'mcd11-1');seed(s,i);us.active.energy={Grass:2};them.active=slot('me55-2','target');const t=them.active;attack(s,side,0);const c=s.log.find(e=>e.type==='coin'&&e.coins===2);assert.ok(c);seen.add(c.heads);assert.equal(t.damage,c.heads*20);}assert.equal(seen.size,3);});
 test(side+' Ember discards on tails only and preserves other Energy',()=>{const seen=new Set();for(let i=1;i<=40&&seen.size<2;i++){const {s,us}=scene(side,'mcd15-3');seed(s,i);us.active.energy={Fire:1,Water:2};const a=us.active;attack(s,side,0);seen.add(a.energy.Fire||0);assert.equal(a.energy.Water,2);}assert.deepEqual([...seen].sort(),[0,1]);});
 test(side+' Pignite and Electrike accelerate only their respective Energy type',()=>{for(const [id,type] of [['mcd12-4','Fire'],['mcd15-7','Lightning']]){const {s,us}=scene(side,id);us.active.energy={Water:1};us.energySupply=['Grass',type,'Psychic'];const a=us.active;attack(s,side,0);assert.equal(a.energy[type],1);assert.equal(a.energy.Water,1);assert.ok(us.energySupply.includes('Grass'));assert.ok(us.energySupply.includes('Psychic'));}});
 test(side+' Heartfelt Song discards Darkness and never other Energy',()=>{for(const has of [true,false]){const {s,us,them}=scene(side,'mcd16-8');us.active.energy={Fairy:1};them.active.energy={Water:2,...(has?{Darkness:2}:{})};const t=them.active;const foe=side==='player'?'opponent':'player';const before=t.damage;attack(s,side,1);assert.equal(t.energy.Water,2);assert.equal(t.energy.Darkness||0,has?1:0);assert.equal(t.damage,before);assert.equal(us.active.energy.Fairy,1);assert.equal(s.activeSide,foe);}});
 test(side+' Fairy Draining Kiss heals exactly 10',()=>{const {s,us,them}=scene(side,'mcd14-9');us.active.energy={Fairy:1};us.active.damage=20;const actor=us.active;them.active=slot('me55-2','target');const t=them.active;attack(s,side,0);assert.equal(actor.damage,10);assert.equal(t.damage,10);});
 test(side+' Act Tough only counts Darkness attached to Meowth',()=>{for(const has of [true,false]){const {s,us,them}=scene(side,'mcd16-11');us.active.energy={Fire:1,...(has?{Darkness:1}:{})};us.bench[0].energy={Darkness:3};them.active=slot('me55-2','target');const t=them.active;attack(s,side,0);assert.equal(t.damage,has?30:10);}});
 test(side+' Charge Beam can recover an Energy from discard on heads',()=>{let seen=false;for(let i=1;i<=40&&!seen;i++){const {s,us}=scene(side,'mcd11-10');seed(s,i);us.active.energy={Metal:1};us.energyDiscard={Water:1};us.discard=[ref('base1-102','discard-water')];const a=us.active;attack(s,side,0);seen=Number(a.energy.Water||0)===1;if(seen){assert.equal(a.energy.Metal,1);assert.ok(!us.discard.some(x=>x.uid==='discard-water'));}}assert.ok(seen);});
}
