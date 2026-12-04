'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-pitch-black');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const rows=require('../data/classic/me5-print-compact.json');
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
const builder=require('../app/src/main/assets/tcg-classic-deck-builder');
const opponents=require('../app/src/main/assets/tcg-classic-opponents');
const picker=require('../app/src/main/assets/tcg-classic-set-picker');
test('Pitch Black print metadata, ownership, effects and set-completion gating',()=>{
 assert.equal(pre.SET.printedTotal,120);assert.equal(pre.SET.complete,rows.length===120);assert.equal(pre.CARDS.length,rows.length);assert.equal(new Set(rows.map(c=>c.id)).size,rows.length);
 for(const r of rows){const c=data.cardById(r.id);assert.equal(c,pre.cardById(r.id));assert.equal(c.setId,'me5');assert.equal(c.name,r.name);assert.equal(c.rarity,r.rarity);assert.equal(c.image,r.image);assert.ok(c.battleEnabled&&c.deckEligible,r.id);if(c.kind==='pokemon'){assert.equal(c.hp,r.hp);assert.equal(c.retreat,r.retreat);assert.equal(c.weakness,r.weakness);assert.equal(c.resistance,r.resistance);assert.deepEqual(c.attacks.map(a=>[a.name,a.cost,a.text]),r.attacks.map(a=>[a.name,a.cost.map(x=>codes[x]).join(''),a.text]));for(const a of [...c.attacks,...c.abilities])assert.ok(fx.supportsEffect(a.effect),r.id);}else assert.ok(fx.supportsEffect(c.effect),r.id);}
 assert.equal(data.prizeValue(pre.cardById('me5-48')),3);assert.equal(data.prizeValue(pre.cardById('me5-4')),2);
 const owned=data.projectOwnedCards([{id:'library:me5:003',quantity:1},{setId:'me5',number:'003/084',quantity:2},{id:'library:me5:098',quantity:1}]);assert.equal(owned.find(c=>c.gameplayId==='me5-3').quantity,3);assert.equal(owned.find(c=>c.gameplayId==='me5-98').quantity,1);assert.ok(builder.SET_IDS.includes('me5'));assert.ok(opponents.SETS.includes('me5'));assert.match(picker.html({ids:builder.SET_IDS,selected:['me5']}),/data-set-choice="me5"/);assert.equal(opponents.generate({sets:['me5'],type:'Fire',seed:23}).ok,pre.SET.complete);
});
for(const side of ['player','opponent']){
 test(side+' Palafin bonus requires exactly one Prize',()=>{for(const count of [1,2]){const {s,us,them}=scene(side,'me5-22');us.active.energy={Water:2};them.active=slot('me5-16','target');them.prizes=Array.from({length:count},(_,i)=>ref('me5-2','p'+i));attack(s,side,0);assert.equal(them.active.damage,count===1?280:80);}});
 test(side+' Zeraora counts Lightning not other Energy',()=>{const {s,us,them}=scene(side,'me5-27');us.active.energy={Lightning:3,Fire:2};them.active=slot('me1-100','target');attack(s,side,0);assert.equal(them.active.damage,180);});
 test(side+' Slowbro bonus only with empty hand',()=>{for(const empty of [true,false]){const {s,us,them}=scene(side,'me5-30');us.active.energy={Psychic:1};if(!empty)us.hand=[ref('me5-3','one')];them.active=slot('me1-100','target');attack(s,side,0);assert.equal(them.active.damage,empty?210:50);}});
 test(side+' Morpeko scales damage with own counters',()=>{const {s,us,them}=scene(side,'me5-55');us.active.energy={Darkness:2};us.active.damage=30;them.active=slot('me1-100','target');attack(s,side,1);assert.equal(them.active.damage,160);});
 test(side+' Malamar needs confusion',()=>{for(const confused of [true,false]){const {s,us,them}=scene(side,'me5-52');us.active.energy={Darkness:1};them.active=slot('me1-100','target');if(confused)them.active.conditions={confusion:true};attack(s,side,1);assert.equal(them.active.damage,confused?130:0);}});
 test(side+' Toucannon counts both benches',()=>{const {s,us,them}=scene(side,'me5-68');us.active.energy={Fire:1};them.active=slot('me1-100','target');attack(s,side,0);assert.equal(them.active.damage,140);});
 test(side+' Aerial Draw once per turn',()=>{const {s,us}=scene(side,'me5-68');act(s,side,a=>a.type==='ability');finish(s);assert.equal(us.hand.length,1);assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));});
 test(side+' Lurantis bonus tracks healing this turn',()=>{for(const healed of [true,false]){const {s,us,them}=scene(side,'me5-4');us.active.energy={Grass:1};if(healed)us.active.xy8HealedTurn=s.turnNumber;them.active=slot('me1-100','target');attack(s,side,0);assert.equal(them.active.damage,healed?260:60);}});
 test(side+' Chandelure adds retreat cost and scales Phantom Maze',()=>{const {s,us,them}=scene(side,'me5-38');us.active.energy={Psychic:2};them.active=slot('me5-16','target');them.active.damage=0;const target=them.active;attack(s,side,0);assert.equal(target.damage,380);});
 test(side+' Darkrai needs injured friendly Bench for Dusk Raid',()=>{for(const damaged of [true,false]){const {s,us,them}=scene(side,'me5-48');us.active.energy={Darkness:2};them.active=slot('me5-16','target');if(damaged)us.bench[0].damage=10;attack(s,side,0);assert.equal(them.active.damage,damaged?220:110);}});
 test(side+' Silvally only searches when its hand is empty',()=>{const {s,us}=scene(side,'me5-70');us.deck.push(ref('sv1-189','supporter'));us.hand=[ref('me5-3','block')];assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));us.hand=[];act(s,side,a=>a.type==='ability');finish(s);assert.ok(us.hand.some(r=>r.uid==='supporter'));});
 test(side+' Wailord sleep affects attacker only',()=>{const {s,us,them}=scene(side,'me5-16');us.active.energy={Water:5};them.active=slot('me1-100','target');attack(s,side,1);assert.equal(them.active.damage,270);assert.ok(s.log.some(e=>e.type==='status'&&e.status==='sleep')||us.active.conditions.sleep);assert.ok(!them.active.conditions.sleep);});
}
