'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-pokemon-go');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const rows=require('../data/classic/pgo-stage1-compact.json');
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
test('46 Pokémon GO collector prints are registered independently and support all declared effects',()=>{assert.equal(pre.CARDS.length,46);assert.equal(pre.SET.printedTotal,88);assert.equal(pre.SET.complete,false);assert.equal(new Set(pre.CARDS.map(c=>c.id)).size,46);assert.equal(data.SETS.find(s=>s.id==='pgo'),pre.SET);for(const r of rows){const c=data.cardById(r.id);assert.equal(c,pre.cardById(r.id));assert.equal(c.name,r.name);assert.equal(c.hp,r.hp);assert.deepEqual(c.types,r.types);assert.equal(c.stage,r.stage);assert.equal(c.rarity,r.rarity);assert.equal(c.imageLarge,`https://images.pokemontcg.io/pgo/${r.number}_hires.png`);if(r.attacks)assert.deepEqual(c.attacks.map(a=>[a.name,a.cost,a.damageText,a.text]),r.attacks);for(const e of [...(c.attacks||[]),...(c.abilities||[]),...(c.effect?[c]:[])])assert.deepEqual(fx.validateEffect(e.effect),[]);}});
test('Alternate artwork preserves separate ownership and exact battle effects',()=>{for(const [a,b] of [[30,72],[40,73],[40,74],[49,76],[78,84]]){const c=pre.cardById('pgo-'+a),r=pre.cardById('pgo-'+b);assert.notEqual(c.id,r.id);assert.notEqual(c.image,r.image);assert.deepEqual(c.attacks,r.attacks);assert.deepEqual(c.effect,r.effect);assert.equal(data.prizeValue(c),data.prizeValue(r));}const p=data.projectOwnedCards([{id:'pgo-30',count:1},{id:'library:pgo-030',count:2},{setId:'pgo',number:'072',count:1}]);assert.deepEqual(p.map(c=>[c.gameplayId,c.quantity]),[['pgo-30',3],['pgo-72',1]]);});
for(const side of ['player','opponent']){
 test(side+' Wartortle Hydro Pump counts Water, not other Energy',()=>{const {s,us,them}=scene(side,'pgo-16');us.active.energy={Water:2,Fire:1};attack(s,side,1);assert.equal(them.active.damage,70);});
 test(side+' Charmeleon Flamethrower discards Fire only',()=>{const {s,us,them}=scene(side,'pgo-9');us.active.energy={Fire:2,Water:2};attack(s,side,1);assert.equal(us.active.energy.Fire,1);assert.equal(us.active.energy.Water,2);assert.equal(them.active.damage,100);});
 test(side+' Pikachu Wild Charge applies recoil',()=>{const {s,us,them}=scene(side,'pgo-28');us.active.energy={Lightning:2,Fire:1};attack(s,side,0);assert.equal(us.active.damage,30);assert.equal(them.active.damage,90);});
 test(side+' Pupitar Crashing Bullet damages both Benches',()=>{const {s,us,them}=scene(side,'pgo-38');us.active.energy={Fire:1};attack(s,side,0);assert.equal(them.active.damage,20);for(const p of [...us.bench,...them.bench])assert.equal(p.damage,20);});
 test(side+' Onix Raging Swing counts self damage counters',()=>{const {s,us,them}=scene(side,'pgo-36');us.active.energy={Fighting:2,Water:2};us.active.damage=20;attack(s,side,1);assert.equal(them.active.damage,100);});
 test(side+' Sylveon Wonder Flash gains bonus only against Dragons',()=>{for(const [target,amount] of [['pgo-49',180],['sv10-104',90]]){const {s,us,them}=scene(side,'pgo-35');them.active=slot(target,'target');us.active.energy={Water:3};attack(s,side,1);assert.equal(them.active.damage,amount);}});
 test(side+' Alolan Raticate Super Fang leaves 10 HP',()=>{const {s,us,them}=scene(side,'pgo-42');us.active.energy={Darkness:3};them.active=slot('pgo-49','dragon');them.active.damage=30;attack(s,side,1);assert.equal(them.active.damage,220);});
 test(side+' Chansey and Blissey heal selected bench, not active',()=>{for(const [id,expected] of [['pgo-51',30],['pgo-52',0]]){const {s,us}=scene(side,id);us.active.energy={Water:1};us.active.damage=20;us.bench[0].damage=60;attack(s,side,0);assert.equal(us.bench[0].damage,expected);assert.equal(us.active.damage,20);assert.equal(us.bench[1].damage,0);}});
 test(side+' Wimpod Punk Out requires opposing Pokémon V',()=>{const {s,us,them}=scene(side,'pgo-25');assert.ok(!core.legalActions(s,side).some(a=>a.type==='retreat'));them.bench[0]=slot('pgo-49','v',0);assert.ok(core.legalActions(s,side).some(a=>a.type==='retreat'));});
 test(side+' Dragonite V Hyper Beam discards opposing Energy',()=>{const {s,us,them}=scene(side,'pgo-49');us.active.energy={Water:1,Lightning:1};them.active.energy={Water:1};attack(s,side,0);assert.equal(them.active.energy.Water||0,0);assert.equal(them.active.damage,60);});
 test(side+' Rare Candy evolves Pidove directly into Unfezant',()=>{const {s,us}=scene(side,'pgo-61');us.hand=[ref('pgo-69','candy'),ref('pgo-63','stage2')];act(s,side,a=>a.type==='trainer'&&a.cardId==='pgo-69');finish(s);assert.equal(us.active.cardId,'pgo-63');});
}
for(const side of ['player','opponent']){
 test(side+' Snorlax Block prevents opposing retreat only while Active',()=>{const {s,us,them}=scene(side,'pgo-1');us.active.energy={Fire:3};assert.ok(core.legalActions(s,side).some(a=>a.type==='retreat'));them.active=slot('pgo-55','snorlax');assert.ok(!core.legalActions(s,side).some(a=>a.type==='retreat'));them.bench[0]=them.active;them.bench[0].benchSlot=0;them.active=slot('pgo-1','other');assert.ok(core.legalActions(s,side).some(a=>a.type==='retreat'));});
 test(side+' Golisopod First Impression depends on movement this turn',()=>{for(const [moved,expected] of [[false,20],[true,110]]){const {s,us,them}=scene(side,'pgo-26');us.active.energy={Water:1};if(moved)us.active.movedToActiveTurn=s.turnNumber;attack(s,side,0);assert.equal(them.active.damage,expected);}});
 test(side+' Lunatone Moon Kinesis counts Psychic only',()=>{const {s,us,them}=scene(side,'pgo-34');us.active.energy={Psychic:2,Water:1};attack(s,side,1);assert.equal(them.active.damage,90);});
 test(side+' Mewtwo V Transfer Break moves one Energy onto a friendly bench',()=>{const {s,us,them}=scene(side,'pgo-30');us.active.energy={Psychic:3};attack(s,side,1);assert.equal(us.active.energy.Psychic,2);assert.equal(us.bench[0].energy.Psychic,1);assert.equal(them.active.damage,160);});
}
