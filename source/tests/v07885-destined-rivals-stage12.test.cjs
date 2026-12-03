'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-destined-rivals');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const rows=require('../scripts/sv10-stage12-rows.json');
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
function neutral(them){them.active=slot('sv10-119',them.active.uid);return them.active;}
test('stage 12 exact print metadata and 10 alternate prints',()=>{
 assert.ok(pre.coverage().registered>=211);assert.deepEqual(pre.coverage().disabled,[]);assert.equal(rows.length,17);
 for(const p of rows){const c=pre.cardById(p.id);assert.equal(data.cardById(p.id),c);assert.ok(c.battleEnabled,p.id);assert.equal(c.name,p.name);assert.equal(c.image,p.image);assert.equal(c.rarity,p.rarity);if(p.kind==='trainer'){assert.equal(c.text,p.rules[0]);assert.ok(fx.supportsEffect(c.effect));}else{assert.equal(c.hp,p.hp);assert.equal(c.evolvesFrom,p.evolvesFrom);for(const [i,a] of p.attacks.entries()){assert.equal(c.attacks[i].text,a.text);assert.equal(c.attacks[i].cost,a.cost.map(t=>codes[t]).join(''));assert.ok(fx.supportsEffect(c.attacks[i].effect));}for(const [i,a] of p.abilities.entries()){assert.equal(c.abilities[i].text,a.text);assert.ok(fx.supportsEffect(c.abilities[i].effect));}}}
 for(const [a,b] of [[207,23],[209,39],[230,39],[239,39],[217,122],[234,122],[242,122],[223,170],[225,174],[238,174]]){const x=pre.cardById('sv10-'+a),y=pre.cardById('sv10-'+b);assert.notEqual(x.image,y.image);assert.deepEqual(x.attacks,y.attacks);assert.deepEqual(x.abilities,y.abilities);assert.deepEqual(x.effect,y.effect);}
});
for(const side of ['player','opponent']){
 test(side+' Rallying Horn only counts Ethan KO from opponent attack last turn',()=>{
  for(const [id,turn,expected] of [['sv10-34',7,170],['sv10-125',7,70],['sv10-34',6,70]]){const {s,us,them}=scene(side,'sv10-1');us.active.energy={Grass:3};us.lastOpponentAttackKoTurn=turn;us.lastOpponentAttackKoCardIds=[id];const d=neutral(them);attack(s,side,1);assert.equal(d.damage,expected);}
 });
 test(side+' Oil Salvo chooses six targets with repeat selections, ignores weakness and resistance',()=>{
  const {s,us,them}=scene(side,'sv10-207');us.active.energy={Grass:1};them.active=slot('sv10-119','target');them.bench=[slot('sv10-119','b1',0),slot('sv10-119','b2',1)];const d=them.active,b=them.bench[1];let n=0;attack(s,side,0,choices=>{n++;return n<=4?choices.find(a=>a.choiceTarget==='active'):choices.find(a=>a.choiceTarget==='bench'&&a.choiceBenchIndex===1);});assert.equal(n,6);assert.equal(d.damage,80);assert.equal(b.damage,40);assert.equal(them.bench[0].damage,0);
 });
 test(side+' Aroma Shot clears special conditions after dealing damage',()=>{const {s,us,them}=scene(side,'sv10-23');us.active.energy={Grass:3};us.active.conditions={poison:{amount:10},burn:true};const d=neutral(them);attack(s,side,1);assert.equal(d.damage,160);assert.deepEqual(us.active.conditions,{});});
 test(side+' Golden Flame attaches two actual Basic Fire cards to one Benched Ethan Pokemon only',()=>{const {s,us}=scene(side,'sv10-239');us.bench=[slot('sv10-34','ethan1',0),slot('sv10-1','ethan2',1),slot('sv10-125','not-ethan',2)];us.hand=[ref('base1-98','fire1'),ref('base1-98','fire2'),ref('base1-99','grass')];act(s,side,a=>a.type==='ability');finish(s);assert.deepEqual(us.bench.map(p=>Number(p.energy.Fire||0)),[2,0,0]);assert.deepEqual(us.hand.map(x=>x.uid),['grass']);assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));});
 test(side+' Shining Feathers heals every friendly Pokemon by up to 50',()=>{const {s,us,them}=scene(side,'sv10-39');us.active.energy={Fire:4};us.active.damage=80;us.bench[0].damage=40;us.bench[1].damage=70;const d=neutral(them);attack(s,side,0);assert.equal(d.damage,160);assert.equal(us.active.damage,30);assert.deepEqual(us.bench.map(p=>p.damage),[0,20]);});
 test(side+' Disruptive Radar reorders only opposing top five cards',()=>{const {s,us,them}=scene(side,'sv10-88');us.active.energy={Psychic:1};const first=them.deck.slice(0,5).map(x=>x.uid),tail=them.deck.slice(5).map(x=>x.uid);let n=0;act(s,side,a=>a.type==='attack'&&a.attackIndex===0);finish(s,choices=>{n++;return choices.filter(a=>a.type==='effectChoice').at(-1);});assert.equal(n,5);/* The opponent's next-turn draw consumes the first reordered card. */assert.equal(them.hand[0].uid,first[4]);assert.deepEqual(them.deck.map(x=>x.uid),[...first.slice(0,4).reverse(),...tail]);});
 test(side+' Biting Spree chooses two distinct targets and places counters from hand evolution',()=>{const {s,us,them}=scene(side,'sv10-121');us.hand=[ref('sv10-234','crobat')];act(s,side,a=>a.type==='evolve'&&a.target==='active');assert.equal(s.choiceSide,side);act(s,side,a=>a.type==='effectChoice'&&a.choiceTarget==='active');assert.ok(!core.legalActions(s,side).some(a=>a.choiceTarget==='active'));finish(s,a=>a.find(x=>x.choiceTarget==='bench'&&x.choiceBenchIndex===1));assert.equal(them.active.damage,20);assert.equal(them.bench[0].damage,0);assert.equal(them.bench[1].damage,20);});
 test(side+' Assassin Return returns evolution stack and discards attached cards and Energy',()=>{const {s,us,them}=scene(side,'sv10-122');us.active.stack=['sv10-120','sv10-121','sv10-122'];us.active.energy={Darkness:2};us.active.tool={cardId:'sv10-179',uid:'tool'};const old=us.active,d=neutral(them);attack(s,side,0,a=>a.find(x=>x.choiceOption===0));assert.equal(d.damage,120);assert.notEqual(us.active,old);for(const id of old.stack)assert.ok(us.hand.some(r=>r.cardId===id));assert.ok(us.discard.some(r=>r.uid==='tool'));assert.equal(us.energyDiscard.Darkness,2);});
 test(side+' Archer requires Rocket knockout and redraws five versus three',()=>{const {s,us,them}=scene(side,'sv10-125');us.hand=[ref('sv10-223','trainer'),ref('sv10-59','self')];them.hand=[ref('sv10-59','foe')];us.lastKnockoutTurn=7;us.lastKnockedOutCardIds=['sv10-1'];assert.ok(!core.legalActions(s,side).some(a=>a.type==='trainer'&&a.cardId==='sv10-223'));us.lastKnockedOutCardIds=['sv10-125'];act(s,side,a=>a.type==='trainer'&&a.cardId==='sv10-223');finish(s);assert.equal(us.hand.length,5);assert.equal(them.hand.length,3);});
 test(side+' Giovanni requires two friendly Rocket Pokemon and chooses opponent switch independently',()=>{const {s,us,them}=scene(side,'sv10-125');us.hand=[ref('sv10-238','trainer')];us.bench=[slot('sv10-1','not-rocket',0),slot('sv10-123','rocket',1)];const target=them.bench[0];assert.ok(core.legalActions(s,side).filter(a=>a.type==='trainer').every(a=>a.benchIndex===1));act(s,side,a=>a.type==='trainer'&&a.cardId==='sv10-238');finish(s,a=>a.find(x=>x.choiceBenchIndex===0));assert.equal(us.active.uid,'rocket');assert.equal(them.active,target);});
}
