'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const builder=require('../app/src/main/assets/tcg-classic-deck-builder');
const picker=require('../app/src/main/assets/tcg-classic-set-picker');
const opponent=require('../app/src/main/assets/tcg-classic-opponents');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N',Fairy:'Y'};
const types=['Psychic','Lightning','Water','Fire','Metal','Fighting'];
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



const id=n=>'swshp-SWSH'+String(n).padStart(3,'0');
const ai=require('../app/src/main/assets/tcgp-battle-ai');
const g=id(155);
const refs=()=>Array.from({length:4},(_,i)=>ref(id(155+i),'piece-'+(155+i)));
test('all 307 Sword & Shield promos enabled; Greninja quartet complete',()=>{assert.deepEqual(data.coverage().swshPromos,{total:307,enabled:307});for(const r of refs()){const c=data.cardById(r.cardId);assert.equal(c.hp,300);assert.equal(c.stage,'V-UNION');assert.equal(c.attacks.length,4);assert.equal(c.abilities.length,3);assert.equal(data.prizeValue(c),3);for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[]);}});
for(const side of ['player','opponent']){
 test(`${side}: Oak into Greninja assembly`,()=>{const {s,us}=scene(side,'sv10-104');us.hand=[...refs(),ref('base1-88','oak')];act(s,side,a=>a.type==='trainer'&&a.cardId==='base1-88');finish(s);assert.equal(us.hand.length,7);act(s,side,a=>a.type==='vUnionBench');assert.equal(us.bench[2].cardId,g);assert.deepEqual(us.bench[2].vUnionParts.map(r=>r.uid),refs().map(r=>r.uid));});
 test(`${side}: Aqua Edge and Twister Shuriken`,()=>{let {s,us,them}=scene(side,g);us.active.energy={Water:3};attack(s,side,1);assert.equal(them.active.damage,130);({s,us,them}=scene(side,g));us.active.energy={Water:3};attack(s,side,2);assert.equal(them.active.damage,0);assert.deepEqual(them.bench.map(p=>p.damage),[100,100]);});
 test(`${side}: Waterfall Blind locks retreat`,()=>{const {s,us,them}=scene(side,g);us.active.energy={Water:3};them.active=slot(id(139),'defender');attack(s,side,3);assert.equal(them.active.damage,180);assert.ok(them.active.locks.some(x=>x.action==='retreat'));});
 test(`${side}: Union Gain recovers only Water`,()=>{const {s,us}=scene(side,g);us.active.energy={Water:1};us.energyDiscard={Water:3,Lightning:2};attack(s,side,0);assert.equal(us.active.energy.Water,3);assert.equal(us.energyDiscard.Water,1);assert.equal(us.energyDiscard.Lightning,2);});
 test(`${side}: Feel the Way reveals hand once per turn from bench`,()=>{const {s,us,them}=scene(side,'sv10-104');us.bench[0]=slot(g,'greninja',0);them.hand=[ref('base1-88','hidden')];act(s,side,a=>a.type==='ability'&&a.cardId===g&&a.abilityIndex===2);assert.ok(s.log.some(x=>x.type==='revealHand'&&x.cards.includes('base1-88')));assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'&&a.cardId===g&&a.abilityIndex===2));});
 test(`${side}: poison immunity does not prevent attack damage or paralysis`,()=>{const {s,us,them}=scene(side,id(17));us.active.energy={Lightning:3};them.active=slot(g,'defender');attack(s,side,1);assert.equal(them.active.damage,240);assert.ok(!them.active.conditions?.poison);const b=scene(side,id(139));b.us.active.energy={Lightning:2};b.them.active=slot(g,'defender');flip(b.s,b.us,true);attack(b.s,side,1);assert.equal(b.them.active.damage,240);assert.ok(b.them.active.conditions?.paralysis);});
 test(`${side}: Base Energy Removal cannot touch Greninja, but can hit another Pokemon`,()=>{const {s,us,them}=scene(side,'sv10-104');them.active=slot(g,'protected');them.active.energy={Water:2};them.bench[0].energy={Water:2};us.hand=[ref('base1-92','removal')];const acts=core.legalActions(s,side).filter(a=>a.type==='trainer'&&a.cardId==='base1-92');assert.ok(acts.length);assert.ok(!acts.some(a=>a.target==='opponentActive'));core.applyAction(s,side,acts.find(a=>a.target==='opponentBench'&&a.benchIndex===0)||acts[0]);finish(s,choices=>choices.find(x=>x.choiceTarget==='bench'&&x.choiceBenchIndex===0)||choices.find(x=>!x.choiceSkip));assert.equal(them.active.energy.Water,2);assert.equal(them.bench[0].energy.Water,1);});
 test(`${side}: Gust of Wind cannot move protected Greninja; Boss can`,()=>{const {s,us,them}=scene(side,'sv10-104');them.active=slot(g,'protected');us.hand=[ref('base1-93','gust'),ref('sv2-172','boss')];const a=core.legalActions(s,side).find(a=>a.type==='trainer'&&a.cardId==='base1-93');if(a){core.applyAction(s,side,a);finish(s);}assert.equal(them.active.cardId,g);act(s,side,a=>a.type==='trainer'&&a.cardId==='sv2-172');finish(s);assert.notEqual(them.active.cardId,g);});
 test(`${side}: own Potion still heals Greninja`,()=>{const {s,us}=scene(side,g);us.active.damage=70;us.hand=[ref('base1-94','potion')];act(s,side,a=>a.type==='trainer'&&a.cardId==='base1-94');finish(s);assert.equal(us.active.damage,50);});
 test(`${side}: Hypnotoxic Laser cannot inflict conditions`,()=>{const {s,us,them}=scene(side,'sv10-104');them.active=slot(g,'protected');us.hand=[ref('bw8-123','laser')];flip(s,us,true);const a=core.legalActions(s,side).find(a=>a.type==='trainer'&&a.cardId==='bw8-123');if(a){core.applyAction(s,side,a);finish(s);}assert.ok(!them.active.conditions?.poison&&!them.active.conditions?.sleep);});
 test(`${side}: ability suppression allows poison and Item effects`,()=>{const {s,us,them}=scene(side,'swsh2-113');them.active=slot(g,'protected');them.active.energy={Water:2};us.hand=[ref('base1-92','removal')];act(s,side,a=>a.type==='trainer'&&a.cardId==='base1-92');finish(s);assert.equal(them.active.energy.Water,1);assert.equal(fx.statusIsPrevented(s,them.active,data.cardById,'poison'),false);});
}
