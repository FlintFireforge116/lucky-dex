'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const builder=require('../app/src/main/assets/tcg-classic-deck-builder');
const picker=require('../app/src/main/assets/tcg-classic-set-picker');
const opponent=require('../app/src/main/assets/tcg-classic-opponents');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N',Fairy:'Y'};
const types=['Psychic','Lightning','Water','Fire','Metal','Fighting'];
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



const id=n=>'svp-'+n;
const refs=ids=>ids.map((id,i)=>ref(id,'r'+i));
test('All 165 pinned SVP cards independently battle-enabled and effects valid',()=>{assert.equal(data.coverage().svPromos.total,225);assert.ok(data.coverage().svPromos.enabled>=165);for(let n=1;n<=165;n++){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible,id(n));assert.equal(c.number,String(n));assert.equal(c.image,`https://images.pokemontcg.io/svp/${n}.png`);for(const a of [c,...(c.attacks||[]),...(c.abilities||[])])if(a.effect)assert.deepEqual(fx.validateEffect(a.effect),[],id(n)+' '+a.name);}});
for(const side of ['player','opponent']){
 test(side+' Thunderstrike Tail exact payment is optional but cannot stop after one',()=>{for(const pay of [false,true]){const {s,us,them}=scene(side,id(16));us.active.energy={Lightning:1,Colorless:2,Fire:1};act(s,side,a=>a.type==='attack'&&a.attackIndex===1);assert.equal(s.phase,'effectChoice');if(pay){act(s,side,a=>!a.choiceSkip&&a.effectEnergyType==='Colorless');assert.equal(s.phase,'effectChoice');assert.ok(!core.legalActions(s,side).some(a=>a.choiceSkip));act(s,side,a=>!a.choiceSkip&&a.effectEnergyType==='Fire');finish(s);}else{act(s,side,a=>a.choiceSkip);finish(s);}assert.equal(them.active.damage,pay?240:140);assert.equal(Object.values(us.active.energy).reduce((a,b)=>a+b,0),pay?2:4);}});
 test(side+' Two Bump Bolt can pay zero, one or two Lightning but no Fire',()=>{for(const count of [0,1,2]){const {s,us,them}=scene(side,id(94));us.active.energy={Lightning:3,Fire:1};act(s,side,a=>a.type==='attack'&&a.attackIndex===1);assert.equal(s.phase,'effectChoice');for(let i=0;i<count;i++){assert.ok(!core.legalActions(s,side).some(a=>a.effectEnergyType==='Fire'));act(s,side,a=>a.effectEnergyType==='Lightning');}if(s.phase==='effectChoice')act(s,side,a=>a.choiceSkip);finish(s);assert.equal(them.active.damage,10+80*count);assert.equal(us.active.energy.Lightning,3-count);assert.equal(us.active.energy.Fire,1);}});
 test(side+' Pecharunt bonus is Active only, respects ability suppression',()=>{for(const mode of ['active','bench','suppressed']){const {s,us,them}=scene(side,'sv10-104');const p=slot(id(129),'pecharunt');if(mode==='bench')us.bench[0]={...p,benchSlot:0};else us.active=p;if(mode==='suppressed')p.abilitySuppressed=true;them.active.conditions={poison:true};core.endTurn(s);assert.equal(them.active.damage,mode==='active'?60:10);}});
 test(side+' Greninja Torrential Slash only doubles against damaged Active',()=>{for(const n of [54,132])for(const damage of [0,10]){const {s,us,them}=scene(side,id(n));us.active.energy={Water:2};them.active.damage=damage;attack(s,side,1);assert.equal(them.active.damage,damage+(damage?240:120));}});
 test(side+' Pikachu portrait selects only exact named Pikachu',()=>{const {s,us}=scene(side,id(85));us.active.energy={Lightning:1};us.deck=refs([id(27),'svp-106','sv1-30']);act(s,side,a=>a.type==='attack');finish(s,choices=>{const a=choices.find(a=>a.choiceCardId===id(27));return a;});assert.ok(us.bench.some(p=>p.cardId===id(27)));assert.ok(us.deck.some(r=>r.cardId==='svp-106'));});
 test(side+' Paradise Resort discount applies to both sides only Psyduck',()=>{const {s,us,them}=scene(side,'sv3pt5-54');us.bench[0]=slot('sv1-30','other',0);them.active=slot('sv3pt5-54','duck');s.stadium={cardId:id(45),uid:'resort'};assert.equal(fx.modifierAmount(s,side,us.active,'retreatCost',data.cardById),-1);assert.equal(fx.modifierAmount(s,side==='player'?'opponent':'player',them.active,'retreatCost',data.cardById),-1);assert.equal(fx.modifierAmount(s,side,us.bench[0],'retreatCost',data.cardById),0);});
 test(side+' Mist Float requires Psychic attached',()=>{const {s,us}=scene(side,id(139));us.active.energy={Water:1};assert.equal(fx.modifierAmount(s,side,us.active,'retreatCost',data.cardById),0);us.active.energy.Psychic=1;assert.ok(fx.modifierAmount(s,side,us.active,'retreatCost',data.cardById)<=-2);});
}
for(const side of ['player','opponent']){
 test(side+' Crackling Charge recovers only Lightning to Bench per heads',()=>{const {s,us}=scene(side,id(158));us.active.energy={Colorless:1};us.energyDiscard={Lightning:4,Water:4};flip(s,us,true);attack(s,side,0);const log=s.log.filter(x=>x.type==='coin'&&x.side===side&&x.results?.length===3).at(-1);assert.ok(log&&log.heads>0);assert.equal(us.bench.reduce((n,p)=>n+(p.energy.Lightning||0),0),log.heads);assert.equal(us.energyDiscard.Lightning,4-log.heads);assert.equal(us.energyDiscard.Water,4);assert.equal(us.active.energy.Lightning||0,0);});
 test(side+' Picnicker draws four on heads, two on tails',()=>{for(const heads of [true,false]){const {s,us}=scene(side,'sv10-104');us.hand=[ref(id(114),'picnicker')];flip(s,us,heads);if(!heads)us.dp2ForceTailsUntil=s.turnNumber;act(s,side,a=>a.type==='trainer'&&a.cardId===id(114));finish(s);assert.equal(us.hand.length,heads?4:2);}});
 test(side+' Scoop Water returns only Water Energy',()=>{const {s,us}=scene(side,id(155));us.active.energy={Water:1};us.energyDiscard={Water:4,Fire:4};attack(s,side,0);assert.equal(us.energyDiscard.Water,1);assert.equal(us.energyDiscard.Fire,4);});
}
