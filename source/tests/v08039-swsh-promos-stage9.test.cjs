'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const builder=require('../app/src/main/assets/tcg-classic-deck-builder');
const picker=require('../app/src/main/assets/tcg-classic-set-picker');
const opponent=require('../app/src/main/assets/tcg-classic-opponents');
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



const id=n=>'swshp-SWSH'+String(n).padStart(3,'0');
const ids=[21,128,135,144,189,230,257,286];
test('Stage 9 enables all eight individual prints and preserves unique collection identities',()=>{
 assert.equal(data.coverage().swshPromos.total,307);assert.ok(data.coverage().swshPromos.enabled>=280);
 for(const n of ids){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible,id(n));assert.equal(c.image,`https://images.pokemontcg.io/swshp/${c.number}.png`);assert.equal(data.projectOwnedCards([{id:c.id,quantity:2}])[0]?.gameplayId,c.id);for(const a of [...(c.attacks||[]),...(c.abilities||[])])assert.deepEqual(fx.validateEffect(a.effect),[],c.id+' '+a.name);}
 assert.equal(data.cardById(id(135)).levelUpFrom,'Zacian');assert.equal(data.cardById(id(144)).pokemonStar,true);assert.equal(data.cardById(id(230)).radiant,true);assert.equal(data.cardById(id(286)).prizeCards,3);
});
for(const side of ['player','opponent']){
 test(side+' Ice Bonus discards Water from hand and only then draws three',()=>{const {s,us}=scene(side,id(128));us.active.energy={Water:1};us.hand=[ref('dp1-125','water'),ref('dp1-126','lightning')];attack(s,side,0);assert.equal(us.hand.length,4);assert.ok(!us.hand.some(r=>r.uid==='water'));assert.ok(us.hand.some(r=>r.uid==='lightning'));assert.equal(us.energyDiscard.Water,1);});
 test(side+' Ice Bonus does not draw without Water payment',()=>{const {s,us}=scene(side,id(128));us.active.energy={Water:1};us.hand=[ref('dp1-126','lightning')];attack(s,side,0);assert.deepEqual(us.hand.map(r=>r.uid),['lightning']);assert.equal(us.energyDiscard.Water||0,0);});
 test(side+' Flight Up attaches up to three discarded basics to one Benched Pokémon',()=>{const {s,us}=scene(side,id(189));us.active.energy={Fire:1};us.energyDiscard={Water:2,Fire:1};us.discard=[ref('swsh1-186','special'),ref('dp1-126','physical-lightning')];attack(s,side,0);const counts=us.bench.map(p=>Object.values(p.energy).reduce((a,b)=>a+b,0));assert.deepEqual(counts.sort((a,b)=>a-b),[0,3]);assert.equal(us.active.energy.Fire,1);assert.ok(us.discard.some(r=>r.uid==='special'));assert.equal(Object.values(us.energyDiscard).reduce((a,b)=>a+b,0)+Number(us.discard.some(r=>r.uid==='physical-lightning')),1);});
 test(side+' Tail Charge recovers only Lightning to a single recipient',()=>{const {s,us}=scene(side,id(286));us.active.energy={Lightning:1};us.energyDiscard={Lightning:2,Water:3};us.discard=[ref('dp1-126','physical-lightning'),ref('swsh1-186','special')];attack(s,side,0);assert.equal(us.energyDiscard.Lightning,0);assert.equal(us.energyDiscard.Water,3);assert.equal(us.discard.length,1);assert.equal(us.discard[0].uid,'special');assert.deepEqual([us.active.energy.Lightning-1,...us.bench.map(p=>p.energy.Lightning||0)].sort((a,b)=>a-b),[0,0,3]);});
 test(side+' Twinkle Gathering counts distinct board types, not Pokémon or Energy types',()=>{const {s,us}=scene(side,id(230));us.active.energy={Lightning:1};us.bench=[slot('sv1-30','fire1',0),slot('sv1-30','fire2',1)];attack(s,side,0);assert.equal(us.hand.length,2);assert.ok(us.hand.every(r=>r.uid.includes('d')));});
 test(side+' Lost Hack sends chosen opposing Special Energy to Lost Zone only',()=>{const {s,us,them}=scene(side,id(257));us.active.energy={Lightning:1};them.active.energy={Water:1};them.bench[0].specialEnergy=[ref('swsh1-186','enemy-special')];us.bench[0].specialEnergy=[ref('swsh1-186','own-special')];attack(s,side,0);assert.equal(them.bench[0].specialEnergy.length,0);assert.ok(them.lostZone.some(r=>r.uid==='enemy-special'));assert.ok(!them.discard.some(r=>r.uid==='enemy-special'));assert.equal(them.active.energy.Water,1);assert.equal(us.bench[0].specialEnergy.length,1);});
 test(side+' Teapot of Surprises puts a random attacker hand card on deck bottom, even on KO',()=>{const {s,us,them}=scene(side,id(4));us.active.energy={Fire:3};us.hand=[ref('sv1-30','victim')];them.active=slot(id(21),'teapot');them.active.damage=50;attack(s,side,1);assert.ok(!us.hand.some(r=>r.uid==='victim'));assert.equal(us.deck.at(-1)?.uid,'victim');assert.ok(them.discard.some(r=>r.cardId===id(21)));});
 test(side+' Greninja Star places one damage counter only when benched from hand',()=>{const {s,us,them}=scene(side,'sv1-30');us.hand=[ref(id(144),'greninja')];act(s,side,a=>a.type==='bench'&&a.cardId===id(144));finish(s);assert.equal([them.active,...them.bench].reduce((sum,p)=>sum+Number(p.damage||0),0),10);assert.ok(us.bench.some(p=>p.cardId===id(144)));});
 test(side+' Zacian LV.X levels up an Active Zacian, retains Crunch, and bypasses Sturdy Shield',()=>{const {s,us,them}=scene(side,id(33));us.active.energy={Metal:3};us.hand=[ref(id(135),'level')];act(s,side,a=>a.type==='evolve'&&a.cardId===id(135)&&a.target==='active');assert.equal(us.active.cardId,id(135));assert.ok(core.legalActions(s,side).some(a=>a.type==='attack'&&a.attackCardId===id(33)));them.active=slot(id(34),'shield');act(s,side,a=>a.type==='attack'&&a.attackCardId===id(33)&&a.attackIndex===0);finish(s);assert.equal(them.active.damage,60);});
}
