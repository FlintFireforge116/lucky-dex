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


test('DP promos all 56 mixed-only prints enabled',()=>{const set=data.SETS.find(x=>x.id==='dpp');assert.equal(set.complete,true);assert.equal(set.mixedOnly,true);assert.equal(data.coverage().dpPromos.enabled,56);for(let n=1;n<=56;n++){const c=data.cardById('dpp-DP'+String(n).padStart(2,'0'));assert.ok(c?.battleEnabled&&c.deckEligible,c?.id);for(const a of [...(c.attacks||[]),...(c.abilities||[])])assert.deepEqual(fx.validateEffect(a.effect),[]);}});
for(const side of ['player','opponent']){
 test(side+' Bind Eye preserves conditions on opposing evolution and not on bench',()=>{for(const active of [true,false]){const {s,us,them}=scene(side,'sv1-30');them.active=slot(active?'dpp-DP36':'sv1-30','foe');them.bench[0]=slot(active?'sv1-30':'dpp-DP36','foeb',0);us.active.playedOnSideTurn=1;us.active.conditions={poison:true,burn:true,confusion:true};us.hand=[ref('sv1-32','evo')];act(s,side,a=>a.type==='evolve');assert.deepEqual(us.active.conditions,active?{poison:true,burn:true,confusion:true}:{});}});
 test(side+' Bind Eye preserves on shared devolution path but not switching',()=>{const {s,us,them}=scene(side,'sv1-32');them.active=slot('dpp-DP36','gliscor');us.active.stack=['sv1-30','sv1-32'];us.active.conditions={sleep:true,poison:true};us.active.stack.pop();us.active.cardId='sv1-30';fx.clearTemporaryEffects(s,us.active,true);assert.deepEqual(us.active.conditions,{sleep:true,poison:true});fx.clearTemporaryEffects(s,us.active);assert.deepEqual(us.active.conditions,{});});
 test(side+' Cutting Turn heads places counters and shuffles all attachments; tails does nothing',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,'dpp-DP36');us.active.energy={Fire:1};us.active.stack=['dp5-60','dpp-DP36'];us.active.tool=ref('sv1-166','tool');flip(s,us,heads);const target=them.active;attack(s,side,0);assert.equal(target.damage,heads?core.maxHp(s,side==='player'?'opponent':'player',target)-10:0);assert.equal(us.deck.some(r=>r.cardId==='dpp-DP36'),heads);assert.equal(us.deck.some(r=>r.uid==='tool'),heads);}});
 test(side+' Cutting Turn on a target already at 10 HP does not shuffle Gliscor',()=>{const {s,us,them}=scene(side,'dpp-DP36');us.active.energy={Fire:1};them.active.damage=core.maxHp(s,side==='player'?'opponent':'player',them.active)-10;flip(s,us,true);attack(s,side,0);assert.equal(us.active.cardId,'dpp-DP36');});
 test(side+' Invisible Tentacles takes only one physical card despite two sources',()=>{const {s,us,them}=scene(side,'sv1-30');us.active.energy={Grass:5,Fire:5};them.active=slot('dpp-DP38','g1');them.bench[0]=slot('dpp-DP38','g2',0);us.hand=[ref('sv1-188','one'),ref('sv1-180','two')];attack(s,side,0);assert.ok(us.discard.some(r=>r.uid==='one'));assert.ok(!us.discard.some(r=>r.uid==='two'));assert.equal(s.log.filter(x=>x.type==='platinumInvisibleTentacles').length,1);});
 test(side+' Invisible Tentacles prevents attack without a physical hand card',()=>{const {s,us,them}=scene(side,'sv1-30');us.active.energy={Grass:5,Fire:5};them.active=slot('dpp-DP38','g');assert.ok(!core.legalActions(s,side).some(x=>x.type==='attack'));assert.ok(core.legalActions(s,side).some(x=>x.type==='endTurn'));});
 test(side+' Darkness Lost sends active and bench KOs with attachments to Lost Zone',()=>{const {s,us,them}=scene(side,'dpp-DP38');us.active.energy={Psychic:2,Fire:2};const foe=side==='player'?'opponent':'player';them.active=slot('sv1-34','lostactive');them.bench[0]=slot('sv1-34','lostbench',0);for(const p of [them.active,them.bench[0]]){p.damage=core.maxHp(s,foe,p)-10;p.energy={Fire:1};p.tool=ref('sv1-166',p.uid+'tool');}const safe=them.bench[1];attack(s,side,0);assert.equal(them.lostZone.filter(r=>r.cardId==='sv1-34').length,2);assert.equal(them.lostZone.filter(r=>r.cardId==='base1-98').length,2);assert.ok(them.lostZone.some(r=>r.uid==='lostbenchtool'));assert.ok(them.lostZone.some(r=>r.uid==='lostactivetool'));assert.equal(them.discard.filter(r=>r.cardId==='sv1-34').length,0);assert.equal(safe.damage,30);});
}
