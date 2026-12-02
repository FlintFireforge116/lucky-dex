'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const effects=require('../app/src/main/assets/tcgp-battle-effects'),snap=require('../app/src/main/assets/tcg-classic-snap99'),data=require('../app/src/main/assets/tcg-classic-battle-data'),core=require('../app/src/main/assets/tcgp-battle-core');
const deck=[...Array(4).fill('sv1-30'),...Array(4).fill('sv1-32'),...Array(4).fill('sv1-33'),...Array(4).fill('sv1-36'),...Array(4).fill('sv1-188'),...Array(4).fill('sv1-180'),...Array(4).fill('sv1-189'),...Array(2).fill('sv1-194')];
const ref=(cardId,uid)=>({cardId,uid});
function scene(side,id,foeId='sv8-133'){const foe=side==='player'?'opponent':'player',s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:32,firstSide:side,playerEnergyTypes:['Fighting','Fire'],opponentEnergyTypes:['Fighting','Fire']});s.phase='battle';s.activeSide=side;s.turnNumber=8;for(const who of [side,foe]){const b=s.sides[who];b.turnCount=4;b.active=core.makePokemonSlot(who===side?id:foeId,1,who+'a');b.active.energy={Grass:4,Lightning:4,Fire:4};b.bench=[{...core.makePokemonSlot('sv1-36',1,who+'b'),benchSlot:0}];}return {s,foe,us:s.sides[side],them:s.sides[foe]};}
function act(s,side,pred){const a=core.legalActions(s,side).find(pred);assert.ok(a,JSON.stringify(core.legalActions(s,side)));core.applyAction(s,side,a);}
function finish(s){for(let i=0;i<20&&s.phase==='effectChoice';i++)act(s,s.choiceSide,a=>a.type==='effectChoice'&&!a.choiceSkip);assert.notEqual(s.phase,'effectChoice');}
function attack(s,side,i,pred=()=>true){act(s,side,a=>a.type==='attack'&&a.attackIndex===i&&pred(a));finish(s);}
function bench(b,id,i,uid){const p={...core.makePokemonSlot(id,1,uid),benchSlot:i};b.bench.push(p);return p;}
const flute=(s,side,us)=>{us.hand.push(ref('SNAP99-flute','flute'));act(s,side,a=>a.type==='trainer'&&a.cardId==='SNAP99-flute');};
const countEnergy=p=>Object.values(p.energy||{}).reduce((a,b)=>a+b,0)+(p.specialEnergy||[]).length;
const play=(s,side,us,id,pred=()=>true)=>{us.hand.push(ref('SNAP99-'+id,id+'-'+us.hand.length));act(s,side,a=>a.type==='trainer'&&a.cardId==='SNAP99-'+id&&pred(a));};
const settle=s=>{for(let i=0;i<40&&['effectChoice','prizeChoice','promote'].includes(s.phase);i++){const who=s.choiceSide||s.prizeSide||s.promotionSide||s.pendingPrizeClaims?.[0]?.side;const actions=core.legalActions(s,who);assert.ok(actions.length,JSON.stringify({phase:s.phase,who}));core.applyAction(s,who,actions.find(a=>!a.choiceSkip)||actions[0]);}assert.ok(!['effectChoice','prizeChoice','promote'].includes(s.phase));};
test('Stage 6 definitions',()=>{for(const id of ['005','006','lava'])assert.ok(data.isBattleEnabled('SNAP99-'+id));for(const c of snap.CARDS)for(const a of c.attacks||[])assert.deepEqual(effects.validateEffect(a.effect),[]);});
for(const side of ['player','opponent']){
 test(side+' Lava Pool burns incoming non-Fire only',()=>{const {s,us}=scene(side,'SNAP99-006');us.bench[0].cardId='SNAP99-016';play(s,side,us,'lava');assert.ok(!us.active.conditions.burn);act(s,side,a=>a.type==='retreat');assert.ok(us.active.conditions.burn);});
 test(side+' Lava Burst damages both Benches only with Stadium',()=>{for(const enabled of [false,true]){const {s,us,them}=scene(side,'SNAP99-006');us.active.energy.Fire=5;const a=us.bench[0],b=them.bench[0];if(enabled)play(s,side,us,'lava');attack(s,side,1);assert.equal(a.damage,enabled?40:0);assert.equal(b.damage,enabled?40:0);}});
 test(side+' Jump In evolves and recycles Fire only',()=>{const {s,us}=scene(side,'SNAP99-005');const a=us.active;us.deck=[ref('SNAP99-006','evo')];us.discard=[ref('bw1-106','fire'),ref('bw1-107','water')];play(s,side,us,'lava');attack(s,side,0);assert.equal(a.cardId,'SNAP99-006');assert.ok(us.deck.some(r=>r.uid==='fire'));assert.ok(us.discard.some(r=>r.uid==='water'));});
 test(side+' Jump In without Stadium does not evolve',()=>{const {s,us}=scene(side,'SNAP99-005');const a=us.active;us.deck=[ref('SNAP99-006','evo')];attack(s,side,0);assert.equal(a.cardId,'SNAP99-005');});
}
