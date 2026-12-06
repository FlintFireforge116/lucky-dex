'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N',Fairy:'Y'};
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless','Psychic'].includes(t));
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


const id=n=>'xyp-XY'+String(n).padStart(2,'0');
const neutral=p=>{p.weaknessOverride='None';p.resistanceOverride='None';return p;};
test('six new prints, valid effects and art',()=>{assert.ok(data.coverage().xyPromos.enabled>=205);for(const n of [23,40,50,58,92,93]){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible&&c.image);for(const a of [...c.attacks,...c.abilities||[]])assert.deepEqual(fx.validateEffect(a.effect),[]);}});
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' Whisk Away moves only chosen Pokémon to bottom and adds damage',()=>{for(const available of [true,false]){const {s,us,them}=scene(side,id(23));us.active.energy={Grass:1};neutral(them.active);them.hand=[ref('sv1-180','trainer'),...(available?[ref(id(40),'target')]:[])];act(s,side,a=>a.type==='attack'&&a.attackIndex===0&&(!available||a.effectSelection==='target'));finish(s);assert.equal(them.active.damage,available?60:30);assert.equal(them.deck.at(-1).uid==='target',available);assert.ok(them.hand.some(r=>r.uid==='trainer'));}});
 test(side+' Ditto borrows attacks with actual costs and retains own HP',()=>{const {s,us,them}=scene(side,id(40));them.active=neutral(slot(id(23),'shiftry'));us.active.energy={Grass:1};assert.equal(fx.maxHp(s,side,us.active,data.cardById),70);const legal=()=>core.legalActions(s,side).filter(a=>a.type==='attack');assert.ok(legal().some(a=>a.attackCardId===id(23)&&a.attackIndex===0),JSON.stringify(legal()));assert.ok(!legal().some(a=>a.attackCardId===id(23)&&a.attackIndex===1));us.active.abilitySuppressed=true;assert.ok(!legal().some(a=>a.attackCardId===id(23)));us.active.abilitySuppressed=false;us.energyDiscard={Water:1};attack(s,side,0);assert.equal(us.active.energy.Water,1);assert.equal(us.energyDiscard.Water,0);});
 test(side+' Pangoro HP follows active Bench count and Crazy Knuckle condition',()=>{for(const poison of [false,true]){const {s,us,them}=scene(side,id(50));assert.equal(fx.maxHp(s,side,us.active,data.cardById),140);us.active.abilitySuppressed=true;assert.equal(fx.maxHp(s,side,us.active,data.cardById),100);us.active.abilitySuppressed=false;assert.equal(fx.maxHp(s,side,us.bench[0],data.cardById),data.cardById(us.bench[0].cardId).hp);us.active.energy={Fighting:3};neutral(them.active);if(poison)us.active.conditions.poison={amount:10};attack(s,side,0);assert.equal(them.active.damage,poison?120:80);}});
 test(side+' Contrary forces tails only on opposing turn and while Active',()=>{const {s,us,them}=scene(side,id(23));them.active=slot(id(58),'malamar');us.active.energy={Grass:3};neutral(them.active);flip(s,us,true);attack(s,side,1);const roll=s.log.find(x=>x.type==='coin'&&x.coins===2);assert.ok(roll);assert.deepEqual(roll.results,[false,false]);assert.equal(them.active.damage,60);assert.ok(!fx.overthinkForcesTails(s,foe,data.cardById));s.activeSide=side;them.active.abilitySuppressed=true;assert.ok(!fx.overthinkForcesTails(s,side,data.cardById));});
 test(side+' Conform confuses only on matching hand sizes',()=>{for(const same of [true,false]){const {s,us,them}=scene(side,id(58));us.active.energy={Darkness:3};neutral(them.active);if(!same)them.hand=[ref(id(23),'extra')];attack(s,side,0);assert.equal(them.active.damage,40);assert.equal(!!them.active.conditions.confusion,same);}});
 test(side+' Energy Hunt recovers up to shared heads, only to Benched historical EX',()=>{const {s,us}=scene(side,id(92));us.active.energy={Psychic:1};us.bench[0]=slot(id(29),'oldex',0);us.energyDiscard={Water:3};flip(s,us,true);attack(s,side,0);const roll=s.log.find(x=>x.reason==='Energy Hunt');assert.ok(roll?.heads>=1);assert.equal(us.bench[0].energy.Water,roll.heads);assert.equal(us.energyDiscard.Water,3-roll.heads);assert.equal(us.bench[1].energy.Water||0,0);});
 test(side+' Sparkle Motion places counters on all opposing Pokémon',()=>{const {s,us,them}=scene(side,id(93));us.active.energy={Grass:1};attack(s,side,0);assert.equal(them.active.damage,10);assert.ok(them.bench.every(p=>p.damage===10));});
 test(side+' Leap Through Time heads shuffles Pokémon and attachments without Prize, tails normal KO',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,id(25));us.active.energy={Darkness:4};them.active=neutral(slot(id(93),'celebi'));them.active.energy={Grass:1};them.active.specialEnergy=[ref('xy12-90','special')];us.hand=[ref(id(40),'payment')];s.rngState=heads?1:8192;const old=us.prizes.length;attack(s,side,1);const roll=s.log.find(x=>x.reason==='Leap Through Time');assert.ok(roll);assert.equal(roll.heads,heads);assert.equal(them.deck.some(r=>r.cardId===id(93)),heads);assert.equal(them.deck.some(r=>r.uid==='special'),heads);assert.equal(them.discard.some(r=>r.cardId===id(93)),!heads);assert.equal((s.pendingPrizeClaims||[]).some(q=>q.side===side)||us.prizes.length<old,!heads);assert.equal(them.bench.length,2);}});
}
