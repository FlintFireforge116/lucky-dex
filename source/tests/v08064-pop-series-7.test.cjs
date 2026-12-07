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




const cards=data.CARDS.filter(c=>c.setId==='pop7');
for(const c of cards)test(c.id+' metadata, ownership and valid effects',()=>{assert.ok(c.battleEnabled&&c.deckEligible);assert.equal(c.id,'pop7-'+c.number);for(const a of [...(c.attacks||[]),...(c.abilities||[]),...(c.effect?[{effect:c.effect}]:[])])assert.deepEqual(fx.validateEffect(a.effect),[]);for(const row of [{id:c.id},{id:'library:'+c.id},{_librarySetKey:'pop7',localId:c.number,name:c.name}])assert.equal(data.projectOwnedCards([{...row,quantity:1}])[0]?.gameplayId,c.id);assert.deepEqual(O.expertPoolRows([{gameplayId:c.id,quantity:4}],true),[]);});
test('complete mixed-only POP set',()=>{assert.equal(cards.length,17);assert.ok(data.SETS.find(s=>s.id==='pop7').mixedOnly);assert.ok(B.SET_IDS.includes('pop7'));assert.equal(O.generate({sets:['pop7'],type:'Water',seed:42}).ok,false);});





for(const side of ['player','opponent']){
 test(side+' Jamming does not stack across original and promo',()=>{const {s,us,them}=scene(side,'me1-100');them.active=slot('pop7-1','amp');them.bench=[slot('dp3-1','orig',0)];play(s,side,us,'dp3-124');assert.equal(us.active.damage,10);assert.deepEqual(us.bench.map(p=>p.damage),[10,10]);});
 test(side+' Sonic Blade leaves exactly 50 HP',()=>{const {s,us,them}=scene(side,'pop7-2');us.active.energy={Fighting:2};them.active=slot('me1-100','neutral');const target=them.active;attack(s,side,0);assert.equal(target.damage,data.cardById(target.cardId).hp-50);assert.notEqual(them.active.uid,target.uid);});
 test(side+' Psychic Cut turns selected Prize up',()=>{const {s,us,them}=scene(side,'pop7-2');us.active.energy={Psychic:3};them.active=slot('me1-100','neutral');const target=them.active;us.prizes=[ref('sv1-30','p0'),ref('sv1-32','p1')];let chosen=false;attack(s,side,1,opts=>{if(chosen)return opts.find(a=>a.choiceSkip);const c=opts.find(a=>a.choicePrizeIndex===1);if(c)chosen=true;return c;});assert.equal(us.prizes[1].faceUp,true);assert.ok(!us.prizes[0].faceUp);assert.equal(target.damage,80);});
 test(side+' Delibird Present can choose a Trainer',()=>{const {s,us}=scene(side,'pop7-6');us.deck=[ref('sv1-188','trainer'),ref('sv1-30','pokemon')];us.forceFirstCoinHeadTurn=s.turnNumber;attack(s,side,0,opts=>opts.find(a=>a.choiceDeckIndex===0)||opts.find(a=>a.choiceOption===0));assert.ok(us.hand.some(r=>r.uid==='trainer'));});
 for(const [id,type] of [['pop7-11','Grass'],['pop7-12','Fighting']])test(side+' '+id+' Wear Cloak retrieves correct discarded Energy once',()=>{const {s,us}=scene(side,id);us.energyDiscard={[type]:2};act(s,side,a=>a.type==='ability'&&a.cardId===id);finish(s);assert.equal(us.active.energy[type],1);assert.equal(us.energyDiscard[type],1);assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'&&a.cardId===id));});
 test(side+' Spinda Dish Out draws both ends',()=>{const {s,us}=scene(side,'pop7-17');us.active.energy={Water:1};us.deck=[ref('sv1-30','a'),ref('sv1-32','b'),ref('sv1-33','c')];attack(s,side,0);assert.deepEqual(us.hand.map(r=>r.uid).sort(),['a','c']);assert.deepEqual(us.deck.map(r=>r.uid),['b']);});
 test(side+' Latias Mist Ball discards Fire and Water only',()=>{const {s,us,them}=scene(side,'pop7-3');us.active.energy={Fire:1,Water:1,Grass:1};them.active=slot('me1-100','neutral');attack(s,side,1);assert.equal(us.active.energy.Fire||0,0);assert.equal(us.active.energy.Water||0,0);assert.equal(us.active.energy.Grass,1);});
 test(side+' Silver Wind modifier belongs to defender, not attacker',()=>{const {s,us,them}=scene(side,'pop7-5');them.active=slot('me1-100','neutral');const target=them.active;const turn=s.turnNumber;attack(s,side,0);assert.ok(s.modifiers.some(m=>m.targetUid===target.uid&&m.stat==='postWeaknessDamageTaken'&&m.amount===40));s.turnNumber=turn+2;s.activeSide=side;assert.equal(fx.modifierAmount(s,side==='player'?'opponent':'player',target,'postWeaknessDamageTaken',data.cardById),40);assert.equal(fx.modifierAmount(s,side,us.active,'postWeaknessAttackDamage',data.cardById),0);});
}
test('two-card POP pack',()=>{const policy=require('../app/src/main/assets/pack-policy-v0343');const set=data.SETS.find(s=>s.id==='pop7');assert.equal(policy.resolve(set).cardCount,2);assert.equal(policy.resolve(set).price,150);});
for(const side of ['player','opponent'])test(side+' Silver Wind adds 40 to another attacker only against the marked defender',()=>{
 for(const sameTarget of [true,false]){
  const {s,us,them}=scene(side,'pop7-5');them.active=slot('me1-100','marked');const turn=s.turnNumber;attack(s,side,0);
  s.turnNumber=turn+2;s.activeSide=side;s.phase='battle';us.turnCount++;us.active=slot('pop7-17','newAttacker');us.active.energy={Water:1};
  if(!sameTarget)them.active=slot('me1-100','unmarked');const target=them.active;attack(s,side,1);assert.equal(target.damage,sameTarget?50:10);
 }
});
