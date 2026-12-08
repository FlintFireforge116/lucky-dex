'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const core=require('../app/src/main/assets/tcgp-battle-core.js'),ai=require('../app/src/main/assets/tcgp-battle-ai.js'),O=require('../app/src/main/assets/tcg-deck-optimizer.js');
const CD=require('../app/src/main/assets/tcg-classic-decks.js'),P=require('../app/src/main/assets/tcgp-battle-decks.js');
const fixtures=[['classic',CD.LOANER_DECK,CD.analyzeDeck(CD.LOANER_DECK).recommendedEnergyTypes],['pocket',P.LOANER_PLAYER_DECK,P.analyzeDeck(P.LOANER_PLAYER_DECK).recommendedEnergyTypes]];
const make=(format,cards,energyTypes,seed)=>core.createBattle({format,playerDeck:cards,opponentDeck:cards,playerEnergyTypes:energyTypes,opponentEnergyTypes:energyTypes,seed,firstSide:seed%2?'player':'opponent',manualPlayerSetup:false});
const side=b=>b.phase==='promote'?b.promotionSide:b.phase==='effectChoice'?b.choiceSide:b.activeSide;
function fallback(legal,action){return action&&legal.some(x=>JSON.stringify(x)===JSON.stringify(action))?action:legal.find(x=>x.type==='endTurn')||legal[0];}
for(const [format,cards,energy] of fixtures)test(`${format}: shared menu preserves seeded actions and full battle states`,()=>{
 for(const seed of [111,112]){
  const a=make(format,cards,energy,seed),b=make(format,cards,energy,seed),counts={player:0,opponent:0};let actions=0;
  while(a.phase!=='finished'&&actions<60){
   const actor=side(a);assert.equal(side(b),actor);const n=counts[actor]++;
   const legacyMenu=core.legalActions(a,actor),legacy=ai.chooseAction(a,actor,'Beginner',n),shared=ai.choosePlaytestAction(b,actor,n);
   assert.equal(shared.errors,0);assert.deepEqual(shared.legal,legacyMenu);assert.deepEqual(shared.action,legacy);
   const next=fallback(legacyMenu,legacy),other=fallback(shared.legal,shared.action);assert.deepEqual(next,other);if(!next)break;
   core.applyAction(a,actor,next);core.applyAction(b,actor,other);assert.deepEqual(b,a);actions++;
  }
  assert.ok(actions>10);
 }
});
test('shared menu is fresh each action and is still independently validated by engine',()=>{
 const [format,cards,energy]=fixtures[0],b=make(format,cards,energy,111),actor=side(b),original=core.legalActions;let calls=0;
 core.legalActions=(...args)=>{calls++;return original(...args);};
 try{
  const d=ai.choosePlaytestAction(b,actor,0);assert.equal(calls,1);assert.ok(d.legal.includes(d.action));
  assert.throws(()=>core.applyAction(b,actor,{type:'invented-action'}),/Illegal/);
  core.applyAction(b,actor,d.action);const second=ai.choosePlaytestAction(b,side(b),1);assert.equal(calls,2);assert.notEqual(second.legal,d.legal);assert.deepEqual(second.legal,original(b,side(b)));
 }finally{core.legalActions=original;}
});
test('optional optimizer calls shared menu path without legacy duplicate query',async()=>{
 const [format,cards,energyTypes]=fixtures[0],deck={cards,energyTypes};const original=ai.choosePlaytestAction,old=ai.chooseAction;let calls=0;
 ai.choosePlaytestAction=(...args)=>{calls++;return original(...args);};ai.chooseAction=()=>{throw Error('legacy duplicate query');};
 try{const result=await O.playtest(format,deck,deck,111,{maxActions:15});assert.equal(result.errors,0);assert.equal(calls,result.actions);assert.ok(calls>0);}finally{ai.choosePlaytestAction=original;ai.chooseAction=old;}
});
