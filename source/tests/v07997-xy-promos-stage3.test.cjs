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
const ids=[34,35,97,98,99,103,104,105,157,158,159];
test('all eleven promo prints are playable and their effects validate',()=>{assert.ok(data.coverage().xyPromos.enabled>=45);for(const n of ids){const c=data.cardById(id(n));assert.ok(c.battleEnabled&&c.deckEligible&&c.image.includes(c.number));for(const a of c.attacks||[])assert.deepEqual(fx.validateEffect(a.effect),[]);if(c.effect)assert.deepEqual(fx.validateEffect(c.effect),[]);}for(const [base,mega,link] of [[97,98,99],[103,104,105],[157,158,159]]){assert.equal(data.cardById(id(mega)).evolvesFrom,data.cardById(id(base)).name);assert.equal(data.cardById(id(mega)).prizeCards,2);assert.ok(fx.spiritLinkEvolution(data.cardById(id(link)),data.cardById(id(mega))));}});
for(const side of ['player','opponent']){
 test(side+' Mega Evolution ends the turn unless matching Spirit Link is attached',()=>{for(const [base,mega,link] of [[97,98,99],[103,104,105],[157,158,159],[34,35,null]])for(const linked of [false,true]){if(!link&&linked)continue;const {s,us}=scene(side,id(base));us.active.enteredTurn=1;us.active.playedTurn=1;us.hand=[ref(id(mega),'mega')];if(linked)us.active.tool=ref(id(link),'link');act(s,side,a=>a.type==='evolve'&&a.cardId===id(mega));finish(s);assert.equal(us.active.cardId,id(mega));assert.equal(s.activeSide===side,linked);}});
 test(side+' Rock Drill Dive hits both benches',()=>{const {s,us,them}=scene(side,id(98));us.active.energy={Fighting:3};them.active.weaknessOverride='None';them.active.resistanceOverride='None';const target=them.active;attack(s,side,0);assert.equal(target.damage,110);for(const p of [...us.bench,...them.bench])assert.equal(p.damage,10);});
 test(side+' Twin Grapple removes one chosen Energy per heads',()=>{const {s,us,them}=scene(side,id(104));us.active.energy={Fairy:3};them.active.energy={Water:2,Fire:2};them.active.weaknessOverride='None';them.active.resistanceOverride='None';s.rngState=1;const target=them.active;attack(s,side,0);const coin=s.log.find(l=>l.type==='coin'&&l.coins===2);assert.ok(coin);assert.equal(target.damage,130);assert.equal(fx.totalEnergy(target.energy),4-coin.heads);});
 test(side+' Double Scrapper affects only opposing attached Tools and respects choice to stop',()=>{for(const stop of [false,true]){const {s,us,them}=scene(side,id(157));us.active.energy={Grass:1};us.active.tool=ref('xy12-73','own');them.active.tool=ref('xy12-73','foe1');them.bench[0].tool=ref('xy12-75','foe2');them.bench[1].tool=ref('xy12-81','foe3');s.stadium=ref('bwp-BW95','stadium');attack(s,side,0,choices=>stop?choices.find(a=>String(a.choiceLabel||a.label).includes('Stop'))||choices.at(-1):choices[0]);assert.ok(us.active.tool);assert.ok(s.stadium);assert.equal([them.active,...them.bench].filter(p=>p.tool).length,stop?3:1);}});
 test(side+' Hazard Stinger discards all Energy and applies four-counter poison plus paralysis',()=>{const {s,us,them}=scene(side,id(158));us.active.energy={Grass:2,Fire:1};us.active.specialEnergy=[ref('xy12-90','dce')];them.active.weaknessOverride='None';them.active.resistanceOverride='None';const target=them.active;attack(s,side,0);assert.equal(fx.totalEnergy(us.active.energy),0);assert.equal(us.active.specialEnergy.length,0);assert.equal(target.conditions.poison.amount,40);assert.ok(target.conditions.paralysis);assert.equal(target.damage,80);});
 test(side+' Magnetic Laser optionally moves Metal from a selected Bench only',()=>{for(const skip of [false,true]){const {s,us,them}=scene(side,id(34));us.active.energy={Metal:1,Fire:1};us.bench[0].energy={Metal:1,Fire:1};us.bench[1].energy={Water:2};attack(s,side,0,choices=>skip?choices.at(-1):choices[0]);assert.equal(us.active.energy.Metal,skip?1:2);assert.equal(us.bench[0].energy.Metal,skip?1:0);assert.equal(us.bench[0].energy.Fire,1);}});
 test(side+' Gatling Slug counts Metal but not other Energy',()=>{const {s,us,them}=scene(side,id(35));us.active.energy={Metal:2,Fire:3};them.active.weaknessOverride='None';them.active.resistanceOverride='None';const target=them.active;attack(s,side,0);assert.equal(target.damage,150);});
}
