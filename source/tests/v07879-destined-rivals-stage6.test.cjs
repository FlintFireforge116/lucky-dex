'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-destined-rivals');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const rows=require('../scripts/sv10-stage6-rows.json');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N'};
const ref=(cardId,uid)=>({cardId,uid});
const slot=(id,uid,benchSlot)=>({...core.makePokemonSlot(id,1,uid),...(benchSlot===undefined?{}:{benchSlot})});
const deck=[...Array(4).fill('sv1-30'),...Array(4).fill('sv1-32'),...Array(4).fill('sv1-33'),...Array(4).fill('sv1-36'),...Array(4).fill('sv1-188'),...Array(4).fill('sv1-180'),...Array(4).fill('sv1-189'),...Array(2).fill('sv1-194')];
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless'].includes(t));
function scene(side,id,enemy='sv8-133'){
 const foe=side==='player'?'opponent':'player',s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:32,firstSide:side,playerEnergyTypes:types,opponentEnergyTypes:types});
 s.phase='battle';s.activeSide=side;s.turnNumber=8;
 for(const who of [side,foe]){const b=s.sides[who];b.turnCount=4;b.active=slot(who===side?id:enemy,who+'a');b.active.energy=Object.fromEntries(types.map(t=>[t,4]));// Ordinary Zarude is a valid damage target; Tera Exeggutor has printed Bench immunity.
 b.bench=[slot('sv8-11',who+'b',0),slot('sv8-11',who+'c',1)];}
 return {s,us:s.sides[side],them:s.sides[foe]};
}
function act(s,side,pred){const a=core.legalActions(s,side).find(pred);assert.ok(a,JSON.stringify(core.legalActions(s,side)));core.applyAction(s,side,a);}
function finish(s){for(let i=0;i<20&&s.phase==='effectChoice';i++){const who=s.choiceSide;act(s,who,a=>a.type==='effectChoice'&&!a.choiceSkip);}assert.notEqual(s.phase,'effectChoice');}
test('all ten added prints retain distinct IDs, exact costs, rules and implemented descriptors',()=>{
 assert.equal(pre.coverage().total,244);assert.ok(pre.coverage().battleEnabled>=114);assert.deepEqual(pre.coverage().disabled,[]);
 for(const p of rows){const c=pre.cardById(p.id);assert.ok(c?.battleEnabled,p.id);assert.equal(data.cardById(p.id),c);assert.equal(c.name,p.name);assert.equal(c.image,p.image);assert.equal(c.rarity,p.rarity);
 if(p.kind==='trainer'){assert.equal(c.text,p.rules[0]);assert.ok(fx.supportsEffect(c.effect));}else{assert.equal(c.hp,p.hp);assert.equal(c.evolvesFrom,p.evolvesFrom);for(const [i,a] of p.attacks.entries()){assert.equal(c.attacks[i].text,a.text);assert.equal(c.attacks[i].cost,a.cost.map(t=>codes[t]).join(''));assert.ok(fx.supportsEffect(c.attacks[i].effect));}}}
 for(const [a,b] of [['sv10-186','sv10-12'],['sv10-222','sv10-167']]){const x=pre.cardById(a),y=pre.cardById(b);assert.notEqual(x.image,y.image);assert.deepEqual(x.attacks,y.attacks);assert.deepEqual(x.abilities,y.abilities);assert.deepEqual(x.effect,y.effect);}
});
for(const side of ['player','opponent']){
 test(side+' Dwebble evolves into its actual deck Crustle',()=>{const {s,us}=scene(side,'sv10-11');us.deck=[ref('sv10-12','crustle'),ref('sv10-90','other')];act(s,side,a=>a.type==='attack');finish(s);assert.equal(us.active.cardId,'sv10-12');assert.ok(!us.deck.some(r=>r.uid==='crustle'));});
 test(side+' Milotic damages both opposing Bench slots and not its own',()=>{const {s,us,them}=scene(side,'sv10-53');const b=them.bench.slice(),own=us.bench.slice();act(s,side,a=>a.type==='attack');finish(s);assert.deepEqual(b.map(x=>x.damage),[30,30]);assert.deepEqual(own.map(x=>x.damage),[0,0]);});
 test(side+' Manectric Flash Impact damages exactly one own Bench',()=>{const {s,us,them}=scene(side,'sv10-76');const b=us.bench.slice(),enemy=them.bench.slice();act(s,side,a=>a.type==='attack'&&a.attackIndex===1);finish(s);assert.deepEqual(b.map(x=>x.damage).sort((a,b)=>a-b),[0,40]);assert.deepEqual(enemy.map(x=>x.damage),[0,0]);});
 test(side+' Aqua Split respects Tera Bench protection while damaging an ordinary target',()=>{const {s,them}=scene(side,'sv10-53');them.bench=[slot('sv8-11','ordinary',0),slot('sv8-133','tera',1)];assert.equal(data.cardById('sv8-11').tera,false);assert.equal(data.cardById('sv8-133').tera,true);const b=them.bench.slice();act(s,side,a=>a.type==='attack');finish(s);assert.deepEqual(b.map(x=>x.damage),[30,0]);});
 test(side+' Flash Impact cannot damage a friendly Tera Pokemon on the Bench',()=>{const {s,us}=scene(side,'sv10-76');us.bench=[slot('sv8-133','tera',0)];const b=us.bench[0];act(s,side,a=>a.type==='attack'&&a.attackIndex===1);finish(s);assert.equal(b.damage,0);});
 test(side+' Primeape switches a real opponent Bench target and hits the new Active',()=>{const {s,them}=scene(side,'sv10-91');const original=them.active;them.bench=[slot('sv10-12','target',0)];act(s,side,a=>a.type==='attack');finish(s);assert.equal(them.active.uid,'target');assert.equal(them.active.damage,30);assert.equal(original.damage,0);});
 test(side+' Judge reprint gives both players four cards',()=>{const {s,us,them}=scene(side,'sv10-11');us.hand=[ref('sv10-222','judge'),ref('sv10-90','old')];them.hand=[ref('sv10-90','foeold')];us.deck=Array.from({length:8},(_,i)=>ref('sv10-90','u'+i));them.deck=Array.from({length:8},(_,i)=>ref('sv10-90','t'+i));act(s,side,a=>a.type==='trainer'&&a.cardId==='sv10-222');finish(s);assert.equal(us.hand.length,4);assert.equal(them.hand.length,4);});
 test(side+' Jamming Tower alternate print suppresses real attached Tool effects',()=>{const {s,us}=scene(side,'sv4-123');us.active.tool=ref('sv4-159','capsule');assert.equal(fx.toolEffectsSuppressed(s,data.cardById,us.active),false);for(const id of ['sv6-153','sv10-243']){s.stadium=ref(id,'tower');assert.equal(fx.toolEffectsSuppressed(s,data.cardById,us.active),true);}s.stadium=null;assert.equal(fx.toolEffectsSuppressed(s,data.cardById,us.active),false);});
 test(side+' Levincia reprint returns only Basic Lightning Energy and is once per turn',()=>{const {s,us}=scene(side,'sv10-11');s.stadium=ref('sv10-244','levincia');us.hand=[];us.discard=[ref('base1-100','light1'),ref('base1-100','light2'),ref('base1-99','grass')];act(s,side,a=>a.type==='stadiumAction');finish(s);assert.deepEqual(us.hand.map(x=>x.uid).sort(),['light1','light2']);assert.deepEqual(us.discard.map(x=>x.uid),['grass']);assert.ok(!core.legalActions(s,side).some(x=>x.type==='stadiumAction'));});
 test(side+' Crustle prevents attack damage from ex but not ordinary Pokemon',()=>{for(const [id,index,expected] of [['sv10-104',0,0],['sv10-2',1,30]]){const {s,them}=scene(side,id,'sv10-12');const d=them.active;act(s,side,a=>a.type==='attack'&&a.attackIndex===index);finish(s);assert.equal(d.damage,expected);}});
 test(side+' Crustle ability descriptor is identical to verified Safeguard',()=>{const old=data.cardById('sv8pt5-40');assert.deepEqual(pre.cardById('sv10-12').abilities[0].effect,old.abilities.find(x=>x.name==='Safeguard').effect);});
}
