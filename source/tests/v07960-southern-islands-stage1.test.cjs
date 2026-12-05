'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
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
const source=require('../data/classic/si1-print-compact.json');
const ids=['si1-2','si1-3','si1-4','si1-6','si1-7','si1-8','si1-9','si1-11','si1-12','si1-14','si1-15','si1-18'];
function flip(s,us,result){us.sm12WillTurn=s.turnNumber;us.sm12WillResult=result;}
test('Southern Islands: 18 print identities, 12 supported, remaining six gated',()=>{const all=data.CARDS.filter(c=>c.setId==='si1');assert.equal(all.length,18);assert.equal(new Set(all.map(c=>c.id)).size,18);assert.deepEqual(all.filter(c=>c.battleEnabled).map(c=>c.id),ids);assert.equal(data.SETS.find(x=>x.id==='si1').complete,false);assert.equal(source.length,18);for(const c of all){assert.equal(c.deckEligible,c.battleEnabled);assert.equal(c.imageLarge,`https://images.pokemontcg.io/si1/${c.number}_hires.png`);if(c.battleEnabled)for(const a of c.attacks)assert.deepEqual(fx.validateEffect(a.effect),[]);}assert.deepEqual(data.projectOwnedCards([{id:'library:si1-002',count:2},{setId:'si1',number:'2/18',count:1}]).map(x=>[x.gameplayId,x.quantity]),[['si1-2',3]]);});
for(const side of ['player','opponent']){
 test(side+' Pidgeot Supersonic Flight heads/tails',()=>{for(const result of [true,false]){const {s,us,them}=scene(side,'si1-2');us.active.energy={Water:2};flip(s,us,result);attack(s,side,0);assert.equal(them.active.damage,result?40:0);}});
 test(side+' Togepi Bawl always damages and confuses only on heads',()=>{for(const result of [true,false]){const {s,us,them}=scene(side,'si1-4');us.active.energy={Water:1};flip(s,us,result);attack(s,side,0);assert.equal(them.active.damage,10);assert.equal(!!them.active.conditions.confusion,result);}});
 test(side+' Raticate Sharp Teeth damage branches',()=>{for(const result of [true,false]){const {s,us,them}=scene(side,'si1-6');us.active.energy={Water:2};flip(s,us,result);attack(s,side,0);assert.equal(them.active.damage,result?40:10);}});
 test(side+' Jigglypuff chooses the opposing Bench target',()=>{const {s,us,them}=scene(side,'si1-8');us.active.energy={Water:1};const target=them.bench[1];act(s,side,a=>a.type==='attack'&&a.attackIndex===0&&Number(a.choiceBenchIndex??a.effectBenchIndex??a.benchIndex)===1);finish(s);assert.equal(them.active.uid,target.uid);});
 test(side+' Marill selects Active or Bench without weakness or resistance',()=>{const {s,us,them}=scene(side,'si1-11');us.active.energy={Water:1};const target=them.bench[1];act(s,side,a=>a.type==='attack'&&a.attackIndex===0&&Number(a.choiceBenchIndex??a.effectBenchIndex??a.benchIndex)===1);finish(s);assert.equal(target.damage,10);assert.equal(them.active.damage,0);});
 test(side+' Lapras heals both Active Pokémon',()=>{const {s,us,them}=scene(side,'si1-12');us.active.energy={Water:1};us.active.damage=30;them.active.damage=40;attack(s,side,0);assert.equal(us.active.damage,10);assert.equal(them.active.damage,20);});
 test(side+' Wartortle extra Water damage capped at 20',()=>{for(const n of [2,3,5]){const {s,us,them}=scene(side,'si1-15');us.active.energy={Water:n};attack(s,side,0);assert.equal(them.active.damage,20+Math.min(2,n-2)*10);}});
 test(side+' Primeape damage scaling and self-confusion',()=>{const {s,us,them}=scene(side,'si1-18');us.active.energy={Fighting:2};us.active.damage=20;flip(s,us,false);attack(s,side,1);assert.equal(them.active.damage,40);assert.equal(!!us.active.conditions.confusion,true);});
}
