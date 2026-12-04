'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-30th-classic-collection');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const rows=require('../data/classic/me55c-print-compact.json');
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
test('30 distinct prints, three new source contracts and BREAK inheritance metadata',()=>{
 assert.equal(pre.CARDS.length,30);assert.equal(pre.SET.complete,true);assert.equal(new Set(pre.CARDS.map(c=>c.id)).size,30);
 for(const [id,orig,hp] of [['me55c-11g','bw10-11',170],['me55c-106m','xy5-106',210],['me55c-41','xy9-41',170]]){const c=data.cardById(id);assert.ok(c.battleEnabled&&c.deckEligible);assert.equal(c.reprintOf,orig);assert.equal(c.hp,hp);for(const e of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(e.effect),[]);}
 const g=data.cardById('me55c-41');assert.ok(g.breakEvolution);assert.equal(g.upgradeInheritance,'previous');assert.equal(g.evolvesFrom,'Greninja');assert.equal(data.prizeValue(g),1);
});
for(const side of ['player','opponent']){
 test(side+' Red Signal hand attachment to Active or Bench allows optional opposing switch',()=>{
 for(const target of ['active','bench'])for(const use of [true,false]){const {s,us,them}=scene(side,target==='active'?'me55c-11g':'sv1-30');if(target==='bench')us.bench[0]=slot('me55c-11g','genesect',0);us.hand=[ref('bw10-91','plasma')];const old=them.active.uid,wanted=them.bench[1].uid;act(s,side,a=>a.type==='attachSpecial'&&a.cardId==='bw10-91'&&a.target===target&&(target==='active'||a.benchIndex===0));assert.equal(s.phase,'effectChoice');assert.equal(s.choiceSide,side);finish(s,cs=>cs.find(a=>a.choiceOption===(use?2:0)));assert.equal(them.active.uid,use?wanted:old);assert.equal((target==='active'?us.active:us.bench[0]).specialEnergy[0].cardId,'bw10-91');}
 });
 test(side+' Red Signal not offered on non-Plasma hand attachment, or Plasma to another Pokemon',()=>{for(const [id,target] of [['ecard1-161','active'],['bw10-91','bench']]){const {s,us}=scene(side,'me55c-11g');us.hand=[ref(id,'energy')];act(s,side,a=>a.type==='attachSpecial'&&a.cardId===id&&a.target===target&&(target==='active'||a.benchIndex===0));assert.notEqual(s.phase,'effectChoice');}});
 test(side+' Brilliant Arrow counts friendly Fairy Energy across board, not opposing or other types',()=>{const {s,us,them}=scene(side,'me55c-106m');us.active.energy={Fairy:1,Fire:2};us.bench[0].energy={Fairy:2};us.bench[1].energy={Fairy:1,Water:1};them.active=slot('me55-2','target');them.active.energy={Fairy:8,Grass:6};const target=them.active;attack(s,side,0);assert.equal(target.damage,120);});
 test(side+' Greninja BREAK inherits attacks and uses Giant Water Shuriken once with physical hand cost',()=>{const {s,us,them}=scene(side,'me55c-41');us.active.stack=['sm10-117','me55c-41'];us.active.energy={Water:3};assert.ok(core.legalActions(s,side).some(a=>a.type==='attack'));us.energySupply=['Water'];assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'&&a.abilityIndex===0));us.hand=[ref('base1-102','water'),ref('base1-98','fire')];act(s,side,a=>a.type==='ability'&&a.abilityIndex===0);assert.equal(s.phase,'effectChoice');finish(s,cs=>cs.find(a=>a.choiceHandIndex===0)||cs.find(a=>a.choiceTarget==='bench'&&a.choiceBenchIndex===1));assert.equal(them.bench[1].damage,60);assert.equal(them.active.damage,0);assert.deepEqual(us.hand.map(r=>r.uid),['fire']);assert.ok(us.discard.some(r=>r.uid==='water'));assert.deepEqual(us.energySupply,['Water']);us.hand.push(ref('base1-102','second'));assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'&&a.abilityIndex===0));});
 test(side+' Giant Water Shuriken cannot activate from Bench',()=>{const {s,us}=scene(side,'sv1-30');us.bench[0]=slot('me55c-41','greninja',0);us.hand=[ref('base1-102','water')];assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'&&a.source==='bench'));});
}
