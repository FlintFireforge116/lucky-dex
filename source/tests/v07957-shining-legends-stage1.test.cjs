'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-shining-legends');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const rows=require('../data/classic/sm35-stage1-compact.json');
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
test('Shining Legends 61 registered prints and canonical art identities',()=>{assert.ok(pre.CARDS.length>=61);assert.equal(pre.SET.printedTotal,81);assert.equal(pre.SET.complete,pre.CARDS.length===pre.SET.printedTotal);assert.equal(new Set(pre.CARDS.map(c=>c.id)).size,pre.CARDS.length);assert.equal(data.SETS.find(s=>s.id==='sm35'),pre.SET);for(const r of rows){const c=data.cardById(r.id);assert.equal(c,pre.cardById(r.id));assert.equal(c.name,r.name);assert.equal(c.hp,r.hp);assert.deepEqual(c.types,r.types);assert.equal(c.stage,r.stage);assert.equal(c.rarity,r.rarity);assert.equal(c.imageLarge,`https://images.pokemontcg.io/sm35/${r.number}_hires.png`);if(r.attacks)assert.deepEqual(c.attacks.map(a=>[a.name,a.cost,a.damageText,a.text]),r.attacks);for(const e of [...(c.attacks||[]),...(c.abilities||[]),...(c.effect?[c]:[])])assert.deepEqual(fx.validateEffect(e.effect),[]);}});
test('GX alternate prints remain independent and cost two prizes',()=>{for(const [a,b] of [[10,'10a'],[10,71],[10,74],[29,75],[39,72],[39,76],[39,78]]){const c=pre.cardById('sm35-'+a),r=pre.cardById('sm35-'+b);assert.notEqual(c.id,r.id);assert.notEqual(c.image,r.image);assert.deepEqual(c.attacks,r.attacks);assert.equal(data.prizeValue(c),2);assert.equal(data.prizeValue(r),2);}const p=data.projectOwnedCards([{id:'sm35-10',count:1},{id:'library:sm35-010',count:2},{setId:'sm35',number:'010a',count:1}]);assert.deepEqual(p.map(c=>[c.gameplayId,c.quantity]),[['sm35-10',3],['sm35-10a',1]]);});
for(const side of ['player','opponent']){
 test(side+' Raichu Powerful Spark counts Lightning across own board only',()=>{const {s,us,them}=scene(side,'sm35-29');us.active.energy={Lightning:2};us.bench[0].energy={Lightning:1,Fire:2};them.active.energy={Lightning:4};attack(s,side,0);assert.equal(them.active.damage,80);});
 test(side+' Entei Brave Burn targets a bench and spends GX power',()=>{const {s,us,them}=scene(side,'sm35-10');us.active.energy={Fire:3};attack(s,side,2);assert.equal(them.active.damage,0);assert.equal(them.bench[0].damage,150);assert.equal(them.bench[1].damage,0);assert.equal(us.gxAttackUsed,true);});
 test(side+' Mewtwo Full Burst counts all attached energy',()=>{const {s,us,them}=scene(side,'sm35-39');us.active.energy={Psychic:1,Fire:2};attack(s,side,0);assert.equal(them.active.damage,90);});
 test(side+' Reshiram Outrage scales with damage',()=>{const {s,us,them}=scene(side,'sm35-14');us.active.energy={Fire:2};us.active.damage=40;attack(s,side,0);assert.equal(them.active.damage,60);});
 test(side+' Incineroar Profane Punch requires damaged friendly bench',()=>{for(const [damage,expected] of [[0,50],[20,130]]){const {s,us,them}=scene(side,'sm35-17');us.active.energy={Fire:2};us.bench[1].damage=damage;attack(s,side,0);assert.equal(them.active.damage,expected);}});
 test(side+' Incineroar Flare Blitz discards Fire only',()=>{const {s,us,them}=scene(side,'sm35-17');us.active.energy={Fire:2,Water:1};attack(s,side,1);assert.equal(them.active.damage,180);assert.equal(us.active.energy.Fire||0,0);assert.equal(us.active.energy.Water,1);});
 test(side+' Keldeo Resolute Blade counts opposing bench',()=>{const {s,us,them}=scene(side,'sm35-26');us.active.energy={Water:2};attack(s,side,1);assert.equal(them.active.damage,60);});
 test(side+' Plusle requires Minun specifically on friendly Bench',()=>{for(const [id,expected] of [['sm35-34',60],['sm35-30',10]]){const {s,us,them}=scene(side,'sm35-33');us.active.energy={Lightning:1};us.bench[0]=slot(id,'partner',0);attack(s,side,0);assert.equal(them.active.damage,expected);}});
 test(side+' Shining Volcanion hits two distinct opposing targets',()=>{const {s,us,them}=scene(side,'sm35-27');us.active.energy={Water:3};attack(s,side,0);assert.deepEqual([them.active,...them.bench].map(p=>p.damage).sort((a,b)=>a-b),[0,50,50]);});
 test(side+' Shining Rayquaza Dragon Pulse mills its own deck only',()=>{const {s,us,them}=scene(side,'sm35-56');us.active.energy={Lightning:1};const top=us.deck.slice(0,2).map(r=>r.uid);attack(s,side,0);assert.ok(top.every(uid=>us.discard.some(r=>r.uid===uid)));assert.equal(them.active.damage,40);});
 test(side+' Ultra Ball requires two payments and searches Pokémon',()=>{const {s,us}=scene(side,'sm35-1');us.hand=[ref('sm35-68','ball'),ref('sm35-4','one')];assert.ok(!core.legalActions(s,side).some(a=>a.type==='trainer'&&a.cardId==='sm35-68'));us.hand.push(ref('sm35-8','two'));act(s,side,a=>a.type==='trainer'&&a.cardId==='sm35-68');finish(s);assert.ok(us.discard.some(r=>r.uid==='one'));assert.ok(us.discard.some(r=>r.uid==='two'));assert.equal(us.hand.length,1);});
}
