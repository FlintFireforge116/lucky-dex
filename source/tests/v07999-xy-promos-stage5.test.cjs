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
const ids=[134,135,136,154,155,180,181,182];
const bases=['bw5-29','bw3-56','bw9-92','hgssp-HGSS01','hgssp-HGSS04','xy12-18','bw8-55','xy10-58'];
function neutral(t){t.weaknessOverride='None';t.resistanceOverride='None';return t;}
function upgraded(side,n){const {s,us,them}=scene(side,id(n));us.active.stack=[bases[ids.indexOf(n)],id(n)];neutral(them.active);return {s,us,them};}
test('eight BREAK promos registered with one prize and valid effects',()=>{assert.ok(data.coverage().xyPromos.enabled>=65);ids.forEach((n,i)=>{const c=data.cardById(id(n));assert.ok(c.battleEnabled&&c.deckEligible&&c.breakEvolution&&c.upgradeInheritance==='previous'&&c.image);assert.equal(c.evolvesFrom,data.cardById(bases[i]).name);assert.equal(c.prizeCards,1);assert.deepEqual(fx.validateEffect(c.attacks[0].effect),[]);});});
for(const side of ['player','opponent']){
 test(side+' BREAK evolution is legal, preserves energy and inherits old attacks without ending turn',()=>{ids.forEach((n,i)=>{const {s,us}=scene(side,bases[i]);us.active.enteredTurn=1;us.active.playedTurn=1;us.active.energy={Fire:5,Water:5,Psychic:5,Darkness:5,Lightning:5,Fighting:5,Metal:5,Grass:5};us.hand=[ref(id(n),'break')];act(s,side,a=>a.type==='evolve'&&a.cardId===id(n));finish(s);assert.equal(us.active.cardId,id(n));assert.equal(s.activeSide,side);assert.equal(us.active.energy.Fire,5);assert.ok(core.legalActions(s,side).some(a=>a.type==='attack'&&a.attackCardId===bases[i]),n);});});
 test(side+' Emperor command counts active and bench',()=>{const {s,us,them}=upgraded(side,134);us.active.energy={Water:2};const t=them.active;attack(s,side,0);assert.equal(t.damage,90);});
 test(side+' Cosmic Circle moves Psychic only and can stop',()=>{const {s,us,them}=upgraded(side,135);us.active.energy={Psychic:3,Fire:1};us.bench[0].energy={};const target=us.bench[0];attack(s,side,0,choices=>choices.find(a=>a.effectEnergyType==='Psychic'&&a.choiceTarget==='active')||choices.find(a=>a.choiceTarget==='bench'&&a.choiceBenchIndex===0)||choices.find(a=>a.choiceOption===1));assert.equal(them.active.damage,100);assert.equal(us.active.energy.Fire,1);assert.equal(us.active.energy.Psychic,2);assert.equal(target.energy.Psychic,1);});
 test(side+' Night Scan reveals and counts Trainers only',()=>{const {s,us,them}=upgraded(side,136);us.active.energy={Fire:3};them.hand=[ref('sv1-188','t1'),ref('sv1-180','t2'),ref('sv1-30','p')];const t=them.active;attack(s,side,0);assert.equal(t.damage,120);assert.ok(s.log.some(x=>x.type==='revealHand'&&x.cards.length===3));});
 test(side+' Shining Flame locks only itself',()=>{const {s,us,them}=upgraded(side,154);us.active.energy={Fire:4};const t=them.active;attack(s,side,0);assert.equal(t.damage,160);assert.ok(us.active.locks.some(l=>l.attackName==='Shining Flame'));});
 test(side+' Right Back at You discards all Energy and reflects even after lethal damage',()=>{const {s,us,them}=upgraded(side,155);us.active.energy={Psychic:2,Fire:1};us.active.specialEnergy=[ref('xy12-90','dce')];const wb=us.active;attack(s,side,0);assert.equal(Object.values(wb.energy).reduce((a,b)=>a+b,0),0);assert.equal(wb.specialEnergy.length,0);assert.ok(wb.retaliate.reflectActual);const foe=s.activeSide;them.active=slot(id(154),'foeHo');them.active.energy={Fire:4};neutral(wb);const attacker=them.active;attack(s,foe,0);assert.equal(attacker.damage,160);assert.ok(s.log.some(x=>x.type==='retaliate'&&x.amount===160));});
 test(side+' Turbo Flame attaches two selected basic Energy to the same Bench',()=>{const {s,us,them}=upgraded(side,180);us.active.energy={Fire:2};us.energyDiscard={Fire:1,Water:1};us.discard=[ref('xy12-90','dce')];const t=us.bench[1];attack(s,side,0,choices=>choices.find(a=>a.choiceTarget==='bench'&&a.choiceBenchIndex===1)||choices.find(a=>Number(a.choiceOption)===0));assert.equal(t.energy.Fire,1);assert.equal(t.energy.Water,1);assert.equal(us.bench[0].energy.Fire||0,0);assert.equal(us.discard.length,1);assert.equal(them.active.damage,80);});
 test(side+' Silent Bite optional paralysis and shuffle with stack and attached cards',()=>{for(const yes of [false,true]){const {s,us,them}=upgraded(side,181);us.active.energy={Psychic:3};us.active.tool=ref('xy12-73','tool');const old=us.active;attack(s,side,0,choices=>choices.find(a=>Number(a.choiceOption)===(yes?1:0)));assert.equal(them.active.damage,60);if(yes){assert.ok(us.deck.some(r=>r.cardId===id(181)));assert.ok(us.deck.some(r=>r.uid==='tool'));assert.notEqual(us.active?.uid,old.uid);assert.ok(them.active.conditions.paralysis);}else{assert.equal(us.active.uid,old.uid);assert.ok(!them.active.conditions.paralysis);}}});
 test(side+' Wings of Disaster damages full opposing board ignoring matchup and discards Tools',()=>{const {s,us,them}=upgraded(side,182);us.active.energy={Fire:1};them.active.weaknessOverride='Darkness';const all=[them.active,...them.bench];all.forEach((p,i)=>p.tool=ref('xy12-73','t'+i));attack(s,side,0);all.forEach(p=>{assert.equal(p.damage,20);assert.equal(p.tool,null);});assert.equal(them.discard.filter(r=>r.cardId==='xy12-73').length,3);});
}
