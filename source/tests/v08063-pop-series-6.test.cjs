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




const cards=data.CARDS.filter(c=>c.setId==='pop6');
for(const c of cards)test(c.id+' metadata, ownership and valid effects',()=>{assert.ok(c.battleEnabled&&c.deckEligible);assert.equal(c.id,'pop6-'+c.number);for(const a of [...(c.attacks||[]),...(c.abilities||[]),...(c.effect?[{effect:c.effect}]:[])])assert.deepEqual(fx.validateEffect(a.effect),[]);for(const row of [{id:c.id},{id:'library:'+c.id},{_librarySetKey:'pop6',localId:c.number,name:c.name}])assert.equal(data.projectOwnedCards([{...row,quantity:1}])[0]?.gameplayId,c.id);assert.deepEqual(O.expertPoolRows([{gameplayId:c.id,quantity:4}],true),[]);});
test('complete mixed-only POP set',()=>{assert.equal(cards.length,17);assert.ok(data.SETS.find(s=>s.id==='pop6').mixedOnly);assert.ok(B.SET_IDS.includes('pop6'));assert.equal(O.generate({sets:['pop6'],type:'Water',seed:42}).ok,false);});




for(const side of ['player','opponent']){
 test(side+' Oran Berry heals own active and bench only',()=>{const {s,us,them}=scene(side,'pop6-7');us.active.damage=20;us.bench=[slot('pop6-9','berry',0),slot('pop6-8','normal',1)];us.bench.forEach(p=>p.damage=20);them.active=slot('pop6-7','foe');them.active.damage=20;act(s,side,a=>a.type==='endTurn');assert.equal(us.active.damage,10);assert.equal(us.bench[0].damage,10);assert.equal(us.bench[1].damage,20);assert.equal(them.active.damage,20);});
 test(side+' Oran Berry respects healing blocks',()=>{const {s,us}=scene(side,'pop6-9');us.active.damage=20;us.active.healingBlockedUntil=s.turnNumber+1;act(s,side,a=>a.type==='endTurn');assert.equal(us.active.damage,20);});
 test(side+' Spark hits two distinct targets',()=>{const {s,us,them}=scene(side,'pop6-9');us.active.energy={Lightning:2};them.active=slot('me1-100','neutral');const target=them.active;attack(s,side,0);assert.equal(target.damage,10);assert.deepEqual(them.bench.map(p=>p.damage),[10,10]);});
 test(side+' Protective Wall protects the bench, not active',()=>{const {s,us,them}=scene(side,'pop6-9');us.active.energy={Lightning:2};them.active=slot('me1-100','neutral');them.bench=[slot('pop6-1','wall',0),slot('pop6-8','other',1)];const target=them.active;attack(s,side,0);assert.equal(target.damage,10);assert.deepEqual(them.bench.map(p=>p.damage),[0,0]);});
 test(side+' Anger Revenge requires prior opposing attack damage',()=>{for(const damaged of [true,false]){const {s,us,them}=scene(side,'pop6-1');us.active.energy={Metal:3};them.active=slot('me1-100','neutral');if(damaged)us.active.lastDamageSource={attack:true,turn:s.turnNumber-1,side:side==='player'?'opponent':'player',damage:10};attack(s,side,0);assert.equal(them.bench.reduce((n,p)=>n+p.damage,0),damaged?40:0);}});
 test(side+' Assurance doubles base damage at 60 remaining HP',()=>{for(const low of [true,false]){const {s,us,them}=scene(side,'pop6-5');us.active.energy={Fighting:2};them.active=slot('me1-100','neutral');const target=them.active;const hp=data.cardById(target.cardId).hp;target.damage=hp-(low?60:70);const before=target.damage;attack(s,side,0);assert.equal(target.damage-before,low?60:30);}});
 test(side+' Chimchar Ember keeps Energy on heads',()=>{const {s,us,them}=scene(side,'pop6-14');us.active.energy={Fire:2};us.forceFirstCoinHeadTurn=s.turnNumber;them.active=slot('me1-100','neutral');attack(s,side,1);assert.equal(us.active.energy.Fire,2);});
 test(side+' Chimchar Ember discards Fire on tails',()=>{const {s,us,them}=scene(side,'pop6-14');us.active.energy={Fire:1,Water:1};for(let seed=1;seed<100000;seed+=101){if(core.random({rngState:seed})>=.5){s.rngState=seed;break;}}them.active=slot('me1-100','neutral');attack(s,side,1);assert.equal(us.active.energy.Fire||0,0);assert.equal(us.active.energy.Water,1);});
 test(side+' Manaphy benches a Basic from deck',()=>{const {s,us}=scene(side,'pop6-3');us.active.energy={Water:1};attack(s,side,0);assert.equal(us.bench.length,3);});
 test(side+' Bidoof recovers a Trainer',()=>{const {s,us}=scene(side,'pop6-11');us.active.energy={Water:1};us.discard=[ref('sv1-188','trainer')];attack(s,side,1);assert.ok(us.hand.some(r=>r.uid==='trainer'));});
}
test('two-card POP pack',()=>{const policy=require('../app/src/main/assets/pack-policy-v0343');const set=data.SETS.find(s=>s.id==='pop6');assert.equal(policy.resolve(set).cardCount,2);assert.equal(policy.resolve(set).price,150);});

for(const side of ['player','opponent']){
 test(side+' Anger Revenge respects both original and reprint Protective Wall',()=>{for(const attacker of ['dp2-21','pop6-1'])for(const guard of ['dp2-21','pop6-1']){const {s,us,them}=scene(side,attacker);us.active.energy={Metal:3};us.active.lastDamageSource={attack:true,turn:s.turnNumber-1,side:side==='player'?'opponent':'player',damage:10};them.active=slot(guard,'wall');attack(s,side,0);assert.equal(them.bench.reduce((n,p)=>n+p.damage,0),0);}});
 test(side+' Drifloon Blowing Wind returns chosen bench and attachments',()=>{const {s,us}=scene(side,'pop6-6');us.active.energy={Psychic:1};us.forceFirstCoinHeadTurn=s.turnNumber;us.bench[1].energy={Water:1};const target=us.bench[1];attack(s,side,0,choices=>choices.find(a=>a.choiceBenchIndex===1));assert.ok(!us.bench.some(p=>p.uid===target.uid));assert.ok(us.deck.some(r=>r.uid===target.uid+'-rewind-'+target.cardId));assert.ok(us.deck.some(r=>r.cardId==='dp1-125'));});
}
test('held berry is described as a held item, not an ability in card inspector',()=>{const ui=require('../app/src/main/assets/tcgp-battle-ui');for(const id of ['pop6-7','pop6-9']){const html=ui.cardRulesHtml(data.cardById(id));assert.match(html,/Held item · Oran Berry/);assert.match(html,/end of your turn/);assert.doesNotMatch(html,/Poké-Body · Oran Berry/);}});
test('offline index provides all 17 exact POP 6 artwork references',async()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');const window={},context={window,navigator:{onLine:false},localStorage:{getItem:()=>null,setItem:()=>{}},console,Promise,Map,Set,Object,Array,Number,String,RegExp,JSON,Date};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../app/src/main/assets/card-art-library-v0165.js'),'utf8'),context);const index=await window.LuckyDexCardArt.getIndex();const set=index.sets.find(s=>s.k==='pop6');assert.equal(set.c.length,17);for(const row of set.c){const card=data.cardById(row[0]);assert.equal(row[4],card.image);assert.equal(row[2],card.name);}});
