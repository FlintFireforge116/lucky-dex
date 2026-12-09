'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const core=require('../app/src/main/assets/tcgp-battle-core.js'),data=require('../app/src/main/assets/tcg-classic-battle-data.js'),fx=require('../app/src/main/assets/tcgp-battle-effects.js');
const slot=(cardId,uid,energy={})=>({cardId,uid,stack:[cardId],damage:0,energy,specialEnergy:[],conditions:{},tool:null,extraTools:[],playedOnSideTurn:1});
const ref=(cardId,uid)=>({cardId,uid});
let baseBattle;
function setup(side='player',id='sm12-4'){
 const old=data.cardById,dummy={id:'sm6-dummy',name:'Test target',kind:'pokemon',stage:'Basic',hp:1000,types:['Colorless'],subtype:'Colorless',retreat:1,battleEnabled:true,deckEligible:true,attacks:[{name:'Tap',cost:[],damage:10,effect:{type:'noop'}}],abilities:[]};data.cardById=x=>x===dummy.id?dummy:old(x);
 const s=structuredClone(baseBattle||(baseBattle=core.createBattle({format:'classic',playerDeck:data.CLASSIC30_LOANER_DECK,opponentDeck:data.CLASSIC30_LOANER_DECK,seed:32132,firstSide:'player',playerEnergyTypes:['Psychic','Fighting'],opponentEnergyTypes:['Psychic','Fighting']})));s.phase='battle';s.activeSide=side;s.turnNumber=7;
 const foe=side==='player'?'opponent':'player';
 for(const name of ['player','opponent']){let b=s.sides[name];b.turnCount=4;b.hand=[];b.deck=Array.from({length:15},(_,i)=>ref('sm6-1',name+'d'+i));b.prizes=Array.from({length:5},(_,i)=>ref('sm6-1',name+'p'+i));b.discard=[];b.energyDiscard={};b.energySupply=['Psychic','Fighting','Psychic'];b.active=slot(name===side?id:dummy.id,name+'a',{Grass:3,Psychic:3,Fighting:3,Metal:3,Colorless:3});b.bench=[slot(dummy.id,name+'b')];b.bench[0].benchSlot=0;}
 return {s,side,foe,us:s.sides[side],them:s.sides[foe],done:()=>data.cardById=old};
}
function use(h,type,find=()=>true){const a=core.legalActions(h.s,h.s.choiceSide||h.side).find(x=>x.type===type&&find(x));assert.ok(a,`${type}: ${JSON.stringify(core.legalActions(h.s,h.s.choiceSide||h.side))}`);core.applyAction(h.s,h.s.choiceSide||h.side,a);return a;}
function attack(h,name){const idx=data.cardById(h.us.active.cardId).attacks.findIndex(a=>a.name===name);return use(h,'attack',a=>a.attackIndex===idx);}
function choice(h,pred){return use(h,'effectChoice',pred);}
function trainer(h,id){h.us.hand.push(ref(id,'trainer'));return use(h,'trainer',a=>a.cardId===id);}
const sets=[require('../app/src/main/assets/tcg-classic-darkness-ablaze.js')];
const allEnergy=Object.fromEntries(['Grass','Fire','Water','Lightning','Psychic','Fighting','Darkness','Metal','Fairy','Colorless'].map(t=>[t,5]));

function resolve(h,selector=a=>!a.choiceSkip){let n=0;while(h.s.phase==='effectChoice'&&n++<100){const who=h.s.choiceSide||h.side,choices=core.legalActions(h.s,who).filter(x=>x.type==='effectChoice');assert.ok(choices.length);core.applyAction(h.s,who,choices.find(selector)||choices[0]);}assert.notEqual(h.s.phase,'effectChoice');}
for(const side of ['player','opponent']){
 test(side+' every enabled Darkness Ablaze attack executes',()=>{
  let count=0;const failures=[];for(const c of sets[0].CARDS.filter(c=>c.kind==='pokemon'&&c.battleEnabled))for(const a of c.attacks){
   const h=setup(side,c.id);try{h.us.active.energy={...allEnergy};h.us.prizes.length=3;h.them.prizes.length=2;h.us.hand=[ref('sm6-108','trainer'),ref('neo1-111','water')];h.us.discard=[ref('neo1-111','discard-water'),ref('sm6-1','discard-mon')];h.us.energyDiscard={Water:2,Grass:2,Psychic:2,Fighting:2};h.them.active.energy={Water:2};h.them.active.damage=40;h.them.active.conditions={confusion:true};h.them.bench[0].damage=10;h.them.hand=[ref('sm6-108','foe-trainer')];attack(h,a.name);resolve(h,a.name==='Hurricane Blender'?x=>x.choiceSkip:x=>!x.choiceSkip);count++;}catch(e){failures.push(`${c.id} ${a.name}: ${e.message.slice(0,250)}`);}finally{h.done();}}
  assert.deepEqual(failures,[]);assert.equal(count,sets[0].CARDS.filter(c=>c.kind==='pokemon'&&c.battleEnabled).reduce((n,c)=>n+c.attacks.length,0));
 });
}

for(const side of ['player','opponent']){
 test(side+' Mad Party counts discarded Pokémon with the named attack',()=>{const h=setup(side,'swsh3-78');try{h.us.discard=[ref('swsh3-78','d1'),ref('swsh3-150','d2'),ref('swsh3-3','d3')];attack(h,'Mad Party');resolve(h);assert.equal(h.them.active.damage,40);}finally{h.done();}});
 test(side+' X Ball counts Energy provided by both active Pokémon',()=>{const h=setup(side,'swsh3-69');try{h.us.active.energy={Psychic:2};h.them.active.energy={Water:1};h.them.active.specialEnergy=[{...ref('sm1-136','dce'),provides:{Colorless:2}}];attack(h,'X Ball');resolve(h);assert.equal(h.them.active.damage,150);}finally{h.done();}});
 test(side+' Bright Heal heals all friendly Pokémon only',()=>{const h=setup(side,'swsh3-39');try{h.us.active.damage=50;h.us.bench[0].damage=10;h.them.active.damage=60;use(h,'ability');resolve(h);assert.equal(h.us.active.damage,30);assert.equal(h.us.bench[0].damage,0);assert.equal(h.them.active.damage,60);}finally{h.done();}});
 test(side+' Capture Energy reprint retains physical attachment and benches selected Basic',()=>{const h=setup(side,'swsh3-69');try{h.us.hand=[ref('swsh3-201','capture')];h.us.deck.unshift(ref('swsh3-3','chosen'));use(h,'attachSpecial',a=>a.target==='active');choice(h,a=>a.choiceCardId==='swsh3-3');resolve(h);assert.ok(h.us.bench.some(p=>p.uid==='chosen'));assert.equal(h.us.active.specialEnergy[0].uid,'capture');}finally{h.done();}});
 test(side+' Cape of Toughness distinguishes Basic V, GX and evolved Pokémon',()=>{const h=setup(side,'swsh3-19');try{h.us.active.tool=ref('swsh3-160','cape');for(const [id,bonus] of [['swsh3-19',50],['swsh3-3',50],['sm12-4',0],['swsh3-20',0]]){h.us.active.cardId=id;assert.equal(core.maxHp(h.s,side,h.us.active),data.cardById(id).hp+bonus,id);}}finally{h.done();}});
 test(side+' Swoop Across damages active and every opposing bench',()=>{const h=setup(side,'swsh3-143');try{h.us.active.energy={Colorless:3};h.them.bench.push(slot('sm6-dummy','extra'));attack(h,'Swoop Across');resolve(h);assert.equal(h.them.active.damage,30);assert.deepEqual(h.them.bench.map(p=>p.damage),[30,30]);}finally{h.done();}});
 test(side+' Power Whip counts double Energy on attacker and hits one selected target',()=>{const h=setup(side,'swsh3-16');try{h.us.active.energy={Grass:1};h.us.active.specialEnergy=[{...ref('sm1-136','dce'),provides:{Colorless:2}}];attack(h,'Power Whip');resolve(h);assert.equal(h.them.active.damage+h.them.bench[0].damage,60);}finally{h.done();}});
}

// v477: bilateral tests for newly enabled effect families.
for(const side of ['player','opponent']){
 test(side+' Dark Asset offers a hand-only draw once per turn across alternate prints',()=>{const h=setup(side,'swsh3-3');try{h.us.hand=[ref('swsh3-104','crobat'),ref('swsh3-182','crobat2')];use(h,'bench',a=>a.cardId==='swsh3-104');assert.equal(h.s.phase,'effectChoice');resolve(h);assert.equal(h.us.hand.length,6);h.us.hand=h.us.hand.filter(r=>r.cardId==='swsh3-182');use(h,'bench',a=>a.cardId==='swsh3-182');assert.notEqual(h.s.phase,'effectChoice');assert.equal(h.us.hand.length,0);}finally{h.done();}});
 test(side+' Bird Keeper switches, draws three, and enables Sky Circus until turn ends',()=>{const h=setup(side,'swsh3-3');try{h.us.bench[0]=slot('swsh3-145','starly');h.us.bench[0].benchSlot=0;trainer(h,'swsh3-159');resolve(h);assert.equal(h.us.active.cardId,'swsh3-145');assert.equal(h.us.hand.length,3);assert.equal(core.attackAvailability(h.s,side,0).cost,'');h.s.turnNumber++;assert.equal(core.attackAvailability(h.s,side,0).cost,'CC');}finally{h.done();}});
 test(side+' Kabu draws four with bench and eight when alone',()=>{for(const bench of [true,false]){const h=setup(side,'swsh3-3');try{if(!bench)h.us.bench=[];trainer(h,'swsh3-163');resolve(h);assert.equal(h.us.hand.length,bench?4:8);}finally{h.done();}}});
 test(side+' G-Max Drill counts only excess Darkness Energy and caps bonus at 100',()=>{for(const n of [3,4,6]){const h=setup(side,'swsh3-115');try{h.us.active.energy={Darkness:n,Colorless:2};attack(h,'G-Max Drill');resolve(h);assert.equal(h.them.active.damage,170+Math.min(2,n-3)*50);}finally{h.done();}}});
 test(side+' Hard Times Slash counts both V and GX in play',()=>{const h=setup(side,'swsh3-18');try{h.them.active.cardId='swsh3-19';h.them.bench[0].cardId='sm12-4';attack(h,'Hard Times Slash');resolve(h);assert.equal(h.them.active.damage,130);}finally{h.done();}});
 test(side+' Rare Fossil is placed as 70 HP and can evolve into Arctovish',()=>{const h=setup(side,'swsh3-3');try{trainer(h,'swsh3-167');const f=h.us.bench.find(p=>p.cardId==='swsh3-167');assert.ok(f);assert.equal(core.maxHp(h.s,side,f),70);assert.ok(fx.statusIsPrevented(h.s,f,data.cardById,'poison'));h.us.turnCount++;h.us.hand=[ref('swsh3-54','evo')];use(h,'evolve',a=>a.cardId==='swsh3-54');assert.equal(f.cardId,'swsh3-54');}finally{h.done();}});
 test(side+' Fossil Search benches real Rare Fossil without drawing a Pokémon',()=>{const h=setup(side,'swsh3-40');try{h.us.deck.unshift(ref('swsh3-167','fossil'));attack(h,'Fossil Search');resolve(h);assert.ok(h.us.bench.some(p=>p.uid==='fossil'));}finally{h.done();}});
 test(side+' Special Energy bonuses apply only to matching holder types',()=>{const h=setup(side,'swsh3-19');try{h.us.active.specialEnergy=[ref('swsh3-174','heat1'),ref('swsh3-174','heat2')];assert.equal(core.maxHp(h.s,side,h.us.active),260);h.us.active.cardId='swsh3-115';assert.equal(core.maxHp(h.s,side,h.us.active),330);h.us.active.specialEnergy=[ref('swsh3-175','hide')];assert.equal(core.retreatCost(h.s,side),0);h.us.active.cardId='swsh3-19';assert.equal(core.retreatCost(h.s,side),3);}finally{h.done();}});
 test(side+' Powerful Colorless Energy adds damage only to Colorless holder',()=>{const h=setup(side,'swsh3-134');try{h.us.active.energy={Colorless:2};h.us.active.specialEnergy=[ref('swsh3-176','power')];attack(h,'Horn Attack');resolve(h);assert.equal(h.them.active.damage,80);}finally{h.done();}});
 test(side+' Deep Forest Camo prevents V damage but not status',()=>{const h=setup(side,'swsh3-2');try{h.them.active.cardId='swsh3-13';attack(h,'G-Max Toxbreeze');resolve(h);assert.equal(h.them.active.damage,10);assert.ok(h.them.active.conditions.poison);assert.ok(h.them.active.conditions.confusion);}finally{h.done();}});
 test(side+' Big Parasol protects from attack effects but not damage',()=>{const h=setup(side,'swsh3-2');try{h.them.active.tool=ref('swsh3-199','parasol');attack(h,'G-Max Toxbreeze');resolve(h);assert.equal(h.them.active.damage,150);assert.ok(!h.them.active.conditions.poison);assert.ok(!h.them.active.conditions.confusion);}finally{h.done();}});
 test(side+' Heal Jamming blocks opposing Bench healing only',()=>{const h=setup(side,'swsh3-39');try{h.them.bench[0].cardId='swsh3-81';h.us.active.damage=50;h.us.bench[0].damage=50;use(h,'ability');resolve(h);assert.equal(h.us.active.damage,30);assert.equal(h.us.bench[0].damage,50);}finally{h.done();}});
 test(side+' Familiar Bell searches a name matching discarded Pokémon',()=>{const h=setup(side,'swsh3-3');try{h.us.discard=[ref('swsh3-104','discard-crobat')];h.us.deck.unshift(ref('swsh3-182','deck-crobat'),ref('swsh3-19','deck-charizard'));trainer(h,'swsh3-161');assert.deepEqual(core.legalActions(h.s,h.s.choiceSide).filter(a=>!a.choiceSkip).map(a=>a.choiceCardId),['swsh3-182']);resolve(h);assert.ok(h.us.hand.some(r=>r.uid==='deck-crobat'));}finally{h.done();}});
 test(side+' Captivating Tail confuses the switched-in Pokémon only',()=>{const h=setup(side,'swsh3-142');try{const before=h.them.active.uid;attack(h,'Captivating Tail');resolve(h);assert.notEqual(h.them.active.uid,before);assert.ok(h.them.active.conditions.confusion);assert.ok(!h.them.bench[0].conditions.confusion);}finally{h.done();}});
 test(side+' Hurricane Blender can move a chosen Energy then stop',()=>{const h=setup(side,'swsh3-147');try{h.us.active.energy={Colorless:1};attack(h,'Hurricane Blender');choice(h,a=>!a.choiceSkip);choice(h,a=>a.choiceTarget==='bench');resolve(h,a=>a.choiceSkip);assert.equal(h.us.active.energy.Colorless,0);assert.equal(h.us.bench[0].energy.Colorless,1);}finally{h.done();}});
}

test('CPU accepts Dark Asset and Familiar Bell and terminates Hurricane Blender even above the turn action threshold',()=>{
 const ai=require('../app/src/main/assets/tcgp-battle-ai.js');
 const h=setup('opponent','swsh3-147');try{
  h.us.hand=[ref('swsh3-104','crobat')];use(h,'bench',a=>a.cardId==='swsh3-104');let a=ai.chooseAction(h.s,'opponent','Advanced',31);assert.ok(a&&!a.choiceSkip);core.applyAction(h.s,'opponent',a);assert.equal(h.us.hand.length,6);
  h.us.discard=[ref('swsh3-19','discard')];h.us.deck.unshift(ref('swsh3-19','target'));trainer(h,'swsh3-161');a=ai.chooseAction(h.s,'opponent','Advanced',32);assert.equal(a.choiceCardId,'swsh3-19');core.applyAction(h.s,'opponent',a);
  h.us.active.energy={Colorless:1};h.us.bench[0].energy={Fire:2};attack(h,'Hurricane Blender');let n=0;while(h.s.phase==='effectChoice'&&n++<12){a=ai.chooseAction(h.s,h.s.choiceSide,'Advanced',33+n);assert.ok(a);core.applyAction(h.s,h.s.choiceSide,a);}assert.notEqual(h.s.phase,'effectChoice');assert.equal(h.us.active.energy.Fire,2);
 }finally{h.done();}
});
for(const side of ['player','opponent']){
 test(side+' Sturdy survives a lethal opposing attack from full HP only',()=>{for(const damage of [0,10]){const h=setup(side,'swsh3-20');try{h.them.active.cardId='swsh3-123';h.them.active.damage=damage;h.us.active.energy={Fire:5};attack(h,'G-Max Wildfire');resolve(h);if(!damage){assert.equal(h.them.active.cardId,'swsh3-123');assert.equal(h.them.active.damage,150);}else assert.ok(h.them.discard.some(r=>r.cardId==='swsh3-123')||h.s.phase==='promote'||h.s.phase==='prizeChoice');}finally{h.done();}}});
 test(side+' Tea Break requires a Mad Party Pokémon in hand',()=>{const h=setup(side,'swsh3-83');try{h.us.hand=[ref('swsh3-3','paras'),ref('swsh3-78','dedenne')];use(h,'ability');assert.deepEqual(core.legalActions(h.s,h.s.choiceSide).filter(a=>!a.choiceSkip).map(a=>a.choiceCardId),['swsh3-78']);resolve(h);assert.ok(h.us.discard.some(r=>r.uid==='dedenne'));assert.equal(h.us.hand.length,3);}finally{h.done();}});
 test(side+' Dark Squall attaches real Darkness Energy repeatedly without spending normal quota',()=>{const h=setup(side,'swsh3-110');try{h.us.hand=[ref('lental-basic-darkness','dark1'),ref('lental-basic-darkness','dark2')];h.us.handEnergyUsed=false;for(let i=0;i<2;i++){use(h,'ability');resolve(h);}assert.equal(h.us.active.energy.Darkness,2);assert.equal(h.us.handEnergyUsed,false);assert.ok(!core.legalActions(h.s,side).some(a=>a.type==='ability'));}finally{h.done();}});
}
for(const side of ['player','opponent']){
 test(side+' Frozen Heat optional boost discards Water only',()=>{for(const boost of [false,true]){const h=setup(side,'swsh3-28');try{h.us.active.energy={Water:3,Fire:1};use(h,'attack',a=>a.attackIndex===1&&(boost?a.effectSelection==='boost':!a.effectSelection));resolve(h);assert.equal(h.them.active.damage,boost?170:110);assert.equal(h.us.active.energy.Water,boost?0:3);assert.equal(h.us.active.energy.Fire,1);}finally{h.done();}}});
 test(side+' Radiating Heat requires own payment and chooses opposing Energy',()=>{for(const pay of [false,true]){const h=setup(side,'swsh3-33');try{h.us.active.energy={Fire:2};h.them.active.energy={Water:2};attack(h,'Radiating Heat');resolve(h,a=>pay?/Discard .*Energy/.test(a.choiceLabel):/Keep Energy/.test(a.choiceLabel));assert.equal(h.us.active.energy.Fire,pay?1:2);assert.equal(h.them.active.energy.Water,pay?1:2);}finally{h.done();}}});
 test(side+' Centiferno scales typed Energy and recovers discarded Fire',()=>{const h=setup(side,'swsh3-34');try{h.us.active.energy={Fire:3};h.us.energyDiscard={Fire:1};attack(h,'G-Max Centiferno');resolve(h);assert.equal(h.them.active.damage,160);assert.equal(h.us.active.energy.Fire,4);assert.equal(h.us.energyDiscard.Fire,0);}finally{h.done();}});
 test(side+' Shuffle Dance keeps face-down Prize identity hidden',()=>{const h=setup(side,'swsh3-36');try{h.them.prizes[0].faceUp=true;const top=h.them.deck[0].uid,prize=h.them.prizes[1].uid;use(h,'ability');assert.ok(core.legalActions(h.s,side).every(x=>!x.choiceCardId));choice(h,a=>a.choiceOption===0);resolve(h);assert.equal(h.them.prizes[1].uid,top);assert.equal(h.them.deck[0].uid,prize);assert.equal(h.them.prizes[1].faceUp,false);}finally{h.done();}});
 test(side+' Biting Whirlpool triggers on opposing physical hand Energy',()=>{const h=setup(side,'swsh3-3');try{h.them.bench[0].cardId='swsh3-66';h.us.hand=[ref('lental-basic-metal','hand-metal')];h.us.handEnergyUsed=false;use(h,'attachSpecial',a=>a.target==='active');resolve(h);assert.equal(h.us.active.damage,20);}finally{h.done();}});
 test(side+' Desert Geyser only removes opposing Stadium and guards',()=>{for(const own of [false,true]){const h=setup(side,'swsh3-91');try{h.s.stadium={...ref('swsh3-169','stadium'),ownerSide:own?side:h.foe};attack(h,'Desert Geyser');resolve(h);assert.equal(!!h.s.stadium,own);assert.equal(!!h.us.active.attackGuard,!own);}finally{h.done();}}});
 test(side+' Labyrinth of Sand blocks retreat only from Active',()=>{const h=setup(side,'swsh3-3');try{h.them.active.cardId='swsh3-91';assert.ok(!core.legalActions(h.s,side).some(a=>a.type==='retreat'));h.them.active.cardId='swsh3-3';h.them.bench[0].cardId='swsh3-91';assert.ok(core.legalActions(h.s,side).some(a=>a.type==='retreat'));}finally{h.done();}});
 test(side+' Spider Net only chooses opposing evolved Bench Pokémon',()=>{const h=setup(side,'swsh3-3');try{h.us.active.cardId='swsh3-102';h.us.hand=[ref('swsh3-103','ariados')];h.them.bench[0].cardId='swsh3-4';use(h,'evolve');resolve(h);assert.equal(h.them.active.cardId,'swsh3-4');}finally{h.done();}});
 test(side+' Metal Skin counts Metal only and Trapping Bite sets retaliation',()=>{const h=setup(side,'swsh3-128');try{h.us.active.energy={Metal:3,Fire:2};assert.equal(core.maxHp(h.s,side,h.us.active),260);attack(h,'Trapping Bite');resolve(h);assert.equal(h.us.active.retaliate.amount,120);}finally{h.done();}});
 test(side+' Flying Taxi returns chosen Pokémon with attachments',()=>{const h=setup(side,'swsh3-155');try{h.us.hand=[ref('swsh3-156','corviknight')];h.us.bench[0].cardId='swsh3-3';h.us.bench[0].stack=['swsh3-3'];h.us.bench[0].specialEnergy=[ref('swsh3-176','attached')];use(h,'evolve');resolve(h);assert.equal(h.us.bench.length,0);assert.ok(h.us.hand.some(x=>x.cardId==='swsh3-3'));assert.ok(h.us.hand.some(x=>x.uid==='attached'));}finally{h.done();}});
 test(side+' Breeder evolves two distinct eligible Pokémon from deck',()=>{const h=setup(side,'swsh3-3');try{h.us.bench[0].cardId='swsh3-6';h.us.bench[0].stack=['swsh3-6'];h.us.deck.unshift(ref('swsh3-4','evo1'),ref('swsh3-7','evo2'));trainer(h,'swsh3-166');resolve(h);assert.equal(h.us.active.cardId,'swsh3-4');assert.equal(h.us.bench[0].cardId,'swsh3-7');}finally{h.done();}});
 test(side+' Rose attaches two to one VMAX then discards hand',()=>{const h=setup(side,'swsh3-20');try{h.us.energyDiscard={Fire:2};h.us.hand=[ref('swsh3-3','other')];trainer(h,'swsh3-168');resolve(h);assert.equal(h.us.active.energy.Fire,2);assert.equal(h.us.energyDiscard.Fire,0);assert.ok(h.us.discard.some(x=>x.uid==='other'));assert.ok(!h.us.hand.some(x=>x.uid==='other'));}finally{h.done();}});
 test(side+' Glimwood Tangle offers attack coin reroll',()=>{const h=setup(side,'swsh3-4');try{h.s.stadium={...ref('swsh3-162','tangle'),ownerSide:side};attack(h,'Mushroom Tackle');assert.equal(h.s.pendingChoice?.special,'coinReroll');choice(h,a=>a.choiceOption===1);resolve(h);assert.ok(h.s.sides[side].coinRerollUsedTurn.attack);}finally{h.done();}});
}
for(const side of ['player','opponent']){
 test(side+' ordinary Prize claims preserve legacy structure and hand destination',()=>{const h=setup(side,'swsh3-20');try{h.us.active.energy={Fire:5};h.them.active.cardId='swsh3-3';h.them.active.stack=['swsh3-3'];const prizeUids=new Set(h.us.prizes.map(x=>x.uid));attack(h,'G-Max Wildfire');if(side==='player')assert.deepEqual(h.s.pendingPrizeClaims,[{side,remaining:1}]);resolve(h);assert.equal(h.us.prizes.length,4);assert.ok(h.us.hand.some(x=>prizeUids.has(x.uid)));assert.ok(!h.us.discard.some(x=>prizeUids.has(x.uid)));}finally{h.done();}});
 test(side+' Billowing Smoke discards earned Prizes rather than adding to hand',()=>{const h=setup(side,'swsh3-20');try{h.us.active.energy={Fire:5};h.them.active.cardId='swsh3-3';h.them.active.stack=['swsh3-3'];h.them.active.tool=ref('swsh3-158','smoke');const prizeUids=new Set(h.us.prizes.map(x=>x.uid));attack(h,'G-Max Wildfire');if(side==='player')assert.deepEqual(h.s.pendingPrizeClaims,[{side,remaining:1,discardInstead:true}]);resolve(h);assert.equal(h.us.prizes.length,4);assert.ok(h.us.discard.some(x=>prizeUids.has(x.uid)));assert.ok(!h.us.hand.some(x=>prizeUids.has(x.uid)));}finally{h.done();}});
 test(side+' Spikemuth places two counters on own outgoing Active on retreat',()=>{const h=setup(side,'swsh3-3');try{h.s.stadium={...ref('swsh3-170','spikemuth'),ownerSide:h.foe};const outgoing=h.us.active;use(h,'retreat');resolve(h);assert.equal(outgoing.damage,20);assert.equal(h.us.active.damage,0);}finally{h.done();}});
 test(side+' Spikemuth works with switch Trainer but not opponent gust',()=>{const h=setup(side,'swsh3-3');try{h.s.stadium={...ref('swsh3-170','spikemuth'),ownerSide:side};const outgoing=h.us.active;trainer(h,'swsh3-159');resolve(h);assert.equal(outgoing.damage,20);const victim=h.them.active;h.us.active.cardId='swsh3-15';h.us.active.energy={Grass:3};attack(h,'Captivate');resolve(h);assert.equal(victim.damage,0);}finally{h.done();}});
}

// Production catalogue: no fixture override for either Eternatus print.
function zoneFixture(side,id='swsh3-117'){
 const h=setup(side,id);assert.equal(data.cardById(id).battleEnabled,true);
 h.us.active.energy={Darkness:2};h.us.bench=[];
 return h;
}
function darkBench(h,n){h.us.bench=Array.from({length:n},(_,i)=>({...slot('swsh3-102','dark-'+i),benchSlot:i}));}
for(const side of ['player','opponent']){
 test(side+' Eternal Zone foundation expands only its controller and blocks non-Darkness hand and Fossil plays',()=>{const h=zoneFixture(side,side==='player'?'swsh3-117':'swsh3-192');try{
  h.us.hand=[ref('swsh3-102','dark'),ref('swsh3-3','grass'),ref('swsh3-167','fossil')];darkBench(h,7);
  const a=core.legalActions(h.s,side);assert.equal(h.us.benchLimit,8);assert.equal(h.them.benchLimit,3);assert.equal(core.eternalZoneActive(h.s,side),true);
  assert.deepEqual(a.filter(x=>x.type==='bench').map(x=>[x.cardId,x.benchIndex]),[['swsh3-102',7]]);assert.ok(!a.some(x=>x.type==='trainer'&&x.cardId==='swsh3-167'));
  use(h,'bench',x=>x.benchIndex===7);assert.equal(h.us.bench.length,8);assert.ok(!core.legalActions(h.s,side).some(x=>x.type==='bench'));
 }finally{h.done();}});
 test(side+' Eternal Zone loss by Neutralizing Gas trims only its board with no Prizes',()=>{const h=zoneFixture(side);try{
  darkBench(h,8);core.legalActions(h.s,side);const last=h.us.bench[7];last.energy={Darkness:2};last.tool=ref('swsh3-160','cape');last.specialEnergy=[ref('swsh3-175','hiding')];h.them.active.cardId='swsh2-113';
  core.legalActions(h.s,side);assert.equal(h.us.benchLimit,5);assert.equal(h.s.choiceSide,side);assert.equal(h.s.pendingChoice.special,'skyFieldBenchTrim');assert.match(h.s.pendingChoice.prompt,/Eternal Zone/);
  choice(h,x=>x.choiceBenchIndex===7);resolve(h);assert.equal(h.us.bench.length,5);assert.equal(h.them.bench.length,1);assert.equal(h.us.energyDiscard.Darkness,2);assert.ok(h.us.discard.some(x=>x.uid==='cape'));assert.ok(h.us.discard.some(x=>x.uid==='hiding'));assert.equal(h.us.prizes.length,5);assert.equal(h.them.prizes.length,5);assert.deepEqual(h.us.bench.map(x=>x.benchSlot),[0,1,2,3,4]);
  h.them.active.cardId='swsh3-3';core.legalActions(h.s,side);assert.equal(h.us.benchLimit,8);
 }finally{h.done();}});
 test(side+' Eternal Zone requires all in-play Pokémon to be Darkness and survives loss of one of two sources',()=>{const h=zoneFixture(side);try{
  darkBench(h,3);h.us.bench[0].cardId='swsh3-3';core.legalActions(h.s,side);assert.equal(h.us.benchLimit,3);assert.equal(core.eternalZoneActive(h.s,side),false);
  h.us.bench[0].cardId='swsh3-192';core.legalActions(h.s,side);assert.equal(h.us.benchLimit,8);h.us.active.cardId='swsh3-102';core.legalActions(h.s,side);assert.equal(h.us.benchLimit,8);
  h.us.bench[0].cardId='swsh3-102';core.legalActions(h.s,side);assert.equal(h.us.benchLimit,5);
 }finally{h.done();}});
 test(side+' generic Bench placement choices exclude non-Darkness and preserve the rejected card',()=>{const h=zoneFixture(side);try{
  darkBench(h,3);core.legalActions(h.s,side);h.us.deck=[ref('swsh3-3','grass'),ref('swsh3-102','dark')];
  fx.applyEffect({type:'benchFromDeck',amount:1,filter:{kind:'pokemon',stage:'Basic'},choose:true},core.effectContext(h.s,side,{},h.us.active));
  assert.deepEqual(core.legalActions(h.s,side).filter(x=>!x.choiceSkip).map(x=>x.choiceCardId),['swsh3-102']);
  choice(h,x=>x.choiceCardId==='swsh3-102');assert.equal(h.us.bench.length,4);assert.ok(h.us.deck.some(x=>x.uid==='grass'));
 }finally{h.done();}});
 test(side+' Dread End counts all nine Darkness Pokémon',()=>{const h=zoneFixture(side);try{darkBench(h,8);core.legalActions(h.s,side);attack(h,'Dread End');resolve(h);assert.equal(h.them.active.damage,270);}finally{h.done();}});
}
for(const side of ['player','opponent']){
 test(side+' Eternal Zone Capture Energy offers only eligible Darkness Pokémon',()=>{const h=zoneFixture(side);try{darkBench(h,3);h.us.deck=[ref('swsh3-3','grass'),ref('swsh3-102','dark')];h.us.hand=[ref('swsh3-201','capture')];h.us.handEnergyUsed=false;use(h,'attachSpecial',x=>x.target==='active');assert.deepEqual(core.legalActions(h.s,side).filter(x=>!x.choiceSkip).map(x=>x.choiceCardId),['swsh3-102']);resolve(h);assert.equal(h.us.bench.length,4);assert.ok(h.us.deck.some(x=>x.uid==='grass'));}finally{h.done();}});
 test(side+' Eternal Zone generic revival does not consume an ineligible discard card',()=>{const h=zoneFixture(side);try{darkBench(h,3);core.legalActions(h.s,side);h.us.discard=[ref('swsh3-3','grass'),ref('swsh3-102','dark')];fx.applyEffect({type:'benchFromDiscard',side:'self',amount:1,filter:{kind:'pokemon',stage:'Basic'}},core.effectContext(h.s,side,{},h.us.active));assert.deepEqual(core.legalActions(h.s,side).filter(x=>!x.choiceSkip).map(x=>x.choiceCardId),['swsh3-102']);resolve(h);assert.equal(h.us.bench.length,4);assert.ok(h.us.discard.some(x=>x.uid==='grass'));}finally{h.done();}});
}

// Legacy candidate pools: verify both the choice and the physical source zone.
for(const side of ['player','opponent']){
 for(const rule of ['ex8:44:0','ex5:54:0','ex14:12:0','ex11:45:0','skyridge:callFriends']){
  test(side+' Eternal Zone historical placement '+rule,()=>{const h=zoneFixture(side);try{
   darkBench(h,3);core.legalActions(h.s,side);h.us.deck=[ref('swsh3-3','grass'),ref('swsh3-102','dark')];
   fx.applyEffect({type:'neoRule',rule},core.effectContext(h.s,side,{},h.us.active));
   assert.equal(h.s.phase,'effectChoice');assert.deepEqual(core.legalActions(h.s,side).filter(x=>!x.choiceSkip).map(x=>x.choiceCardId),['swsh3-102']);
   resolve(h);assert.equal(h.us.bench.length,4);assert.ok(h.us.deck.some(x=>x.uid==='grass'));assert.ok(!h.us.deck.some(x=>x.uid==='dark'));
  }finally{h.done();}});
 }
 test(side+' Eternal Zone Neo Destiny automatic revival keeps ineligible discard cards',()=>{const h=zoneFixture(side);try{
  darkBench(h,3);core.legalActions(h.s,side);h.us.discard=[ref('swsh3-3','grass'),ref('swsh3-102','dark')];
  fx.applyEffect({type:'neoRule',rule:'destiny:guidingFlame'},core.effectContext(h.s,side,{},h.us.active));
  assert.equal(h.us.bench.length,4);assert.equal(h.us.bench.at(-1).uid,'dark');assert.deepEqual(h.us.discard.map(x=>x.uid),['grass']);
 }finally{h.done();}});
 test(side+' Eternal Zone does not restrict ordinary searches to hand',()=>{const h=zoneFixture(side);try{
  darkBench(h,3);core.legalActions(h.s,side);h.us.deck=[ref('swsh3-3','grass'),ref('swsh3-102','dark')];
  fx.applyEffect({type:'searchChosen',filter:{kind:'pokemon'},amount:1},core.effectContext(h.s,side,{},h.us.active));
  assert.equal(h.s.phase,'effectChoice');assert.ok(core.legalActions(h.s,side).some(x=>x.choiceCardId==='swsh3-3'));choice(h,x=>x.choiceCardId==='swsh3-3');resolve(h);assert.ok(h.us.hand.some(x=>x.uid==='grass'));
 }finally{h.done();}});
 test(side+' Eternal Zone opponent-forced placement preserves the defending hand and picks legal Darkness only',()=>{const h=zoneFixture(side);try{
  darkBench(h,3);core.legalActions(h.s,side);h.us.hand=[ref('swsh3-3','grass'),ref('swsh3-102','dark')];h.s.activeSide=h.foe;
  fx.applyEffect({type:'neoRule',rule:'destiny:eerieHowl'},core.effectContext(h.s,h.foe,{},h.them.active));
  assert.equal(h.us.active.uid,'dark');assert.deepEqual(h.us.hand.map(x=>x.uid),['grass']);assert.equal(h.us.bench.length,4);
 }finally{h.done();}});
 test(side+' Eternal Zone historical top-deck placement filters before choice',()=>{const h=zoneFixture(side);try{
  darkBench(h,3);core.legalActions(h.s,side);h.us.deck=[ref('swsh3-3','grass'),ref('swsh3-102','dark')];
  fx.applyEffect({type:'sm7Rule',rule:'sm12TopBench',left:1,window:2},core.effectContext(h.s,side,{},h.us.active));
  assert.deepEqual(core.legalActions(h.s,side).filter(x=>!x.choiceSkip).map(x=>x.choiceCardId),['swsh3-102']);resolve(h);assert.equal(h.us.bench.length,4);assert.deepEqual(h.us.deck.map(x=>x.uid),['grass']);
 }finally{h.done();}});
}

// Production-enabled Eternal Zone: legacy placement, replacement and Prize routes.
for(const side of ['player','opponent']){
 test(side+' Eternal Zone filters Target Whistle on defending board',()=>{const h=zoneFixture(side);try{
  darkBench(h,3);core.legalActions(h.s,side);h.us.discard=[ref('swsh3-3','grass'),ref('swsh3-102','dark')];h.s.activeSide=h.foe;
  fx.applyEffect({type:'neoRule',rule:'xy4:targetWhistle'},core.effectContext(h.s,h.foe,{},h.them.active));
  assert.equal(h.s.pendingChoice.options.length,1);assert.match(h.s.pendingChoice.options[0],/Spinarak/);resolve(h);assert.deepEqual(h.us.discard.map(x=>x.uid),['grass']);assert.equal(h.us.bench.at(-1).uid,'dark');
 }finally{h.done();}});
 test(side+' Eternal Zone filters Ninja Boy replacement before consuming the deck card',()=>{const h=zoneFixture(side);try{
  darkBench(h,3);core.legalActions(h.s,side);h.us.deck=[ref('swsh3-3','grass'),ref('swsh3-102','dark')];
  fx.applyEffect({type:'xy11Rule',rule:'ninjaBoy'},core.effectContext(h.s,side,{},h.us.active));choice(h,x=>x.choiceBenchIndex===0);
  assert.deepEqual(core.legalActions(h.s,side).filter(x=>!x.choiceSkip).map(x=>x.choiceCardId),['swsh3-102']);resolve(h);assert.ok(h.us.deck.some(x=>x.uid==='grass'));assert.ok(!h.us.deck.some(x=>x.uid==='dark'));assert.equal(core.eternalZoneActive(h.s,side),true);
 }finally{h.done();}});
 test(side+' Eternal Zone prevents concealed non-Darkness and allows Darkness Secret Plan',()=>{const h=zoneFixture(side);try{
  darkBench(h,3);core.legalActions(h.s,side);h.us.hand=[ref('swsh3-3','grass'),ref('swsh3-102','dark'),ref('swsh3-160','tool')];
  fx.applyEffect({type:'gymRule',rule:'challenge:surgeSecretPlan'},core.effectContext(h.s,side,{},h.us.active));assert.deepEqual(core.legalActions(h.s,side).map(x=>x.choiceCardId),['swsh3-102']);resolve(h);assert.deepEqual(h.us.hand.map(x=>x.uid),['grass','tool']);assert.equal(h.us.bench.at(-1).uid,'dark');
 }finally{h.done();}});
 test(side+' Eternal Zone prevents Wish Upon a Star from putting non-Darkness Jirachi in play',()=>{const h=zoneFixture(side);try{
  darkBench(h,3);h.them.active=slot('swsh3-3','victim');h.us.prizes=[ref('sm7-97','star'),ref('swsh3-3','bonus')];h.us.prizesTaken=0;attack(h,'Dread End');
  if(h.s.pendingChoice?.special==='chooseClassicPrize')choice(h,a=>a.choicePrizeIndex===0);
  assert.notEqual(h.s.pendingChoice?.special,'sm7WishPrize');assert.ok(h.us.hand.some(x=>x.uid==='star'));assert.equal(h.us.prizesTaken,1);assert.equal(h.us.bench.length,3);
 }finally{h.done();}});
 test(side+' Eternal Zone filters Lt Surge hand replacement into an expanded slot',()=>{const h=zoneFixture(side);try{
  darkBench(h,6);core.legalActions(h.s,side);h.us.hand=[ref('swsh3-3','grass'),ref('swsh3-102','dark')];
  fx.applyEffect({type:'gymRule',rule:'surgeSwap'},core.effectContext(h.s,side,{},h.us.active));assert.deepEqual(core.legalActions(h.s,side).map(x=>x.choiceCardId),['swsh3-102']);resolve(h);assert.equal(h.us.active.uid,'dark');assert.equal(h.us.bench.at(-1).benchSlot,6);assert.equal(h.us.hand[0].uid,'grass');
 }finally{h.done();}});
}
