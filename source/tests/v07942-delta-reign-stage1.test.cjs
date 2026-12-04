'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-delta-reign');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const rows=require('../data/classic/me6-stage1-compact.json');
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
const fs=require('node:fs'),path=require('node:path');
test('Delta Reign has 73 independent playable prints and exact bundled artwork',()=>{assert.equal(pre.CARDS.length,73);assert.equal(pre.SET.printedTotal,141);assert.equal(pre.SET.complete,false);assert.equal(pre.coverage().battleEnabled,73);assert.equal(new Set(pre.CARDS.map(c=>c.id)).size,73);for(const r of rows){const c=pre.cardById(r.id);assert.equal(data.cardById(c.id),c);assert.equal(c.hp,r.hp);assert.equal(c.rarity,r.rarity);assert.equal(c.image,r.image);assert.ok(fs.existsSync(path.join(__dirname,'../app/src/main/assets',c.image)));assert.equal(c.prizeCards,c.name.startsWith('Mega ')?3:c.name.endsWith(' ex')?2:1);for(const e of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(e.effect),[],c.id+' '+e.name);}});
test('alternate prints have identical mechanics but independent collector identity',()=>{for(const [b,a] of [[12,105],[18,106],[36,109],[66,112],[68,113],[78,114],[80,115],[82,116],[11,118],[29,120],[69,123],[11,135]]){const x=pre.cardById('me6-'+b),y=pre.cardById('me6-'+a);assert.notEqual(x.image,y.image);assert.deepEqual(x.attacks,y.attacks);assert.deepEqual(x.abilities,y.abilities);}});
test('bundled ownership aliases resolve without accepting unregistered prints',()=>{const p=data.projectOwnedCards([{id:'ME6-001',count:2},{id:'library:me06-001',count:1},{setId:'dlr',number:'001/103',count:1},{_libraryCanonicalId:'ME6-105',count:1},{id:'ME6-003',count:1}]);assert.deepEqual(p.map(x=>[x.gameplayId,x.quantity]),[['me6-1',4],['me6-105',1]]);});
for(const side of ['player','opponent']){
 test(side+' Mega Golisopod Finishing Blow deals 60 or 220',()=>{for(const damage of [0,10]){const {s,us,them}=scene(side,'me6-11');us.active.energy={Grass:1};them.active=slot('me6-29','t');them.active.damage=damage;const t=them.active;attack(s,side,0);assert.equal(t.damage-damage,damage?220:60);}});
 test(side+' Wishiwashi Oceanic Gain only heals itself once while Active',()=>{const {s,us}=scene(side,'me6-29');us.active.damage=80;us.bench[0].damage=60;act(s,side,a=>a.type==='ability');finish(s);assert.equal(us.active.damage,30);assert.equal(us.bench[0].damage,60);assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));});
 test(side+' Meowscarada Magical Bullet damages only eligible opposing Bench',()=>{const {s,us,them}=scene(side,'me6-14');us.active.energy={Grass:2};them.active=slot('me6-29','t');them.bench=[slot('me6-29','clean',0),slot('me6-29','damaged',1)];them.bench[1].damage=10;const clean=them.bench[0],damaged=them.bench[1];attack(s,side,0);assert.equal(clean.damage,0);assert.equal(damaged.damage,130);assert.equal(them.active.damage,120);});
 test(side+' Mega Malamar counts opposing Bench only',()=>{const {s,us,them}=scene(side,'me6-69');us.active.energy={Darkness:2};them.active=slot('me6-29','t');attack(s,side,0);assert.equal(them.active.damage,140);});
 test(side+' Liepard doubles opposing existing damage counters',()=>{const {s,us,them}=scene(side,'me6-65');us.active.energy={Darkness:1};them.active=slot('me6-29','t');them.active.damage=30;attack(s,side,0);assert.equal(them.active.damage,90);});
 test(side+' Surskit Multiply searches only Surskit',()=>{const {s,us}=scene(side,'me6-2');us.active.energy={Grass:1};us.bench=us.bench.slice(0,1);us.deck=[ref('me6-4','decoy'),ref('me6-2','one'),ref('me6-2','two'),ref('me6-4','decoy2')];const before=us.bench.length;attack(s,side,0);assert.equal(us.bench.length,before+2);assert.equal(us.bench.filter(x=>x.cardId==='me6-2').length,2);});
 test(side+' Darkrai accelerates exactly two Darkness Energy to self',()=>{const {s,us}=scene(side,'me6-63');us.active.energy={Darkness:1};us.energySupply=['Darkness','Fire','Darkness'];attack(s,side,0);assert.equal(us.active.energy.Darkness,3);assert.deepEqual(us.energySupply,['Fire']);});
 test(side+' Azurill attaches to Bench only with free attack',()=>{const {s,us}=scene(side,'me6-80');us.energySupply=['Fire'];attack(s,side,0);assert.equal(us.active.energy.Fire||0,0);assert.equal(us.bench.reduce((n,p)=>n+(p.energy.Fire||0),0),1);});
 test(side+' Pincurchin counts opposing field Energy not own Energy',()=>{const {s,us,them}=scene(side,'me6-36');us.active.energy={Grass:2};us.bench[0].energy={Fire:3};them.active=slot('me6-29','t');them.active.energy={Water:1};them.bench[0].energy={Water:2};attack(s,side,0);assert.equal(them.active.damage,120);});
 test(side+' Wimpod has free retreat only when opposing modern ex is present',()=>{const {s,us,them}=scene(side,'me6-10');them.active=slot('me6-1','target');them.bench=[slot('me6-4','b',0)];assert.ok(!core.legalActions(s,side).some(a=>a.type==='retreat'));them.bench[0]=slot('me6-29','ex',0);assert.ok(core.legalActions(s,side).some(a=>a.type==='retreat'));});
 test(side+' Altaria grants free retreat to Basics, not evolutions',()=>{const {s,us}=scene(side,'me6-1');us.bench=[slot('me6-82','alt',0)];assert.ok(core.legalActions(s,side).some(a=>a.type==='retreat'));us.active=slot('me6-13','evolved');assert.ok(!core.legalActions(s,side).some(a=>a.type==='retreat'));});
}

