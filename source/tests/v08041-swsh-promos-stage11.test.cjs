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



const id=n=>'swshp-SWSH'+String(n).padStart(3,'0');
const ai=require('../app/src/main/assets/tcgp-battle-ai');
const groups=[{start:159,type:'Psychic',hp:300},{start:215,type:'Lightning',hp:310},{start:287,type:'Lightning',hp:310}];
const unionActions=(s,side)=>core.legalActions(s,side).filter(a=>a.type==='vUnionBench');
const refs=(start)=>Array.from({length:4},(_,i)=>ref(id(start+i),'piece-'+(start+i)));
test('all 12 new V-UNION prints are enabled and complete',()=>{assert.equal(data.coverage().swshPromos.enabled,300);for(const g of groups)for(const r of refs(g.start)){const c=data.cardById(r.cardId);assert.equal(c.stage,'V-UNION');assert.ok(c.battleEnabled&&c.deckEligible);assert.equal(data.prizeValue(c),3);assert.equal(c.hp,g.hp);assert.equal(c.attacks.length,4);assert.equal(c.vUnionParts.length,4);for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[]);}});
for(const side of ['player','opponent'])for(const g of groups){
 test(`${side} ${g.start}: Oak discards four pieces, draws seven, assembly consumes exactly those pieces`,()=>{const {s,us}=scene(side,'sv10-104');us.hand=[...refs(g.start),ref('base1-88','oak')];act(s,side,a=>a.type==='trainer'&&a.cardId==='base1-88');finish(s);assert.equal(us.hand.length,7);assert.equal(us.discard.filter(r=>r.cardId===id(g.start)).length,1);act(s,side,a=>a.type==='vUnionBench');assert.equal(us.bench[2].cardId,id(g.start));assert.deepEqual(us.bench[2].vUnionParts.map(r=>r.uid),refs(g.start).map(r=>r.uid));assert.equal(us.discard.length,1);});
 test(`${side} ${g.start}: Union Gain recovers two matching Energy`,()=>{const {s,us}=scene(side,id(g.start));us.active.energy={[g.type]:1};us.energyDiscard={[g.type]:3,Water:2};attack(s,side,0);assert.equal(us.active.energy[g.type],3);assert.equal(us.energyDiscard[g.type],1);assert.equal(us.energyDiscard.Water,2);});
}
for(const side of ['player','opponent']){
 test(`${side}: Morpeko alternate quartet is not blocked by incomplete original; once per name`,()=>{const {s,us}=scene(side,'sv10-104');us.discard=[...refs(215).slice(0,1),...refs(287)];act(s,side,a=>a.type==='vUnionBench'&&a.cardId===id(287));assert.equal(us.bench[2].cardId,id(287));us.bench.pop();us.discard=refs(215);assert.equal(unionActions(s,side).length,0);});
 test(`${side}: Mewtwo heals 200`,()=>{const {s,us}=scene(side,id(159));us.active.energy={Psychic:3};us.active.damage=250;attack(s,side,1);assert.equal(us.active.damage,50);});
 test(`${side}: Mewtwo allocates all 16 damage counters across targets`,()=>{const {s,us,them}=scene(side,id(159));us.active.energy={Psychic:3};let n=0;attack(s,side,2,choices=>{const a=choices.find(x=>x.type==='effectChoice'&&x.choiceTarget===(n<8?'active':'bench')&&(n<8||x.choiceBenchIndex===0));assert.ok(a,JSON.stringify(choices));n++;return a;});assert.equal(n,16);assert.equal(them.active.damage,80);assert.equal(them.bench[0].damage,80);assert.equal(them.bench[1].damage,0);});
 test(`${side}: Photon Barrier blocks paralysis but not attack damage`,()=>{const {s,us,them}=scene(side,id(139));us.active.energy={Lightning:2};them.active=slot(id(159),'defender');flip(s,us,true);attack(s,side,1);assert.equal(them.active.damage,120);assert.ok(!them.active.conditions?.paralysis);});
 test(`${side}: Morpeko draws toward ten but respects locked eight-card cap`,()=>{const {s,us}=scene(side,id(215));us.active.energy={Lightning:2};us.hand=[ref('sv1-30','already1'),ref('sv1-30','already2')];attack(s,side,1);assert.equal(us.hand.length,8);assert.equal(us.deck.length,4);});
 test(`${side}: Burst Wheel counts physical DCE as one card and discards all Energy`,()=>{const {s,us,them}=scene(side,id(215));us.active.energy={Lightning:2};us.active.specialEnergy=[{...ref('base1-96','dce'),provides:{Colorless:2}}];them.active=slot(id(163),'defender');attack(s,side,2);assert.equal(them.active.damage,300);assert.equal(us.active.energy.Lightning||0,0);assert.equal(us.active.specialEnergy.length,0);assert.equal(us.energyDiscard.Lightning,2);assert.ok(us.discard.some(r=>r.uid==='dce'));});
}
