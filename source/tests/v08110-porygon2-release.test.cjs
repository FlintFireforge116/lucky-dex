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
const ai=require('../app/src/main/assets/tcgp-battle-ai');
test('Neo Revelation promotes only Porygon2 and leaves the two remaining cards gated',()=>{const set=require('../app/src/main/assets/tcg-classic-neo-revelation');assert.equal(set.coverage().battleEnabled,64);assert.deepEqual(set.CARDS.filter(c=>!c.deckEligible).map(c=>c.id),['neo3-35','neo3-58']);const c=data.cardById('neo3-12');assert.ok(c.battleEnabled&&c.deckEligible);assert.equal(c.support.status,'FULL');});
for(const side of ['player','opponent']){
 test(side+' Expert CPU selects conversion that unlocks Active Arcanine attack',()=>{const x=scene(side,'sv1-32');x.us.active.energy={Water:1,Fire:1};x.us.bench[0]=slot('neo3-12','porygon',0);x.us.energySupply=['Water'];x.us.energyUsed=true;x.us.retreated=true;const supply=x.us.energySupply.slice();assert.ok(!core.legalActions(x.s,side).some(a=>a.type==='attack'));const a=ai.chooseAction(x.s,side,'Expert',0);assert.equal(a?.type,'ability');assert.equal(a.cardId,'neo3-12');core.applyAction(x.s,side,a);const pick=ai.chooseAction(x.s,side,'Expert',1);assert.match(pick.choiceLabel,/Water → Fire/);core.applyAction(x.s,side,pick);assert.ok(core.legalActions(x.s,side).some(a=>a.type==='attack'&&a.attackIndex===0));assert.deepEqual(x.us.active.energy,{Water:1,Fire:1});assert.deepEqual(x.us.energySupply,supply);});
 test(side+' Expert CPU avoids conversion that cannot improve an attack',()=>{const x=scene(side,'neo3-12');x.us.active.energy={Water:3};const a=ai.chooseAction(x.s,side,'Expert',0);assert.notEqual(a?.type,'ability');});
 test(side+' end turn restores the original Basic type',()=>{const x=scene(side,'neo3-12');x.us.active.energy={Water:1};act(x.s,side,a=>a.type==='ability'&&a.cardId==='neo3-12');finish(x.s,cs=>cs.find(a=>a.choiceLabel?.includes('Water → Fire')));assert.equal(core.effectiveEnergy(x.s,side,x.us.active).Fire,1);core.endTurn(x.s);assert.deepEqual(core.effectiveEnergy(x.s,side,x.us.active),{Water:1});});
 test(side+' two independent sources can convert two distinct Basic units',()=>{const x=scene(side,'neo3-12');x.us.bench[0]=slot('neo3-12','second',0);x.us.active.energy={Water:2};act(x.s,side,a=>a.type==='ability'&&a.cardId==='neo3-12'&&a.target==='active');finish(x.s,cs=>cs.find(a=>a.choiceLabel?.includes('Water → Fire')));act(x.s,side,a=>a.type==='ability'&&a.cardId==='neo3-12');finish(x.s,cs=>cs.find(a=>a.choiceLabel?.includes('Water → Lightning')));assert.deepEqual(core.effectiveEnergy(x.s,side,x.us.active),{Water:0,Fire:1,Lightning:1});assert.deepEqual(x.us.active.energy,{Water:2});assert.equal(x.us.neoEnergyConversions.length,2);});
}
