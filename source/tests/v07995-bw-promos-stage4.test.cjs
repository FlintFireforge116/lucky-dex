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


const id=n=>'bwp-BW'+String(n).padStart(n===4||n===5?3:2,'0');
const xy=[127,128,129,130,144,145,146,147];
test('BW coverage and mixed-only XY reprints retain print identity',()=>{
 assert.equal(data.coverage().bwPromos.total,99);assert.equal(data.coverage().bwPromos.enabled,99);assert.equal(data.cardById(id(95)).battleEnabled,true);assert.equal(data.cardById(id(95)).deckEligible,true);
 assert.equal(data.SETS.find(s=>s.id==='xyp').mixedOnly,true);
 for(const n of [19,56,67,76,84]){const c=data.cardById(id(n));assert.ok(c.battleEnabled&&c.deckEligible&&c.image.includes(c.number));for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[],c.id);}
 for(const n of xy){const c=data.cardById('xyp-XY'+n),o=data.cardById(c.reprintOf);assert.ok(c.battleEnabled&&c.deckEligible&&o.battleEnabled);assert.notEqual(c.image,o.image);assert.deepEqual(c.attacks,o.attacks);assert.deepEqual(c.abilities,o.abilities);}
});
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' Punishment costs one Colorless and checks Stage 2',()=>{for(const stage2 of [false,true]){const {s,us,them}=scene(side,id(19));us.active.energy={Fire:1};them.active=slot(id(stage2?56:76),'target');them.active.weaknessOverride='None';them.active.resistanceOverride='None';const p=them.active;attack(s,side,0);assert.equal(p.damage,stage2?40:20);}});
 test(side+' Snarl reduces the defending Pokemon attacks, clears on switch',()=>{const {s,us,them}=scene(side,id(19));us.active.energy={Darkness:2,Fire:1};them.active=slot(id(56),'target');const p=them.active;attack(s,side,1);s.activeSide=foe;s.turnNumber=9;s.phase='battle';assert.equal(fx.modifierAmount(s,foe,p,'bwpSnarlDamage',data.cardById),-20);assert.equal(fx.wideLensBenchMatchup(s,foe,p,side,us.bench[0],30,data.cardById),10);assert.equal(fx.modifierAmount(s,foe,them.bench[0],'bwpSnarlDamage',data.cardById),0);p.energy={Water:1,Fire:2};us.active.weaknessOverride='Water';us.active.resistanceOverride='None';const target=us.active;attack(s,foe,1,cs=>cs.find(x=>x.choiceOption===2));assert.equal(target.damage,120);fx.clearTemporaryEffects(s,p);assert.equal(fx.modifierAmount(s,foe,p,'bwpSnarlDamage',data.cardById),0);});
 test(side+' Cold Crush pays optional specific Energy before discarding opponent Energy',()=>{for(const skip of [false,true]){const {s,us,them}=scene(side,id(56));us.active.energy={Water:1,Fire:2};them.active.energy={Lightning:1,Psychic:1};them.active.weaknessOverride='None';them.active.resistanceOverride='None';let i=0;attack(s,side,1,cs=>{const ix=i++===0?(skip?2:1):0;return cs.find(x=>x.choiceOption===ix);});assert.equal(them.active.damage,70);assert.equal(us.active.energy.Fire,skip?2:1);assert.equal(them.active.energy.Lightning||0,skip?1:0);assert.equal(them.active.energy.Psychic,1);}});
 test(side+' Electricannon offers typed discard for 60 extra damage',()=>{for(const pay of [false,true]){const {s,us,them}=scene(side,id(67));us.active.energy={Lightning:2,Fire:1};them.active.weaknessOverride='None';them.active.resistanceOverride='None';const p=them.active;act(s,side,x=>x.type==='attack'&&x.attackIndex===1&&x.effectSelection===(pay?'discard':'keep'));finish(s);assert.equal(p.damage,pay?120:60);assert.equal(us.active.energy.Lightning||0,pay?0:2);assert.equal(us.active.energy.Fire,1);}});
 test(side+' Electrode Self Destruct knocks itself out',()=>{const {s,us,them}=scene(side,id(76));us.active.energy={Lightning:1,Fire:2};them.active.weaknessOverride='None';them.active.resistanceOverride='None';const a=us.active,p=them.active;attack(s,side,1);assert.equal(p.damage,100);assert.equal(a.damage,100);});
 test(side+' Plasma Transfer can move the exact same Energy twice and ignores non-Plasma',()=>{const {s,us}=scene(side,id(84));const a=us.active,b=us.bench[0],c=us.bench[1];a.specialEnergy=[ref('bw10-91','plasma'),ref('bw7-133','other')];for(const ix of [0,1]){act(s,side,x=>x.type==='ability'&&x.cardId===id(84));finish(s,cs=>cs.find(x=>x.choiceTarget==='bench'&&x.choiceBenchIndex===ix)||cs.find(x=>x.choiceOption===0));}assert.deepEqual(a.specialEnergy.map(x=>x.uid),['other']);assert.equal(b.specialEnergy.length,0);assert.deepEqual(c.specialEnergy.map(x=>x.uid),['plasma']);c.specialEnergy=[];assert.ok(!core.legalActions(s,side).some(x=>x.type==='ability'&&x.cardId===id(84)));});
 test(side+' Yanmega promo shares Sonic Vision',()=>{for(const id of ['xy11-7','xyp-XY144']){const {s,us}=scene(side,id);us.hand=Array.from({length:4},(_,i)=>ref('sv1-30','h'+i));assert.ok(core.legalActions(s,side).some(x=>x.type==='attack'));us.hand.pop();assert.ok(!core.legalActions(s,side).some(x=>x.type==='attack'));}});
}
