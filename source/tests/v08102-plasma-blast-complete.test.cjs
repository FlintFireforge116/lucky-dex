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
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' Crush and Burn counts exact cards across Active and Bench before weakness',()=>{
  const x=scene(side,'bw10-33');x.them.active=slot('bw10-19','weak');x.them.active.damage=0;x.us.active.energy={Lightning:2};x.us.bench[0].energy={Fire:1};x.us.bench[1].specialEnergy=[ref('base1-96','dce')];
  act(x.s,side,a=>a.type==='attack'&&a.attackIndex===0);assert.equal(x.s.phase,'effectChoice');assert.equal(x.them.active.damage,0);
  choose(x,side,'Bench 1');assert.equal(x.us.bench[0].energy.Fire,0);assert.equal(x.them.active.damage,0);
  choose(x,side,'Double Colorless');assert.equal(x.us.bench[1].specialEnergy.length,0);assert.ok(x.us.discard.some(r=>r.uid==='dce'));
  const target=x.them.active;act(x.s,side,a=>a.type==='effectChoice'&&a.choiceSkip);assert.equal(target.damage,120);assert.equal(x.us.energyDiscard.Fire,1);assert.equal(x.us.active.energy.Lightning,2);
 });
 test(side+' Crush and Burn can decline every discard or spend attack-cost Energy',()=>{
  let x=scene(side,'bw10-33');x.us.active.energy={Lightning:2};let target=x.them.active;act(x.s,side,a=>a.type==='attack'&&a.attackIndex===0);act(x.s,side,a=>a.type==='effectChoice'&&a.choiceSkip);assert.equal(target.damage,0);assert.equal(x.us.active.energy.Lightning,2);
  x=scene(side,'bw10-33');x.us.active.energy={Lightning:2};target=x.them.active;act(x.s,side,a=>a.type==='attack'&&a.attackIndex===0);choose(x,side,'Lightning Energy');choose(x,side,'Lightning Energy');assert.equal(target.damage,60);assert.equal(x.us.energyDiscard.Lightning,2);assert.equal(x.us.active.energy.Lightning,0);
 });
 test(side+' Crush and Burn discards a converted Energy as its original type',()=>{
  const x=scene(side,'bw10-33'),p=x.us.bench[0];x.us.bench[1]=slot('neo3-12','converter',1);x.us.active.energy={Lightning:2};p.energy={Fire:1};
  const ctx={state:x.s,side,foeSide:foe,attacker:x.us.bench[1],defender:x.them.active,cardById:data.cardById,isAbility:true,action:{},random:()=>0.1};let prompt;
  fx.applyEffect({type:'neoRule',rule:'revelation:energyconverter'},{...ctx,requestChoice:q=>prompt=q});assert.ok(prompt);const i=prompt.effect.keys.indexOf([p.uid,'Fire','Water'].join('|'));assert.ok(i>=0);fx.applyEffect(prompt.effect,{...ctx,resolvingChoice:true,action:{choiceOption:i}});
  act(x.s,side,a=>a.type==='attack'&&a.attackIndex===0);choose(x,side,'Water Energy (original Fire)');assert.equal(x.us.energyDiscard.Fire,1);assert.equal(x.us.energyDiscard.Water||0,0);assert.equal(p.energy.Fire,0);assert.equal(core.effectiveEnergy(x.s,side,p).Water||0,0);act(x.s,side,a=>a.type==='effectChoice'&&a.choiceSkip);
 });
 test(side+' Reversal Trigger searches the KO owner’s physical deck before prizes',()=>{
  const x=scene(side,'sv10-104');x.us.active.energy={Fighting:2};const p=x.them.active=slot('bw10-19','plasma-ko');p.tool=ref('bw10-86','trigger');x.them.energySupply=['Fire'];x.them.deck=[ref('sv1-30','ordinary'),ref('bw10-91','chosen'),ref('sv1-188','supporter')];
  act(x.s,side,a=>a.type==='attack'&&a.attackIndex===1);assert.equal(x.s.choiceSide,foe);assert.equal(x.s.pendingChoice.kind,'deckCard');assert.equal(x.them.active.uid,p.uid);assert.equal(x.us.prizesTaken,0);assert.equal(core.legalActions(x.s,foe).filter(a=>a.type==='effectChoice').length,3);
  act(x.s,foe,a=>a.type==='effectChoice'&&a.choiceCardId==='bw10-91');assert.ok(x.them.hand.some(r=>r.uid==='chosen'));assert.equal(x.them.deck.some(r=>r.uid==='chosen'),false);assert.equal(x.them.discard.filter(r=>r.uid==='trigger').length,1);assert.equal(x.s.log.filter(l=>l.type==='bw10ReversalTrigger').length,1);
 });
 test(side+' Reversal Trigger works on a Benched Team Plasma Pokémon hit by attack damage',()=>{
  const x=scene(side,'bw10-34');x.us.active.energy={Psychic:3};const p=x.them.bench[0]=slot('bw10-19','plasma-bench',0);p.damage=60;p.tool=ref('bw10-86','trigger');x.them.deck=[ref('sv1-30','chosen'),ref('sv1-188','other')];
  act(x.s,side,a=>a.type==='attack'&&a.attackIndex===1&&(a.choiceBenchIndex===0||a.effectBenchIndex===0||a.benchIndex===0));
  if(x.s.choiceSide===side&&x.s.phase==='effectChoice')act(x.s,side,a=>a.type==='effectChoice'&&a.choiceBenchIndex===0);
  assert.equal(x.s.choiceSide,foe);assert.equal(x.s.pendingChoice.kind,'deckCard');act(x.s,foe,a=>a.type==='effectChoice'&&a.choiceCardId==='sv1-30');assert.ok(x.them.hand.some(r=>r.uid==='chosen'));assert.ok(x.them.discard.some(r=>r.uid==='trigger'));
 });
 test(side+' Reversal Trigger does not fire on a non-Plasma Pokémon or a suppressed Tool',()=>{
  for(const suppress of [false,true]){const x=scene(side,'sv10-104');x.us.active.energy={Fighting:2};const p=x.them.active=slot(suppress?'bw10-19':'bw10-41','ko');p.tool=ref('bw10-86','trigger');if(suppress)x.us.active.tool=ref('swsh5-136','jammer');act(x.s,side,a=>a.type==='attack'&&a.attackIndex===1);assert.ok(!x.s.log.some(l=>l.type==='bw10ReversalTrigger'));assert.ok(x.them.discard.some(r=>r.uid==='trigger'));}
 });
 test(side+' Reversal Trigger recognizes Team Plasma Badge and multiple copies exactly once',()=>{
  const x=scene(side,'sv10-104');x.us.active.energy={Fighting:2};const p=x.them.active=slot('bw10-41','badge-ko');p.tool=ref('bw9-104','badge');p.extraTools=[ref('bw10-86','trigger1'),ref('bw10-86','trigger2')];x.them.deck=[ref('sv1-30','chosen1'),ref('bw10-91','chosen2'),ref('sv1-188','other')];
  act(x.s,side,a=>a.type==='attack'&&a.attackIndex===1);assert.equal(x.s.choiceSide,foe);act(x.s,foe,a=>a.type==='effectChoice'&&a.choiceCardId==='sv1-30');assert.equal(x.s.choiceSide,foe);act(x.s,foe,a=>a.type==='effectChoice'&&a.choiceCardId==='bw10-91');assert.deepEqual(x.them.hand.filter(r=>r.uid.startsWith('chosen')).map(r=>r.uid).sort(),['chosen1','chosen2']);assert.equal(x.s.log.filter(l=>l.type==='bw10ReversalTrigger').length,2);assert.equal(x.them.discard.filter(r=>r.uid.startsWith('trigger')).length,2);
 });
 test(side+' Reversal Trigger does not search on a Poison checkup knockout',()=>{
  const x=scene(side,'bw10-33');x.us.active.energy={Lightning:2};const p=x.them.active=slot('bw10-19','poison-ko');p.damage=80;p.conditions.poison={amount:10};p.tool=ref('bw10-86','trigger');act(x.s,side,a=>a.type==='endTurn');assert.ok(!x.s.log.some(l=>l.type==='bw10ReversalTrigger'));assert.ok(x.them.discard.some(r=>r.uid==='trigger'));
 });
 test(side+' Reversal Trigger does not stall when hand is full or deck empty',()=>{
  for(const full of [true,false]){const x=scene(side,'sv10-104');x.us.active.energy={Fighting:2};const p=x.them.active=slot('bw10-19','plasma-ko');p.tool=ref('bw10-86','trigger');if(full)x.them.hand=Array.from({length:x.them.handLimit},(_,i)=>ref('sv1-30','full'+i));else x.them.deck=[];act(x.s,side,a=>a.type==='attack'&&a.attackIndex===1);assert.notEqual(x.s.pendingChoice?.kind,'deckCard');assert.ok(x.them.discard.some(r=>r.uid==='trigger'));}
 });
 test(side+' Reversal Trigger does not fire on a damage-counter knockout',()=>{
  const x=scene(side,'bw10-36');x.us.active.energy={Psychic:1};const p=x.them.active=slot('bw10-19','plasma-ko');p.damage=60;p.tool=ref('bw10-86','trigger');attack(x.s,side,0,opts=>opts.find(a=>a.choiceTarget==='active'));assert.ok(!x.s.log.some(l=>l.type==='bw10ReversalTrigger'));assert.ok(x.them.discard.some(r=>r.uid==='trigger'));
 });
}
test('All 105 Plasma Blast prints are battle-enabled and deck-eligible',()=>{const set=require('../app/src/main/assets/tcg-classic-plasma-blast');assert.equal(set.CARDS.length,105);assert.ok(set.CARDS.every(c=>c.battleEnabled&&c.deckEligible));for(const id of ['bw10-33','bw10-86'])assert.ok(data.isBattleEnabled(data.cardById(id)));});
