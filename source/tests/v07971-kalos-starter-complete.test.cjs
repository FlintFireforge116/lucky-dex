'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N',Fairy:'Y'};
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless','Fairy'].includes(t));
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
function flip(s,us,result){us.sm12WillTurn=s.turnNumber;us.sm12WillResult=result;}
test('Kalos Starter Set registers all 39 distinct prints with ownership aliases',()=>{const all=data.CARDS.filter(c=>c.setId==='xy0');assert.deepEqual(all.map(c=>c.id),Array.from({length:39},(_,i)=>'xy0-'+(i+1)));assert.ok(all.every(c=>c.battleEnabled&&c.deckEligible));assert.equal(data.SETS.find(s=>s.id==='xy0').complete,true);assert.deepEqual(data.projectOwnedCards([{id:'library:xy0-003',count:2},{setId:'xy0',number:'3/39',count:1}]).map(x=>[x.gameplayId,x.quantity]),[['xy0-3',3]]);for(const [a,b] of [[4,3],[5,4],[9,8],[10,9],[13,12],[14,13],[17,16],[20,19],[23,22]])assert.equal(data.cardById('xy0-'+a).evolvesFrom,data.cardById('xy0-'+b).name);assert.deepEqual(data.cardById('xy0-32').attacks,data.cardById('xy0-33').attacks);});
for(const side of ['player','opponent']){
 test(side+' Quilladin heals itself and deals 20',()=>{const {s,us,them}=scene(side,'xy0-4');us.active.energy={Grass:1,Water:1};us.active.damage=30;const target=them.active;attack(s,side,0);assert.equal(us.active.damage,20);assert.equal(target.damage,40);});
 test(side+' Chesnaught coin adds 40 only on heads',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,'xy0-5');us.active.energy={Grass:2,Water:2};flip(s,us,heads);const target=them.active;attack(s,side,1);assert.equal(target.damage,heads?240:160);}});
 test(side+' Frogadier and Granbull add damage for each heads',()=>{for(const [id,energy,base] of [['xy0-13',{Water:2,Fire:1},40],['xy0-23',{Fairy:1,Fire:2},50]]){const {s,us,them}=scene(side,id);us.active.energy=energy;const target=them.active;attack(s,side,1);const log=s.log.filter(x=>x.type==='coin'&&x.side===side).at(-1);assert.equal(log.coins,2);assert.equal(target.damage,base+20*log.heads);}});
 test(side+' Greninja Mat Block discards Energy on heads only',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,'xy0-14');us.active.energy={Water:1};them.active.energy={Fire:2};flip(s,us,heads);attack(s,side,0);assert.equal(them.active.energy.Fire,heads?1:2);assert.equal(them.active.damage,40);}});
 test(side+' Delphox Fire Blast pays one Energy',()=>{const {s,us,them}=scene(side,'xy0-10');us.active.energy={Fire:1,Water:3};const target=them.active;attack(s,side,1);assert.equal(Object.values(us.active.energy).reduce((a,b)=>a+b,0),3);assert.equal(target.damage,120);});
 test(side+' monkey Collect draws exactly one card',()=>{const {s,us}=scene(side,'xy0-2');us.active.energy={Fire:1};const deck=us.deck.length;attack(s,side,0);assert.equal(us.hand.length,1);assert.equal(us.deck.length,deck-1);});
 test(side+' Fletchling Razor Wind fails on tails',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,'xy0-31');us.active.energy={Fire:1};flip(s,us,heads);attack(s,side,0);assert.equal(them.active.damage,heads?20:0);}});
 test(side+' Tierno draws three and consumes supporter opportunity',()=>{const {s,us}=scene(side,'xy0-3');us.hand=[ref('xy0-39','t1'),ref('xy0-39','t2')];act(s,side,a=>a.type==='trainer'&&a.cardId==='xy0-39');finish(s);assert.equal(us.hand.length,4);assert.ok(!core.legalActions(s,side).some(a=>a.type==='trainer'&&a.cardId==='xy0-39'));});
 test(side+' Pokémon Catcher is coin-gated',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,'xy0-3');us.hand=[ref('xy0-36','catch')];const active=them.active.uid;flip(s,us,heads);act(s,side,a=>a.type==='trainer'&&a.cardId==='xy0-36');finish(s);assert.equal(them.active.uid!==active,heads);}});
 test(side+' Crushing Hammer can target opposing Bench and is coin-gated',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,'xy0-3');us.hand=[ref('xy0-34','hammer')];them.bench[0].energy={Water:2};flip(s,us,heads);act(s,side,a=>a.type==='trainer'&&a.cardId==='xy0-34');finish(s);assert.equal(them.bench[0].energy.Water,heads?1:2);}});
}
