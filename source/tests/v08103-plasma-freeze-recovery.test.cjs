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
const choose=(x,side,part)=>act(x.s,side,a=>a.type==='effectChoice'&&a.choiceLabel?.includes(part));
const eggIds=['bw9-4','bw10-102'];
const discardAction=(s,side,uid)=>core.legalActions(s,side).find(a=>a.type==='bw10DiscardAbility'&&a.sourceUid===uid);
for(const side of ['player','opponent']){
 test(side+' both Propagation prints return exact cards from discard only, independently once per turn',()=>{
  const x=scene(side,'bw9-4');x.us.bench[0]=slot('bw10-102','in-play',0);x.us.discard=eggIds.map((id,i)=>ref(id,'egg'+i));
  assert.ok(!core.legalActions(x.s,side).some(a=>a.type==='ability'&&eggIds.includes(a.cardId)));
  for(let i=0;i<2;i++){const a=discardAction(x.s,side,'egg'+i);assert.ok(a);core.applyAction(x.s,side,a);assert.deepEqual(x.us.hand[i],ref(eggIds[i],'egg'+i));}
  x.us.discard.push(x.us.hand.shift());assert.equal(discardAction(x.s,side,'egg0'),undefined);x.us.turnCount++;assert.ok(discardAction(x.s,side,'egg0'));
 });
 test(side+' Propagation respects hand cap, Hex Maniac and Allergic Pollen on either board',()=>{
  const x=scene(side,'sv10-104');x.us.discard=[ref('bw9-4','egg')];x.us.hand=Array.from({length:8},(_,i)=>ref('bw9-1','h'+i));assert.equal(discardAction(x.s,side,'egg'),undefined);x.us.hand.pop();assert.ok(discardAction(x.s,side,'egg'));
  x.s.xy7HexManiacUntil=x.s.turnNumber;assert.equal(discardAction(x.s,side,'egg'),undefined);delete x.s.xy7HexManiacUntil;
  for(const board of [x.us,x.them]){const original=board.bench[0];board.bench[0]=slot('neo3-35','pollen',0);assert.equal(discardAction(x.s,side,'egg'),undefined);board.bench[0].conditions={sleep:true};assert.ok(discardAction(x.s,side,'egg'));board.bench[0]=original;}
  assert.deepEqual(x.us.discard,[ref('bw9-4','egg')]);
 });
 test(side+' Propagation blocked by Garbotoxin; unlocking restores the discard action',()=>{
  const x=scene(side,'sv10-104');x.us.discard=[ref('bw9-4','egg')];x.them.bench[0]=slot('bw9-119','garb',0);x.them.bench[0].tool=ref('bw9-99','tool');assert.equal(discardAction(x.s,side,'egg'),undefined);x.them.bench[0].tool=null;assert.ok(discardAction(x.s,side,'egg'));
 });
 test(side+' Six Feet Under selects exact 3-counter distribution and resolves self-KO after allocation',()=>{
  const x=scene(side,'sv10-104');const source=x.us.bench[0]=slot('bw9-56','cofa',0);source.stack=['bw9-55','bw9-56'];const a=x.them.active,b=x.them.bench[0],c=x.them.bench[1];
  act(x.s,side,z=>z.type==='ability'&&z.cardId==='bw9-56');assert.equal(x.s.phase,'effectChoice');assert.equal(source.damage,0);
  const allocation=core.legalActions(x.s,side).find(z=>z.choiceLabel?.includes('Active')&&z.choiceLabel?.includes(': 20')&&z.choiceLabel?.includes('Bench 1')&&z.choiceLabel?.includes(': 10')&&!z.choiceLabel?.includes('Bench 2')&&z.choiceLabel.indexOf(': 20')<z.choiceLabel.indexOf('Bench 1'));assert.ok(allocation,JSON.stringify(core.legalActions(x.s,side)));
  const before=x.them.prizes.length;core.applyAction(x.s,side,allocation);assert.equal(a.damage,20);assert.equal(b.damage,10);assert.equal(c.damage,0);assert.ok(!x.us.bench.includes(source));assert.ok(x.us.discard.some(r=>r.cardId==='bw9-56'));finish(x.s);assert.equal(x.them.prizes.length,before-1);
 });
 test(side+' Six Feet Under can put all 3 counters on a single opposing Pokémon and KO it',()=>{
  const x=scene(side,'sv10-104');x.us.bench[0]=slot('bw9-56','cofa',0);x.them.bench[0]=slot('bw9-4','egg',0);const p=x.them.bench[0];
  act(x.s,side,z=>z.type==='ability'&&z.cardId==='bw9-56');const allocation=core.legalActions(x.s,side).find(z=>z.choiceLabel?.includes('Bench 1 Exeggcute: 30'));assert.ok(allocation);core.applyAction(x.s,side,allocation);assert.equal(p.damage,30);assert.ok(!x.them.bench.includes(p));assert.ok(x.them.discard.some(r=>r.cardId==='bw9-4'));
 });
 test(side+' Six Feet Under not offered under Hex Maniac',()=>{const x=scene(side,'bw9-56');x.s.xy7HexManiacUntil=x.s.turnNumber;assert.ok(!core.legalActions(x.s,side).some(z=>z.type==='ability'&&z.cardId==='bw9-56'));});
}
test('Plasma Freeze recovery enables exactly Exeggcute and Cofagrigus, Kecleon remains gated',()=>{const set=require('../app/src/main/assets/tcg-classic-plasma-freeze');assert.equal(set.coverage().battleEnabled,121);assert.deepEqual(set.coverage().gated,['bw9-94']);for(const id of ['bw9-4','bw9-56'])assert.ok(data.cardById(id).deckEligible);});
