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
function flip(s,us,result){us.sm12WillTurn=s.turnNumber;us.sm12WillResult=result;}
test('Dragon Vault registers all 21 numbered cards and gates only incomplete effects',()=>{const all=data.CARDS.filter(c=>c.setId==='dv1');assert.equal(all.length,21);assert.deepEqual(all.filter(c=>!c.battleEnabled).map(c=>c.id),['dv1-8','dv1-14','dv1-19']);assert.ok(data.SETS.some(s=>s.id==='dv1'));assert.equal(new Set(all.map(c=>c.id)).size,21);assert.deepEqual(data.projectOwnedCards([{id:'library:dv1-002',count:2},{setId:'dv1',number:'2/20',count:1}]).map(x=>[x.gameplayId,x.quantity]),[['dv1-2',3]]);});
test('Dragon Vault reprint effects match originals',()=>{for(const [n,id] of [[11,'bw6-128'],[18,'bw4-87'],[20,'bw3-95']]){const c=data.cardById('dv1-'+n),old=data.cardById(id);assert.deepEqual(c.attacks,old.attacks);assert.deepEqual(c.effect,old.effect);}});
for(const side of ['player','opponent']){
 test(side+' Dragonair heals the entire friendly board',()=>{const {s,us,them}=scene(side,'dv1-4');us.active.energy={Grass:1};us.active.damage=20;us.bench[0].damage=10;us.bench[1].damage=30;them.active.damage=20;attack(s,side,0);assert.equal(us.active.damage,10);assert.deepEqual(us.bench.map(x=>x.damage),[0,20]);assert.equal(them.active.damage,20);});
 test(side+' Dragon Pulse discards exactly one card',()=>{const {s,us,them}=scene(side,'dv1-3');us.active.energy={Grass:1,Lightning:1,Water:1};const top=us.deck[0].uid;attack(s,side,1);assert.equal(them.active.damage,70);assert.ok(us.discard.some(r=>r.uid===top));});
 test(side+' Latias heals only with Latios on friendly Bench',()=>{for(const partner of [false,true]){const {s,us,them}=scene(side,'dv1-9');us.active.energy={Fire:1,Psychic:1};us.active.damage=30;if(partner)us.bench[0]=slot('dv1-10','latios',0);attack(s,side,1);assert.equal(us.active.damage,partner?10:30);assert.equal(them.active.damage,40);}});
 test(side+' Latios gains damage only with Latias on friendly Bench',()=>{for(const partner of [false,true]){const {s,us,them}=scene(side,'dv1-10');us.active.energy={Water:2};if(partner)us.bench[0]=slot('dv1-9','latias',0);attack(s,side,0);assert.equal(them.active.damage,partner?40:20);}});
 test(side+' Axew Lunge correctly fails on tails',()=>{for(const result of [false,true]){const {s,us,them}=scene(side,'dv1-13');us.active.energy={Fighting:1,Metal:1};flip(s,us,result);attack(s,side,0);assert.equal(them.active.damage,result?30:0);}});
 test(side+' Haxorus gains 60 only against Colorless',()=>{for(const colorless of [false,true]){const {s,us,them}=scene(side,'dv1-16');us.active.energy={Water:2};if(colorless)them.active=slot('ex3-90','colorless');attack(s,side,0);assert.equal(them.active.damage,colorless?120:60);}});
 test(side+' Kyurem Blizzard hits every opposing Benched Pokémon',()=>{const {s,us,them}=scene(side,'dv1-21');us.active.energy={Water:1,Psychic:1,Fire:2};attack(s,side,1);assert.equal(them.active.damage,90);assert.deepEqual(them.bench.map(x=>x.damage),[10,10]);assert.deepEqual(us.bench.map(x=>x.damage),[0,0]);});
}
for(const side of ['player','opponent']){
 test(side+' Dragon Vault Exp. Share transfers basic energy on attack KO',()=>{const {s,us,them}=scene(side,'bw4-22');us.active.energy={Fire:4};them.active=slot('bw4-54','defender');them.active.damage=60;them.active.energy={Psychic:2,Fire:1};const holder=them.bench[0];holder.tool=ref('dv1-18','exp-share');holder.energy={Grass:1};act(s,side,a=>a.type==='attack'&&a.attackIndex===1);assert.equal(s.choiceSide,side==='player'?'opponent':'player');const pick=core.legalActions(s,s.choiceSide).find(x=>String(x.choiceLabel).includes('Psychic Energy'));assert.ok(pick);core.applyAction(s,s.choiceSide,pick);assert.equal(holder.energy.Psychic,1);assert.equal(holder.tool.cardId,'dv1-18');assert.equal(them.energyDiscard.Psychic,1);});
 test(side+' Latias recovers one Energy to a friendly Benched Pokémon',()=>{const {s,us}=scene(side,'dv1-9');us.active.energy={Water:1};us.energyDiscard={Fire:2};attack(s,side,0);assert.equal(us.bench.reduce((n,p)=>n+Number(p.energy.Fire||0),0),1);assert.equal(us.energyDiscard.Fire,1);assert.equal(us.active.energy.Fire||0,0);});
}
