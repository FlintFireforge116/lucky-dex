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
test('Stage 5 prints match base effects',()=>{for(const [b,a] of [[54,92],[62,93],[82,113]]){const base=pre.cardById('me5-'+b),alt=pre.cardById('me5-'+a);assert.ok(base.battleEnabled&&alt.battleEnabled);assert.deepEqual(alt.attacks,base.attacks);assert.deepEqual(alt.abilities,base.abilities);assert.deepEqual(alt.effect,base.effect);}assert.ok(pre.CARDS.length>=110);});
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' Thievul copies a selected opposing Bench attack with empty hand only',()=>{for(const empty of [true,false]){const {s,us,them}=scene(side,'me5-54');us.active.energy={Darkness:2};them.active=slot('me5-16','target');them.bench[0]=slot('me5-15','copy',0);if(!empty)us.hand=[ref('me5-13','hand')];const actions=core.legalActions(s,side).filter(a=>a.type==='attack'&&a.attackIndex===0);const action=empty?actions.find(a=>a.choiceTarget==='bench'&&a.choiceBenchIndex===0&&a.choiceAttackIndex===1):actions[0];assert.ok(action,JSON.stringify(actions));core.applyAction(s,side,action);finish(s);assert.equal(them.active.damage,empty?80:0);}});
 test(side+' Ancient Bulwark shields Active and Bench only with two or fewer Energy and live benched source',()=>{for(const [energy,benched,suppressed] of [[2,true,false],[3,true,false],[2,false,false],[2,true,true]]){const {s,us,them}=scene(side,'me5-27');us.active.energy={Lightning:energy};them.active=slot(benched?'me5-16':'me5-62','target');them.bench[0]=slot(benched?'me5-93':'me5-16','wall',0);if(suppressed)them.bench[0].abilitySuppressed=true;for(const p of [them.active,them.bench[0],them.bench[1]])assert.equal(fx.attackIsPrevented(s,foe,p,us.active,data.cardById)?.reason==='Ancient Bulwark',energy<=2&&benched&&!suppressed);attack(s,side,0);assert.equal(them.active.damage,energy<=2&&benched&&!suppressed?0:Math.min(380,energy*60*(benched?2:1)));}});
 test(side+' Tremendous Bomb retaliates after qualifying Mega damage even when KOed',()=>{const {s,us,them}=scene(side,'me5-27');us.active.energy={Lightning:4};them.active=slot('me5-69','bombholder');them.active.tool=ref('me5-113','bomb');const attacker=us.active;attack(s,side,0);assert.equal(attacker.damage,120);assert.ok(them.discard.some(r=>r.uid==='bomb'));});
 test(side+' Tremendous Bomb does not trigger for low damage, non-Mega attacker, or Mega holder',()=>{for(const [attacker,holder,energy] of [['me5-27','me5-69',3],['me5-16','me5-69',5],['me5-27','me5-48',4]]){const {s,us,them}=scene(side,attacker);us.active.energy={[attacker==='me5-16'?'Water':'Lightning']:energy};them.active=slot(holder,'bombholder');them.active.tool=ref('me5-82','bomb');const source=us.active;attack(s,side,attacker==='me5-16'?1:0);assert.equal(source.damage,0);}});
 test(side+' Backtrack Badge offers full attack coin reroll for Colorless only',()=>{const {s,us,them}=scene(side,'me5-66');us.active.energy={Fire:1};us.active.tool=ref('me5-74','badge');assert.equal(fx.coinRerollSource(s,side,'attack',us.active,data.cardById)?.abilityName,'Backtrack Badge');act(s,side,a=>a.type==='attack');assert.equal(s.pendingChoice?.special,'coinReroll');finish(s,choices=>choices.find(a=>a.choiceOption===1));assert.equal(s.sides[side].coinRerollUsedTurn?.attack,s.turnNumber-1);const other=scene(side,'me5-2');other.us.active.tool=ref('me5-74','badge');assert.equal(fx.coinRerollSource(other.s,side,'attack',other.us.active,data.cardById),null);});
}
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' Ancient Bulwark counts provided Double Colorless units and does not block effects',()=>{const {s,us,them}=scene(side,'me5-13');us.active.specialEnergy=[ref('base1-96','dce')];them.bench[0]=slot('me5-62','wall',0);assert.equal(fx.attackIsPrevented(s,foe,them.active,us.active,data.cardById)?.reason,'Ancient Bulwark');assert.equal(fx.attackEffectsPrevented(s,foe,them.active,us.active,data.cardById),false);us.active.energy={Fire:1};assert.notEqual(fx.attackIsPrevented(s,foe,them.active,us.active,data.cardById)?.reason,'Ancient Bulwark');assert.notEqual(fx.attackIsPrevented(s,foe,them.bench[0],us.active,data.cardById)?.reason,'Ancient Bulwark');});
 test(side+' Tremendous Bomb threshold uses actual damage including weakness and discards only itself',()=>{for(const n of [1,2]){const {s,us,them}=scene(side,'me5-27');us.active.energy={Lightning:n};them.active=slot('me5-16','holder');them.active.tool=ref('me5-82','bomb');them.active.extraTools=[ref('me5-104','other')];attack(s,side,0);assert.equal(them.active.damage,n*120);assert.equal(us.active.damage,n===2?120:0);assert.equal(them.discard.some(r=>r.uid==='bomb'),n===2);assert.equal(them.discard.some(r=>r.uid==='other'),false);}});
}
