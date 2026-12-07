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
const pl=require('../app/src/main/assets/tcg-classic-platinum'),bw=require('../app/src/main/assets/tcg-classic-plasma-blast');
test('Platinum regenerated catalogue matches all 133 verified prints',()=>{assert.equal(pl.CARDS.length,133);assert.equal(new Set(pl.CARDS.map(c=>c.id)).size,133);assert.ok(pl.CARDS.every(c=>c.battleEnabled&&data.isBattleEnabled(data.cardById(c.id))));});
test('Plasma Blast retains all 105 prints and at most the four documented gates',()=>{assert.equal(bw.CARDS.length,105);assert.equal(new Set(bw.CARDS.map(c=>c.id)).size,105);assert.ok(bw.CARDS.filter(c=>!c.battleEnabled).every(c=>['bw10-33','bw10-41','bw10-86','bw10-95'].includes(c.id)));for(const id of ['bw10-60','bw10-98'])assert.ok(data.isBattleEnabled(data.cardById(id)));});
for(const side of ['player','opponent'])for(const id of ['bw10-60','bw10-98']){
 test(side+' '+id+' Stellar Guidance can select a Supporter or decline',()=>{for(const skip of [false,true]){const x=scene(side,'sv1-32');x.us.bench=[];x.us.hand=[ref(id,'jirachi')];x.us.deck=[ref('bw9-101','supporter'),ref('sv1-30','non-supporter'),ref('bw9-102','other-supporter')];act(x.s,side,a=>a.type==='bench'&&a.cardId===id);assert.equal(x.s.phase,'effectChoice');const choices=core.legalActions(x.s,side);assert.ok(!choices.some(a=>/non-supporter|Fletchling/.test(a.choiceLabel||'')));const pick=skip?choices.find(a=>a.choiceSkip||/Do not search/.test(a.choiceLabel||'')):choices.find(a=>a.choiceDeckIndex===0||a.choiceOption===0);assert.ok(pick,JSON.stringify(choices));core.applyAction(x.s,side,pick);assert.notEqual(x.s.phase,'effectChoice');assert.equal(x.us.hand.some(r=>r.uid==='supporter'),!skip);assert.ok(x.us.deck.some(r=>r.uid==='non-supporter'));assert.ok(!core.legalActions(x.s,side).some(a=>a.type==='ability'&&a.cardId===id));}});
 test(side+' '+id+' direct deck benching does not trigger Stellar Guidance',()=>{const x=scene(side,'sv1-32');x.us.bench=[];x.us.hand=[ref('sv1-181','nest')];x.us.deck=[ref(id,'jirachi'),ref('bw9-101','supporter')];act(x.s,side,a=>a.type==='trainer'&&a.cardId==='sv1-181');finish(x.s,cs=>cs.find(a=>a.choiceDeckIndex===0));assert.ok(x.us.bench.some(p=>p.cardId===id));assert.ok(x.us.deck.some(r=>r.uid==='supporter'));assert.ok(!x.us.hand.some(r=>r.uid==='supporter'));assert.ok(!x.s.log.some(l=>l.ability==='Stellar Guidance'));});
}
