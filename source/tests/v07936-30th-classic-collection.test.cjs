'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-30th-classic-collection');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const rows=require('../data/classic/me55c-print-compact.json');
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
test('27 independent reprints, exact original rules and no premature completion',()=>{
 assert.equal(pre.CARDS.length,27);assert.equal(pre.SET.printedTotal,30);assert.equal(pre.SET.complete,false);
 for(const row of rows){const c=data.cardById(row.id),original=data.cardById(row.original);assert.ok(c?.battleEnabled,row.id);assert.equal(c.reprintOf,original.id);assert.equal(c.hp,original.hp);assert.equal(c.stage,original.stage);assert.equal(data.prizeValue(c),data.prizeValue(original));assert.deepEqual(c.types,original.types);assert.deepEqual(c.attacks?.map(a=>[a.name,a.cost,a.damage]),original.attacks?.map(a=>[a.name,a.cost,a.damage]));assert.equal(c.image,`https://images.scrydex.com/pokemon/${c.id}/small`);for(const e of [...(c.attacks||[]),...(c.abilities||[]),...(c.effect?[c]:[])])assert.deepEqual(fx.validateEffect(e.effect),[],c.id);}
 for(const id of ['me55c-11g','me55c-106m','me55c-41'])assert.equal(pre.cardById(id),null);
});
test('Owned prints stay independent, including colliding 106 collector numbers',()=>{
 const cards=data.projectOwnedCards([{id:'me55c-106',count:2},{id:'me55c-106p',count:1},{id:'30th-c-003',setId:'30th-c',name:'Metagross',count:3},{id:'30th-c-016',setId:'30th-c',name:'Darkrai & Cresselia LEGEND',image:'https://images.scrydex.com/pokemon/me55c-99/large',count:1},{id:'30th-c-017',setId:'30th-c',name:'Darkrai & Cresselia LEGEND',image:'https://images.scrydex.com/pokemon/me55c-100/small',count:2}]);
 assert.deepEqual(Object.fromEntries(cards.map(c=>[c.gameplayId,c.quantity])),{'me55c-106':2,'me55c-106p':1,'me55c-11':3,'me55c-99':1,'me55c-100':2});
 assert.equal(data.projectOwnedCards([{id:'30th-c-016',setId:'30th-c',name:'Darkrai & Cresselia LEGEND'}]).length,0);
});
for(const side of ['player','opponent']){
 test(side+' Pikachu Gnaw does printed damage',()=>{const {s,us,them}=scene(side,'me55c-58');us.active.energy={Colorless:1};them.active=slot('me55-2','target');const target=them.active;attack(s,side,0);assert.equal(target.damage,10);});
 test(side+' both LEGEND halves required and occupy one bench slot',()=>{const {s,us}=scene(side,'me55c-58');us.bench=[];us.hand=[ref('me55c-99','left')];assert.ok(!core.legalActions(s,side).some(a=>a.type==='legendBench'));us.hand.push(ref('hgss4-100','original'));assert.ok(!core.legalActions(s,side).some(a=>a.type==='legendBench'));us.hand.push(ref('me55c-100','right'));act(s,side,a=>a.type==='legendBench');assert.equal(us.bench.length,1);assert.deepEqual(us.bench[0].stack,['me55c-99','me55c-100']);assert.deepEqual(us.hand.map(c=>c.uid),['original']);});
 test(side+' Gengar Catastrophe sends knocked-out Pokémon to Lost Zone',()=>{const {s,us,them}=scene(side,'me55c-94');us.active.energy={Psychic:2};them.active=slot('me55-22','target');them.active.damage=20;attack(s,side,1);assert.ok(them.lostZone?.some(r=>r.cardId==='me55-22'),JSON.stringify(s.log.slice(-10)));});
 test(side+' Zacian V attack locks itself for next turn',()=>{const {s,us,them}=scene(side,'me55c-138');us.active.energy={Metal:3};them.active=slot('me55-2','target');them.active.energy={Grass:6};const target=them.active;attack(s,side,0);assert.equal(target.damage,230);assert.ok(s.modifiers?.some(m=>m.action==='attack')||s.log.some(e=>e.type==='lock')||us.active.attackLockUntil||us.active.locks,JSON.stringify({log:s.log.slice(-10),active:us.active,mods:s.modifiers}));});
}
for(const side of ['player','opponent']){
 test(side+' Scizor Danger Perception counts remaining HP',()=>{const {s,us}=scene(side,'me55c-108');us.active.damage=50;assert.equal(fx.modifierAmount(s,side,us.active,'attackDamage',data.cardById),0);us.active.damage=60;assert.equal(fx.modifierAmount(s,side,us.active,'attackDamage',data.cardById),40);});
 test(side+' Arceus Starbirth is a single VSTAR power',()=>{const {s,us}=scene(side,'me55c-123');const a=core.legalActions(s,side).find(a=>a.type==='ability'&&a.abilityIndex===0);assert.ok(a,JSON.stringify(core.legalActions(s,side)));core.applyAction(s,side,a);finish(s);assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'&&a.abilityIndex===0));});
}
for(const side of ['player','opponent']) test(side+' Crystal Lugia changes type only on matching physical Energy attachment',()=>{const {s,us}=scene(side,'me55c-149');us.hand=[ref('ecard1-161','fire')];us.active.energy={};assert.deepEqual(fx.effectiveTypes(s,side,us.active,data.cardById),['Colorless']);act(s,side,a=>a.type==='attachSpecial'&&a.cardId==='ecard1-161'&&a.target==='active');assert.deepEqual(fx.effectiveTypes(s,side,us.active,data.cardById),['Fire']);assert.equal(us.active.typeOverride.expiresTurn,s.turnNumber);});
