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
const ids=[54,55,62,63,86,87,167,168,169,170,171,172];
test('all twelve prints are playable and valid; matching links',()=>{assert.ok(data.coverage().xyPromos.enabled>=57);for(const n of ids){const c=data.cardById(id(n));assert.ok(c.battleEnabled&&c.deckEligible&&new RegExp("XY0*"+n+"-").test(c.image));for(const a of c.attacks||[])assert.deepEqual(fx.validateEffect(a.effect),[]);}for(const [base,mega,link] of [[167,168,169],[170,171,172]]){assert.equal(data.cardById(id(mega)).evolvesFrom,data.cardById(id(base)).name);assert.ok(fx.spiritLinkEvolution(data.cardById(id(link)),data.cardById(id(mega))));}});
function neutral(t){t.weaknessOverride='None';t.resistanceOverride='None';return t;}
function selectedAttack(s,side,index,selection){act(s,side,a=>a.type==='attack'&&a.attackIndex===index&&String(a.effectSelection)===selection);finish(s);}
for(const side of ['player','opponent']){
 test(side+' new Mega families evolve and matching Spirit Links preserve turn',()=>{for(const [base,mega,link] of [[167,168,169],[170,171,172],[54,86,null],[55,87,null],[62,63,null]])for(const linked of [false,true]){if(!link&&linked)continue;const {s,us}=scene(side,id(base));us.active.enteredTurn=1;us.active.playedTurn=1;us.hand=[ref(id(mega),'mega')];if(linked)us.active.tool=ref(id(link),'link');act(s,side,a=>a.type==='evolve'&&a.cardId===id(mega));finish(s);assert.equal(us.active.cardId,id(mega));assert.equal(s.activeSide===side,linked);}});
 test(side+' Shred ignores damage prevention',()=>{const {s,us,them}=scene(side,id(167));us.active.energy={Fighting:1};const t=neutral(them.active);t.attackGuard={type:'preventDamage',duration:'opponentTurn',expiresTurn:s.turnNumber,fromAttack:true};attack(s,side,0);assert.equal(t.damage,30);});
 test(side+' Fist of Focus attaches selected basic or special Energy from discard',()=>{for(const special of [false,true]){const {s,us,them}=scene(side,id(54));us.active.energy={Fire:1,Water:1};us.energyDiscard={Fire:1};us.discard=[ref('xy12-90','dce')];attack(s,side,0,choices=>choices.find(x=>Number(x.choiceOption)===(special?1:0))||choices[0]);assert.equal(us.energyDiscard.Fire,special?1:0);assert.equal(us.active.energy.Fire,special?1:2);assert.equal((us.active.specialEnergy||[]).length,special?1:0);}});
 test(side+' Flare Storm only flips for Fire Energy',()=>{const {s,us,them}=scene(side,id(54));us.active.energy={Fire:2,Water:2};const t=neutral(them.active);attack(s,side,1);const log=s.log.find(x=>x.type==='coin'&&x.coins===2);assert.ok(log);assert.equal(t.damage,100+20*log.heads);});
 test(side+' Mud Flood samples and returns Energy',()=>{const {s,us,them}=scene(side,id(55));us.active.energy={Water:1,Fire:2};us.energySupply=['Water','Water','Water','Water'];const t=neutral(them.active);attack(s,side,0);const log=s.log.find(x=>x.type==='coin'&&x.reason==='Mud Flood');assert.ok(log);assert.equal(t.damage,40+40*log.heads);assert.equal(us.energySupply.length,4);assert.equal(us.energyDiscard.Water||0,0);});
 test(side+' Strongarm Impact optionally mills both decks',()=>{for(const boost of [false,true]){const {s,us,them}=scene(side,id(87));us.active.energy={Water:4};const t=neutral(them.active);selectedAttack(s,side,0,boost?'boost':'keep');assert.equal(t.damage,boost?160:130);assert.equal(us.discard.length,boost?3:0);assert.equal(them.discard.length,boost?3:0);}});
 test(side+' Disaster Wing mills and only Trainers give a bonus',()=>{for(const trainer of [false,true]){const {s,us,them}=scene(side,id(63));us.active.energy={Darkness:2};them.deck[0]=ref(trainer?'sv1-188':'sv1-30','top');const t=neutral(them.active);attack(s,side,0);assert.equal(t.damage,trainer?160:80);assert.ok(them.discard.some(r=>r.uid==='top'));}});
 test(side+' Dark Edge debuffs the defending Pokémon before weakness',()=>{const {s,us,them}=scene(side,id(62));us.active.energy={Darkness:3};them.active=slot(id(167),'foeG');them.active.energy={Fighting:1};neutral(them.active);attack(s,side,1);assert.equal(fx.modifierAmount(s,s.activeSide,them.active,'attackDamage',data.cardById),-20);});
 test(side+' Moonsault Blaze gains 100 next own turn and loses it on switching',()=>{const {s,us,them}=scene(side,id(86));us.active.energy={Fire:4};neutral(them.active);attack(s,side,0);assert.ok(us.active.nextAttackBonuses.some(x=>x.attackName==='Moonsault Blaze'&&x.amount===100));fx.clearTemporaryEffects(s,us.active);assert.equal(us.active.nextAttackBonuses,undefined);});
 test(side+' Crimson Edge doubles existing damage only',()=>{const {s,us,them}=scene(side,id(168));us.active.energy={Water:1,Fighting:3};us.active.damage=30;const t=neutral(them.active);attack(s,side,0);assert.equal(t.damage,180);assert.equal(us.active.damage,60);});
 test(side+' Beastly Fang counts historical EX and modern ex but not V',()=>{const {s,us,them}=scene(side,id(170));us.active.energy={Fire:3};them.active=slot(id(167),'target');them.bench=[slot(id(168),'mega',0),slot('sv1-81','modern',1),slot('swsh1-1','other',2)];const t=neutral(them.active);assert.equal(core.attackDamagePreview(s,side,0).damage,160);attack(s,side,0);assert.equal(t.damage,160);});
 test(side+' Savage Wind lets player discard only the chosen basic Fire count',()=>{for(const n of [0,2]){const {s,us,them}=scene(side,id(171));us.active.energy={Fire:3,Water:2};us.active.specialEnergy=[ref('xy12-90','dce')];const t=neutral(them.active);selectedAttack(s,side,0,String(n));assert.equal(t.damage,100+40*n);assert.equal(us.active.energy.Fire,3-n);assert.equal(us.active.energy.Water,2);assert.equal(us.active.specialEnergy.length,1);assert.equal(us.energyDiscard.Fire||0,n);}});
 test(side+' Dragon Strike locks just itself for the next turn',()=>{const {s,us,them}=scene(side,id(170));us.active.energy={Fire:2,Water:2};neutral(them.active);attack(s,side,1);assert.ok(us.active.locks.some(l=>l.attackName==='Dragon Strike'));assert.equal(fx.isLocked(s,us.active,'attack','Beastly Fang'),false);});
}
