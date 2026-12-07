'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data'),core=require('../app/src/main/assets/tcgp-battle-core'),fx=require('../app/src/main/assets/tcgp-battle-effects'),O=require('../app/src/main/assets/tcg-classic-opponents'),B=require('../app/src/main/assets/tcg-classic-deck-builder');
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


// CI regenerates earlier sets, which can legitimately lower the global partial count.
test('two stage 7 cards remain restored',()=>{for(const n of [10,19]){const c=data.cardById('neo3-'+n);assert.ok(data.isBattleEnabled(c));for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[]);}assert.ok(data.CARDS.filter(c=>c.setId==='neo3'&&c.support?.status==='PARTIAL').length<=6);assert.ok(data.CARDS.filter(c=>c.support?.status==='PARTIAL').length<=94);});
for(const side of ['player','opponent']){
 test(side+' Magneton transfers basic and special Energy repeatedly within family',()=>{const x=scene(side,'neo3-10');const m=slot('base1-53','magnemite',0),d=slot('base5-28','dark',1),p=x.us.active;x.us.bench=[m,d,slot('sv1-30','other',2)];p.energy={Lightning:1};m.energy={Water:1};m.specialEnergy=[ref('base1-96','dce')];const ability=()=>act(x.s,side,a=>a.type==='ability'&&a.cardId==='neo3-10');ability();finish(x.s,cs=>cs.find(a=>a.choiceOption===3));assert.equal(d.energy.Water,1);ability();finish(x.s,cs=>cs.find(a=>a.choiceOption===3));assert.equal(d.specialEnergy[0]?.uid,'dce');assert.equal(m.specialEnergy.length,0);assert.equal(x.us.bench[2].specialEnergy.length,0);p.conditions={sleep:true};assert.ok(!core.legalActions(x.s,side).some(a=>a.type==='ability'&&a.cardId==='neo3-10'));});
 test(side+' Plasma recovers Lightning from discard only',()=>{const x=scene(side,'neo3-10');x.us.active.energy={Lightning:2,Water:1};x.us.energyDiscard={Lightning:1,Water:1};x.us.energySupply=['Lightning'];attack(x.s,side,0);assert.equal(x.them.active.damage,30);assert.equal(x.us.active.energy.Lightning,3);assert.equal(x.us.energyDiscard.Lightning,0);assert.equal(x.us.energyDiscard.Water,1);});
 test(side+' Genetic Memory uses actual evolution stack without paying copied cost',()=>{const x=scene(side,'neo3-19');x.us.active.stack=['base3-49','base3-42','neo3-19'];x.us.active.energy={Fire:1};const actions=core.legalActions(x.s,side).filter(a=>a.type==='attack'&&a.attackIndex===0);assert.ok(actions.some(a=>a.choiceCardId==='base3-49'));assert.ok(actions.some(a=>a.choiceCardId==='base3-42'));act(x.s,side,a=>a.type==='attack'&&a.attackIndex===0&&a.choiceCardId==='base3-42'&&a.choiceAttackIndex===0);finish(x.s);assert.equal(x.them.active.damage,20);assert.equal(x.us.active.energy.Fire,1);});
 test(side+' Twister zero heads fails, one or two heads discard chosen Energy',()=>{const seen=new Set();for(let seed=1;seed<=100&&seen.size<3;seed++){const x=scene(side,'neo3-19');x.s.rngState=seed*1234567;x.us.active.energy={Water:4};x.them.active.energy={Fire:1,Water:1};x.them.active.specialEnergy=[ref('base1-96','dce')];attack(x.s,side,1,cs=>cs.filter(a=>a.type==='effectChoice').at(-1));const h=x.s.log.find(l=>l.reason==='Twister')?.heads;assert.equal(typeof h,'number');assert.equal(x.them.active.damage,h?50:0);assert.equal(Object.values(x.them.active.energy).reduce((a,b)=>a+b,0)+x.them.active.specialEnergy.length,3-h);if(h)assert.equal(x.them.active.specialEnergy.length,0);seen.add(h);}assert.equal(seen.size,3);});
}
