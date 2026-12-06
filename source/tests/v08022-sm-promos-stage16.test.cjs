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

const prints=['05','41','45','152'];const id=n=>'smp-SM'+n;
test('Stage 16 identity and validation',()=>{assert.ok(data.coverage().smPromos.enabled>=231);for(const n of prints){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible&&c.image);assert.equal(data.projectOwnedCards([{id:c.id.toUpperCase(),quantity:2}])[0]?.gameplayId,c.id);for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[],c.id);}});
for(const side of ['player','opponent']){
 for(const [n,index,damage] of [['05',1,180],['41',0,100]])for(const asleep of [false,true])test(side+' '+n+' sleep-only attack '+asleep,()=>{const {s,us,them}=scene(side,id(n));us.active.energy={Fire:5};us.active.conditions=asleep?{sleep:true}:{};attack(s,side,index);assert.equal(them.active.damage,asleep?damage:0);});
 test(side+' Snorlax asleep cannot use Collapse or GX',()=>{const {s,us}=scene(side,id('05'));us.active.energy={Fire:5};us.active.conditions={sleep:true};assert.deepEqual(core.legalActions(s,side).filter(a=>a.type==='attack').map(a=>a.attackIndex),[1]);});
 for(const komala of ['smp-SM41','sm2-114'])test(side+' '+komala+' hand attachment activates Comatose',()=>{const {s,us}=scene(side,komala);const e=data.CARDS.find(c=>c.basicEnergy&&c.subtype==='Fire').id;us.hand=[ref(e,'hand-e')];us.handEnergyUsed=false;act(s,side,a=>a.type==='attachSpecial'&&a.target==='active');assert.equal(us.active.conditions.sleep,true);});
 test(side+' Komala Bench hand attachment does not activate Comatose',()=>{const {s,us}=scene(side,'sv10-104');us.bench[0]=slot(id('41'),'komala',0);const e=data.CARDS.find(c=>c.basicEnergy&&c.subtype==='Fire').id;us.hand=[ref(e,'hand-e')];us.handEnergyUsed=false;act(s,side,a=>a.type==='attachSpecial'&&a.target==='bench'&&a.benchIndex===0);assert.ok(!us.bench[0].conditions.sleep);});
 test(side+' Komala Energy Zone attachment does not activate Comatose',()=>{const {s,us}=scene(side,id('41'));us.energyAvailable=true;us.energyUsed=false;us.energyType='Fire';act(s,side,a=>a.type==='attach'&&a.target==='active');assert.ok(!us.active.conditions.sleep);});
 test(side+' Psychic Tapu Lele Psywave counts opponent Energy',()=>{const {s,us,them}=scene(side,id('45'));us.active.energy={Psychic:1};them.active.energy={Fire:2,Water:1};attack(s,side,0);assert.equal(them.active.damage,60);});
 test(side+' Magical Swap moves one opposing counter and permits stopping',()=>{const {s,us,them}=scene(side,id('45'));us.active.energy={Psychic:2};us.active.damage=20;them.active.damage=40;act(s,side,a=>a.type==='attack'&&a.attackIndex===1);act(s,side,a=>a.type==='effectChoice'&&a.choiceOption===0);act(s,side,a=>a.type==='effectChoice'&&a.choiceTarget==='bench');assert.equal(them.active.damage,30);assert.equal(them.bench[0].damage+them.bench[1].damage,10);assert.equal(us.active.damage,20);act(s,side,a=>a.type==='effectChoice'&&a.choiceOption===2);assert.notEqual(s.phase,'effectChoice');});
 for(const use of [true,false])test(side+' Fairy Tapu Lele Charmed Charm '+use,()=>{const {s,us,them}=scene(side,id('152'));us.hand=[ref('sm8-174','charm')];act(s,side,a=>a.type==='trainer'&&a.target==='active');act(s,side,a=>a.type==='effectChoice'&&a.choiceOption===(use?1:0));assert.equal(!!them.active.conditions.confusion,use);assert.equal(us.active.tool.uid,'charm');});
}
