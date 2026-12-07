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
const tools=p=>[p.tool,...p.extraTools].filter(Boolean);
const actions=(x,side,id)=>core.legalActions(x.s,side).filter(a=>a.type==='trainer'&&a.cardId===id);
for(const side of ['player','opponent']){
 test(side+' Toolbox permits four Tools, rejects fifth, and lets the owner discard three on suppression',()=>{
  const x=scene(side,'bw10-41'),ids=['swsh9-135','swsh9-136','swsh9-142','swsh9-146','swsh7-148'];x.us.hand=ids.map((id,i)=>ref(id,'tool'+i));
  for(const id of ids.slice(0,4))act(x.s,side,a=>a.type==='trainer'&&a.cardId===id&&a.target==='active');
  assert.equal(tools(x.us.active).length,4);assert.equal(fx.toolCapacity(x.s,side,x.us.active,data.cardById),4);assert.ok(!actions(x,side,ids[4]).some(a=>a.target==='active'));
  x.s.xy7HexManiacUntil=x.s.turnNumber;assert.equal(fx.toolCapacity(x.s,side,x.us.active,data.cardById),1);
  for(let n=4;n>1;n--){const opts=core.legalActions(x.s,side);assert.equal(x.s.choiceSide,side);assert.equal(opts.filter(a=>a.type==='effectChoice').length,n);core.applyAction(x.s,side,opts.find(a=>a.choiceToolIndex===0));}
  assert.deepEqual(tools(x.us.active).map(r=>r.uid),['tool3']);assert.equal(x.us.discard.filter(r=>/^tool[012]$/.test(r.uid)).length,3);assert.equal(x.s.phase,'battle');
  delete x.s.xy7HexManiacUntil;assert.equal(fx.toolCapacity(x.s,side,x.us.active,data.cardById),4);assert.ok(actions(x,side,ids[4]).some(a=>a.target==='active'));
 });
 test(side+' Scoop Up Cyclone returns complete evolution and physical attachments without a coin flip',()=>{
  const x=scene(side,'sv1-32'),p=x.us.bench[0]=slot('bw10-33','evolved',0);p.stack=['bw10-31','bw10-32','bw10-33'];p.energy={Fire:2};p.specialEnergy=[ref('bw10-91','plasma')];p.tool=ref('bw10-88','bangle');p.temporaryTrainers=[ref('bw9-99','temp')];p.damage=50;
  x.us.hand=[ref('bw10-95','cyclone')];act(x.s,side,a=>a.type==='trainer'&&a.cardId==='bw10-95'&&a.target==='bench'&&a.benchIndex===0);
  assert.equal(x.us.bench.some(q=>q.uid==='evolved'),false);assert.deepEqual(x.us.hand.map(r=>r.cardId).sort(),['bw10-31','bw10-32','bw10-33','bw1-106','bw1-106','bw10-91','bw10-88','bw9-99'].sort());assert.ok(x.us.hand.some(r=>r.uid==='plasma'));assert.ok(x.us.hand.some(r=>r.uid==='bangle'));assert.deepEqual(x.us.discard.map(r=>r.uid),['cyclone']);assert.ok(!x.s.log.some(l=>l.type==='coin'));assert.deepEqual(x.us.energyDiscard,{});
 });
 test(side+' Scoop Up Cyclone returns Active and permits promotion',()=>{
  const x=scene(side,'bw10-41');x.us.hand=[ref('bw10-95','cyclone')];x.us.active.energy={Water:1};x.us.active.damage=20;act(x.s,side,a=>a.type==='trainer'&&a.cardId==='bw10-95'&&a.target==='active');
  assert.ok(x.us.hand.some(r=>r.cardId==='bw10-41'));assert.ok(x.us.hand.some(r=>r.cardId==='bw1-107'));if(x.s.phase==='promote')act(x.s,side,a=>a.type==='promote');assert.ok(x.us.active&&x.us.active.cardId!=='bw10-41');assert.equal(x.us.discard.some(r=>r.cardId==='bw10-41'),false);assert.equal(x.them.prizesTaken,0);
 });
 test(side+' Cyclone returns converted Energy as original and retires conversion identity',()=>{
  const x=scene(side,'neo3-12'),p=x.us.bench[0];p.energy={Fire:1};
  const ctx={state:x.s,side,foeSide:side==='player'?'opponent':'player',attacker:x.us.active,defender:x.them.active,cardById:data.cardById,isAbility:true,action:{},random:()=>0.1};
  let prompt;fx.applyEffect({type:'neoRule',rule:'revelation:energyconverter'},{...ctx,requestChoice:q=>prompt=q});assert.ok(prompt);const i=prompt.effect.keys.indexOf([p.uid,'Fire','Water'].join('|'));assert.ok(i>=0);fx.applyEffect(prompt.effect,{...ctx,resolvingChoice:true,action:{choiceOption:i}});assert.equal(core.effectiveEnergy(x.s,side,p).Water,1);
  x.us.hand=[ref('bw10-95','cyclone')];act(x.s,side,a=>a.type==='trainer'&&a.cardId==='bw10-95'&&a.target==='bench'&&a.benchIndex===0);assert.ok(x.us.hand.some(r=>r.cardId==='bw1-106'));assert.ok(!x.us.hand.some(r=>r.cardId==='bw1-107'));assert.ok(!x.us.neoEnergyConversions?.some(r=>r.targetUid===p.uid));
 });
 test(side+' Scoop Up Cyclone respects return immunity and the shared hand cap',()=>{
  const x=scene(side,'bw10-41');x.them.active=slot('sm9-66','muk');x.us.active.damage=10;x.us.hand=[ref('bw10-95','cyclone'),...Array.from({length:7},(_,i)=>ref('sv1-30','old'+i))];
  assert.ok(!actions(x,side,'bw10-95').some(a=>a.target==='active'));assert.ok(actions(x,side,'bw10-95').some(a=>a.target==='bench'));x.them.active=slot('sv6-50','block');assert.equal(actions(x,side,'bw10-95').length,0);
  x.them.active=slot('sv10-104','normal');const p=x.us.bench[0];p.energy={Fire:3};p.specialEnergy=[ref('bw10-91','plasma')];act(x.s,side,a=>a.type==='trainer'&&a.cardId==='bw10-95'&&a.target==='bench'&&a.benchIndex===0);assert.equal(x.us.hand.length,8);assert.ok(x.us.hand.some(r=>r.uid==='plasma'));assert.equal(x.us.deck.filter(r=>/^old/.test(r.uid)).length,4);assert.equal(x.us.hand.filter(r=>/^old/.test(r.uid)).length,3);
 });
}
test('Both recovered prints are battle-enabled and Scoop Up Cyclone retains ACE SPEC metadata',()=>{for(const id of ['bw10-41','bw10-95'])assert.ok(data.isBattleEnabled(data.cardById(id)));const c=data.cardById('bw10-95');assert.equal(c.aceSpec,true);assert.equal(c.maxDeckCopies,1);});
