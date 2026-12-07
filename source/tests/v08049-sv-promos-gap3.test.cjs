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



const ids=[178,179,180,185,186,187,188,190,191,192,197,198,199,201,202,213,214,215,225];
const id=n=>'svp-'+n;
const refs=ids=>ids.map((id,i)=>ref(id,'rr'+i));
test('All 225 numbered promos enabled; distinct identity and stable broad Expert pool',()=>{
 assert.deepEqual(data.coverage().svPromos,{total:225,enabled:225});assert.equal(data.SETS.find(s=>s.id==='svp').complete,true);
 const rows=data.CARDS.filter(c=>c.setId==='svp'&&c.deckEligible).map(c=>({gameplayId:c.id,quantity:4}));assert.equal(opponent.expertPoolRows(rows,true).length,142);
 for(const n of ids){const c=data.cardById(id(n));assert.ok(c.battleEnabled&&c.deckEligible);assert.equal(c.number,String(n));assert.equal(c.prizeCards,c.name.endsWith(' ex')?2:1);assert.ok(opponent.EXPERT_SVP_REVIEW_IDS.includes(id(n)));for(const a of c.attacks)assert.deepEqual(fx.validateEffect(a.effect),[]);for(const r of [{id:id(n)},{id:'svbsp-'+n},{id:'library:svp:'+n}])assert.equal(data.projectOwnedCards([{...r,quantity:1}])[0]?.gameplayId,id(n));}
});
test('Final four reprints retain original mechanics',()=>{for(const [n,src] of [[190,'svp-101'],[191,'sv1-13'],[192,'sv2-34'],[225,'svp-101']]){const c=data.cardById(id(n)),o=data.cardById(src);assert.deepEqual(c.attacks,o.attacks);assert.equal(c.hp,o.hp);assert.equal(c.retreat,o.retreat);assert.equal(c.reprintOf,src);assert.notEqual(c.image,o.image);}});
for(const side of ['player','opponent']){
 test(side+' Winding Waves optional switch, defender chooses',()=>{const {s,us,them}=scene(side,id(178));us.active.energy={Water:1,Colorless:2};const old=them.active;attack(s,side,0,choices=>choices.find(a=>a.choiceOption===1)||choices.find(a=>a.choiceTarget==='bench'&&a.choiceBenchIndex===1));assert.notEqual(them.active.uid,old.uid);assert.equal(old.damage,80);});
 test(side+' Tidal Surge discards exactly two chosen Energy',()=>{const {s,us,them}=scene(side,id(178));us.active.energy={Water:2,Colorless:2,Fire:1};attack(s,side,1);assert.equal(Object.values(us.active.energy).reduce((a,b)=>a+b,0),3);assert.equal(them.active.damage,230);});
 test(side+' Rising Horns only boosts against modern ex',()=>{for(const [foe,damage] of [['sv10-104',220],['sv1-30',120],['swsh1-138',120]]){const {s,us,them}=scene(side,id(179));them.active=slot(foe,'target');us.active.energy={Psychic:2,Colorless:1};const old=them.active;attack(s,side,1);assert.equal(old.damage,damage);}});
 test(side+' Metal Blast counts only Metal',()=>{const {s,us,them}=scene(side,id(180));us.active.energy={Metal:2,Water:1};attack(s,side,1);assert.equal(them.active.damage,140);});
 test(side+' Silent Wing reveals opposing hand',()=>{const {s,us,them}=scene(side,id(185));us.active.energy={Grass:1,Colorless:1};them.hand=refs(['sv1-30','sv1-32']);attack(s,side,0);assert.ok(s.log.some(x=>x.type==='revealHand'&&x.cards?.includes('sv1-30')));});
 test(side+' Kick Shot on heads and tails',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,id(186));us.active.energy={Darkness:1};flip(s,us,heads);if(!heads)us.dp2ForceTailsUntil=s.turnNumber;attack(s,side,0);assert.equal(them.active.damage,heads?30:0);}});
 test(side+' Gyro Shockwave switches own Active',()=>{const {s,us,them}=scene(side,id(187));us.active.energy={Grass:2,Colorless:1};them.active=slot('sv1-30','neutral');const old=us.active,target=them.active;attack(s,side,0);assert.notEqual(us.active.uid,old.uid);assert.equal(target.damage,110);});
 test(side+' Nab n Dash selects up to friendly Bench count, including zero',()=>{for(const n of [0,1,2,3]){const {s,us}=scene(side,id(188));us.active.energy={Colorless:1};us.bench=Array.from({length:n},(_,i)=>slot('sv1-30','b'+i,i));attack(s,side,0);assert.equal(us.hand.length,n);}});
 test(side+' Revenge Buster bonus requires a damaged friendly Bench',()=>{for(const damaged of [false,true]){const {s,us,them}=scene(side,id(197));us.active.energy={Fighting:2,Colorless:1};us.bench[0].damage=damaged?10:0;attack(s,side,1);assert.equal(them.active.damage,damaged?220:100);}});
 test(side+' Steel Armament selects only Metal and attaches to self',()=>{const {s,us}=scene(side,id(198));us.active.energy={Colorless:1};us.energySupply=['Water','Metal','Fire'];attack(s,side,0);assert.equal(us.active.energy.Metal,1);assert.deepEqual(us.energySupply,['Water','Fire']);assert.ok(us.bench.every(p=>!p.energy.Metal));});
 test(side+' Pluck Off searches only Grass Energy from zone',()=>{const {s,us}=scene(side,id(199));us.active.energy={Grass:1};us.energySupply=['Water','Grass','Grass','Fire','Grass'];attack(s,side,0);const rolls=s.log.filter(x=>x.type==='coin'&&x.reason==='Hybrid Basic Energy deck search');assert.equal(rolls.length,3);const heads=rolls.filter(x=>x.heads).length;assert.equal(us.hand.length,heads);assert.ok(us.hand.every(r=>data.cardById(r.cardId).subtype==='Grass'));assert.equal(us.energySupply.filter(t=>t==='Grass').length,3-heads);assert.deepEqual(us.energySupply.filter(t=>t!=='Grass'),['Water','Fire']);});
 test(side+' Full Speed discards hand and draws six (V-UNION compatible)',()=>{const {s,us}=scene(side,id(201));us.active.energy={Colorless:1};us.hand=refs(['swshp-SWSH139','swshp-SWSH140','swshp-SWSH141','swshp-SWSH142']);attack(s,side,0);assert.equal(us.hand.length,6);assert.equal(us.discard.filter(r=>r.cardId.startsWith('swshp-')).length,4);});
 test(side+' Call for Family only benches Basic',()=>{const {s,us}=scene(side,id(202));us.active.energy={Colorless:1};us.deck=refs(['sv1-30','sv10-104']);const before=us.bench.length;attack(s,side,0);assert.equal(us.bench.length,before+1);assert.equal(data.cardById(us.bench.at(-1).cardId).stage,'Basic');});
 test(side+' Unwind heals twenty damage',()=>{const {s,us}=scene(side,id(214));us.active.energy={Colorless:1};us.active.damage=40;attack(s,side,0);assert.equal(us.active.damage,20);});
 test(side+' Strumming Thunder discards two Energy',()=>{const {s,us,them}=scene(side,id(215));us.active.energy={Lightning:2,Colorless:1,Fire:1};attack(s,side,0);assert.equal(Object.values(us.active.energy).reduce((a,b)=>a+b,0),2);assert.equal(them.active.damage,240);});
}

for(const side of ['player','opponent']){
 test(side+' Deep Submergence blocks opposing damage on heads only',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,id(213));them.active=slot('sv10-104','enemy');us.active.energy={Water:3,Colorless:1};flip(s,us,heads);if(!heads)us.dp2ForceTailsUntil=s.turnNumber;const old=them.active;attack(s,side,0);assert.equal(old.damage,140);assert.equal(!!fx.attackIsPrevented(s,side,us.active,them.active,data.cardById),heads);}});
}
