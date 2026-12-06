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
const ids=[34, 41, 55, 72, 87, 129, 132, 136, 137, 138, 153, 210, 211, 246, 273, 275, 296];
test('Stage 8 prints independently collectable and schema valid',()=>{
 assert.equal(data.coverage().swshPromos.total,307);assert.ok(data.coverage().swshPromos.enabled>=272);
 const cards=data.CARDS.filter(c=>c.setId==='swshp');assert.equal(cards.length,new Set(cards.map(c=>c.id)).size);
 for(const n of ids){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible,id(n));assert.equal(c.image,`https://images.pokemontcg.io/swshp/${c.number}.png`);assert.equal(data.projectOwnedCards([{id:c.id,quantity:2}])[0]?.gameplayId,c.id);for(const a of [...(c.attacks||[]),...(c.abilities||[]),...(c.effect?[c]:[])])assert.deepEqual(fx.validateEffect(a.effect),[],c.id+' '+a.name);}
 assert.equal(data.cardById(id(87)).prizeCards,3);assert.equal(data.cardById(id(210)).fusionStrike,true);assert.equal(data.cardById(id(296)).effect.effect.condition.amount,3);
});
for(const side of ['player','opponent']){
 test(side+' Hatterene switches opposing Bench and confuses the new Active',()=>{const {s,us,them}=scene(side,id(55));us.active.energy={Psychic:2};const old=them.active.uid;attack(s,side,0);assert.notEqual(them.active.uid,old);assert.equal(them.active.conditions.confusion,true);});
 test(side+' Vaporeon counts Water rather than all Energy',()=>{const {s,us,them}=scene(side,id(72));us.active.energy={Water:2,Fire:1};attack(s,side,0);assert.equal(them.active.damage,100);});
 test(side+' Weavile targets a damaged Bench Pokémon at double its existing damage',()=>{const {s,us,them}=scene(side,id(246));us.active.energy={Darkness:1};them.bench[0].damage=30;attack(s,side,0);assert.equal(them.active.damage,0);assert.equal(them.bench[0].damage,90);assert.equal(them.bench[1].damage,0);});
 test(side+' Mixed Call selects a Pokémon and a Supporter, not an Item',()=>{const {s,us}=scene(side,id(210));us.active.energy={Psychic:1};us.deck=[ref('sv1-30','mon'),ref('swsh2-164','item'),ref('swsh6-145','supporter')];attack(s,side,0);assert.deepEqual(us.hand.map(x=>x.uid).sort(),['mon','supporter']);});
 test(side+' Submerge Silently restricted to second player first turn',()=>{const {s,us}=scene(side,id(273));us.active.energy={Water:1};const available=()=>core.legalActions(s,side).some(a=>a.type==='attack'&&a.attackIndex===0);assert.equal(available(),false);us.turnCount=1;s.firstSide=side==='player'?'opponent':'player';s.turnNumber=2;assert.equal(available(),true);s.firstSide=side;assert.equal(available(),false);});
 test(side+' Manaphy benches at most two opposing Basic Pokémon and not Trainers',()=>{const {s,us,them}=scene(side,id(275));us.active.energy={Water:1};them.bench=[];them.hand=[ref('sv1-30','mon1'),ref('sv1-30','mon2'),ref('sv1-30','mon3'),ref('swsh6-145','supporter')];attack(s,side,0);assert.equal(them.bench.length,2);assert.equal(them.hand.filter(x=>x.uid.startsWith('mon')).length,1);assert.ok(them.hand.some(x=>x.uid==='supporter'));});
 test(side+' Sturdy Shield reduces damage by 20',()=>{const {s,us,them}=scene(side,id(4));us.active.energy={Fire:3};them.active=slot(id(34),'shield');attack(s,side,1);assert.equal(them.active.damage,110);});
 test(side+' Watery Shroud prevents bench damage but not active damage',()=>{const {s,us,them}=scene(side,id(130));us.active.energy={Water:2};them.bench[0]=slot(id(72),'shroud',0);attack(s,side,0);assert.equal(them.bench[0].damage,0);assert.equal(them.bench[1].damage,10);});
 test(side+' Wet Claw returns an attached Energy to opponent hand',()=>{const {s,us,them}=scene(side,id(136));us.active.energy={Water:2};them.active.energy={Fire:1};attack(s,side,1);assert.equal(them.active.energy.Fire||0,0);assert.ok(them.hand.some(x=>data.cardById(x.cardId)?.energyType==='Fire'||data.cardById(x.cardId)?.subtype==='Fire'));});

}
