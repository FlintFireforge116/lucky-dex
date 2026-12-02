'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const effects=require('../app/src/main/assets/tcgp-battle-effects'),snap=require('../app/src/main/assets/tcg-classic-snap99'),data=require('../app/src/main/assets/tcg-classic-battle-data'),core=require('../app/src/main/assets/tcgp-battle-core');
const deck=[...Array(4).fill('sv1-30'),...Array(4).fill('sv1-32'),...Array(4).fill('sv1-33'),...Array(4).fill('sv1-36'),...Array(4).fill('sv1-188'),...Array(4).fill('sv1-180'),...Array(4).fill('sv1-189'),...Array(2).fill('sv1-194')];
const ref=(cardId,uid)=>({cardId,uid});
function scene(side,id,foeId='sv8-133'){const foe=side==='player'?'opponent':'player',s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:32,firstSide:side,playerEnergyTypes:['Fighting','Fire'],opponentEnergyTypes:['Fighting','Fire']});s.phase='battle';s.activeSide=side;s.turnNumber=8;for(const who of [side,foe]){const b=s.sides[who];b.turnCount=4;b.active=core.makePokemonSlot(who===side?id:foeId,1,who+'a');b.active.energy={Fighting:4,Fire:4};b.bench=[{...core.makePokemonSlot('sv1-36',1,who+'b'),benchSlot:0}];}return {s,foe,us:s.sides[side],them:s.sides[foe]};}
function act(s,side,pred){const a=core.legalActions(s,side).find(pred);assert.ok(a,JSON.stringify(core.legalActions(s,side)));core.applyAction(s,side,a);}
function finish(s){for(let i=0;i<20&&s.phase==='effectChoice';i++)act(s,s.choiceSide,a=>a.type==='effectChoice'&&!a.choiceSkip);assert.notEqual(s.phase,'effectChoice');}
function attack(s,side,i,pred=()=>true){act(s,side,a=>a.type==='attack'&&a.attackIndex===i&&pred(a));finish(s);}
function bench(b,id,i,uid){const p={...core.makePokemonSlot(id,1,uid),benchSlot:i};b.bench.push(p);return p;}
test('stage 2 cards remain registered and catalogue gates are preserved',()=>{for(const id of ['016','084','050','051','078','059'])assert.ok(snap.cardById('SNAP99-'+id));for(const c of snap.CARDS)for(const a of c.attacks||[])assert.deepEqual(effects.validateEffect(a.effect),[]);for(const c of snap.DESIGN)assert.equal(data.isBattleEnabled(c.id),!!c.battleReady);});
for(const side of ['player','opponent']){
 test(side+' Pidgey counts only other Whirlwind Pidgey across both fields and confuses',()=>{const {s,us,them}=scene(side,'SNAP99-016');bench(us,'SNAP99-016',1,'p1');bench(them,'SNAP99-016',1,'p2');bench(us,'base1-57',2,'cross');bench(them,'ecard1-123',2,'other');const d=them.active;attack(s,side,0);assert.equal(d.damage,40);assert.equal(d.conditions.confusion,true);});
 test(side+' Dugtrio counts allied Bench only',()=>{const {s,us,them}=scene(side,'SNAP99-051');bench(us,'SNAP99-051',1,'d1');bench(us,'SNAP99-050',2,'d2');bench(them,'SNAP99-051',1,'d3');const d=them.active;attack(s,side,0);assert.equal(d.damage,120);});
 test(side+' Doduo Squawk bottoms exactly one random card without shuffling',()=>{const {s,them}=scene(side,'SNAP99-084');them.hand=[ref('sv1-180','h1'),ref('sv1-188','h2'),ref('sv1-189','h3')];const before=them.deck.map(x=>x.uid);attack(s,side,0);assert.ok(['h1','h2','h3'].includes(them.deck.at(-1).uid));assert.equal(them.hand.filter(x=>['h1','h2','h3'].includes(x.uid)).length,2);assert.deepEqual(them.deck.slice(0,-1).map(x=>x.uid),before.slice(1));});
 test(side+' Doduo Trample hits Active and all opposing Bench only',()=>{const {s,us,them}=scene(side,'SNAP99-084');bench(them,'sv1-36',1,'target2');const d=them.active,bs=[...them.bench];attack(s,side,1);assert.equal(d.damage,20);assert.deepEqual(bs.map(x=>x.damage),[20,20]);assert.equal(us.bench[0].damage,0);});
 test(side+' Diglett Corkscrew Dig can select Active',()=>{const {s,them}=scene(side,'SNAP99-050');const d=them.active;attack(s,side,1,a=>a.target==='opponentActive');assert.equal(d.damage,40);assert.equal(them.bench[0].damage,0);});
 test(side+' Diglett Corkscrew Dig can select Bench',()=>{const {s,them}=scene(side,'SNAP99-050');const d=them.bench[0];attack(s,side,1,a=>a.target==='opponentBench');assert.equal(d.damage,40);assert.equal(them.active.damage,0);});
 test(side+' Diglett Burrow prevents Basic damage',()=>{const {s,foe,us}=scene(side,'SNAP99-050','sv1-30');const d=us.active;attack(s,side,0);attack(s,foe,0);assert.equal(d.damage,0);});
 test(side+' Diglett Burrow does not prevent evolved attacker damage',()=>{const {s,foe,us}=scene(side,'SNAP99-050','SNAP99-059');const d=us.active;attack(s,side,0);attack(s,foe,1);assert.ok(d.damage>=60);});
}

for(const side of ['player','opponent']){
 test(side+' Trample respects Tera Bench protection',()=>{const {s,them}=scene(side,'SNAP99-084');const protectedSlot=bench(them,'sv8-133',1,'tera');attack(s,side,1);assert.equal(them.active.damage,20);assert.equal(them.bench[0].damage,20);assert.equal(protectedSlot.damage,0);});
 test(side+' Corkscrew Dig respects Tera Bench protection',()=>{const {s,them}=scene(side,'SNAP99-050');const protectedSlot=bench(them,'sv8-133',1,'tera');attack(s,side,1,a=>a.target==='opponentBench'&&Number(a.benchIndex)===1);assert.equal(protectedSlot.damage,0);assert.equal(them.active.damage,0);});
 test(side+' Pidgey alone deals its printed 10',()=>{const {s,them}=scene(side,'SNAP99-016');attack(s,side,0);assert.equal(them.active.damage,10);});
 test(side+' Squawk works with empty opposing hand',()=>{const {s,them}=scene(side,'SNAP99-084');them.hand=[];const before=them.deck.map(x=>x.uid);attack(s,side,0);assert.deepEqual(them.deck.map(x=>x.uid),before.slice(1));});
}
