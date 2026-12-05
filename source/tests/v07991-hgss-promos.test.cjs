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


const id=n=>'hgssp-HGSS'+String(n).padStart(2,'0');
test('all 25 HGSS promos registered, validated and mixed-only',()=>{const set=data.SETS.find(x=>x.id==='hgssp');assert.equal(set.complete,true);assert.equal(set.mixedOnly,true);assert.equal(data.coverage().hgssPromos.enabled,25);for(let n=1;n<=25;n++){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible,id(n));for(const a of [...(c.attacks||[]),...(c.abilities||[]),...(c.effect?[c]:[])])assert.deepEqual(fx.validateEffect(a.effect),[]);if(c.reprintOf&&n!==18){const base=data.cardById(c.reprintOf);assert.deepEqual(c.attacks,base.attacks);assert.deepEqual(c.abilities,base.abilities);}}});
for(const side of ['player','opponent']){
 test(side+' Sacred Fire targets selected Pokemon and ignores weakness/resistance',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,id(1));us.active.energy={Fire:4};const target=them.bench[0];flip(s,us,heads);act(s,side,a=>a.type==='attack'&&a.attackIndex===1&&a.target==='opponentBench'&&a.benchIndex===0);finish(s);assert.equal(target.damage,heads?80:0);}});
 test(side+' Aeroblast bonus per coin',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,id(2));us.active.energy={Water:4};if(heads){flip(s,us,true);s.rngState=1;}else us.dp2ForceTailsUntil=s.turnNumber;const target=them.active;attack(s,side,1);assert.equal(target.damage,heads?90:50);}});
 test(side+' Thunderbolt discards all Energy, Flare Blitz only Fire',()=>{for(const n of [3,20]){const {s,us}=scene(side,id(n));us.active.energy={Lightning:4,Fire:3,Water:1};attack(s,side,n===3?1:0);assert.equal(Object.values(us.active.energy).reduce((a,b)=>a+b,0),n===3?0:5);}});
 test(side+' Tenacious Bind and Shortcut modify retreat only for applicable Pokemon',()=>{const {s,us,them}=scene(side,id(22));const foe=side==='player'?'opponent':'player';them.active=slot(id(4),'w');us.bench[0]=slot(id(23),'p2',0);assert.equal(fx.modifierAmount(s,side,us.active,'retreatCost',data.cardById),1);them.active=slot('sv1-30','other');assert.equal(fx.modifierAmount(s,side,us.active,'retreatCost',data.cardById),-1);us.active=slot(id(11),'latios');assert.equal(fx.modifierAmount(s,side,us.active,'retreatCost',data.cardById),0);us.bench[1]=slot(id(10),'latias',1);assert.ok(fx.modifierAmount(s,side,us.active,'retreatCost',data.cardById)<=-2);});
 test(side+' Night Scope reveals once, disabled by Special Conditions',()=>{const {s,us,them}=scene(side,id(6));them.hand=[ref('sv1-188','seen')];us.active.conditions={poison:true};assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));us.active.conditions={};act(s,side,a=>a.type==='ability');assert.ok(s.log.some(x=>x.type==='revealHand'));assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));});
 test(side+' Infinite Wind heals bench only if Latios is benched',()=>{for(const partner of [true,false]){const {s,us}=scene(side,id(10));us.active.energy={Fire:3};us.active.damage=30;us.bench[0]=slot(partner?id(11):'sv1-30','partner',0);for(const p of us.bench)p.damage=30;attack(s,side,1);assert.equal(us.active.damage,30);assert.deepEqual(us.bench.map(p=>p.damage),partner?[10,10]:[30,30]);}});
 test(side+' Fermenting Liquid triggers on physical hand attachment',()=>{const {s,us}=scene(side,id(15));const c=data.CARDS.find(c=>c.basicEnergy&&c.subtype==='Grass');us.hand=[ref(c.id,'energy')];const before=us.deck.length;act(s,side,a=>a.type==='attachSpecial'&&a.target==='active');assert.equal(us.deck.length,before-1);});
 test(side+' prime reprint powers are gated when no legal target or energy',()=>{for(const n of [7,8,9]){const {s}=scene(side,id(n));assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'),id(n));}});
 test(side+' Ferry only returns a Supporter and Version Update only Porygon2',()=>{for(const n of [14,22]){const {s,us}=scene(side,id(n));us.active.energy={Water:2};const target=n===14?'sv1-189':'hgss4-49';const wrong=n===14?'sv1-188':'hgss4-73';const pile=n===14?'discard':'deck';us[pile]=[ref(target,'valid'),ref(wrong,'wrong')];attack(s,side,n===14?0:1);assert.ok(us.hand.some(r=>r.uid==='valid'));assert.ok(!us.hand.some(r=>r.uid==='wrong'));}});
}
