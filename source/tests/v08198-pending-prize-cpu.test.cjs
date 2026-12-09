'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',data=require(A+'tcg-classic-battle-data'),core=require(A+'tcgp-battle-core'),ai=require(A+'tcgp-battle-ai');
const other=s=>s==='player'?'opponent':'player';
function scene(side='player',remaining=1){
 const s=core.createBattle({format:'classic',playerDeck:data.CLASSIC30_LOANER_DECK,opponentDeck:data.CLASSIC30_LOANER_DECK,seed:31,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;
 for(const w of ['player','opponent']){const b=s.sides[w];b.turnCount=4;b.hand=[];b.discard=[];b.energyDiscard={};b.active=core.makePokemonSlot(w===side?'neo1-9':'base1-60',1,w+'a');b.active.weaknessOverride='None';b.active.resistanceOverride='None';b.bench=[{...core.makePokemonSlot('base1-60',1,w+'b'),benchSlot:0}];b.energyUsed=true;b.handEnergyUsed=true;b.retreated=true;b.supporterUsed=true;b.prizes=Array.from({length:w===side?remaining:5},(_,i)=>({uid:w+'p'+i,cardId:'base1-60'}));b.prizesTaken=5-b.prizes.length;}
 s.sides[side].active.energy={Fire:1,Water:1,Lightning:1};return s;
}
const attack=(s,w)=>core.legalActions(s,w).find(a=>a.type==='attack');
for(const side of ['player','opponent']){
 test(`${side} last Prize KO has terminal projection and beats passing`,()=>{const s=scene(side),a=attack(s,side),view=ai._test.publicPosition(s,side),before=JSON.stringify(s),r=ai._test.evaluate(view,a,side,3);assert.equal(r.score,1000000);assert.ok(r.score>ai._test.evaluate(view,{type:'endTurn'},side,3).score);assert.equal(ai.chooseAction(s,side,'Expert',0).type,'attack');assert.equal(JSON.stringify(s),before);core.applyAction(s,side,a);if(side==='player'){assert.equal(s.pendingChoice.special,'chooseClassicPrize');assert.equal(s.sides[side].prizesTaken,4);core.applyAction(s,side,core.legalActions(s,side)[0]);}assert.equal(s.winner,side);});
 test(`${side} nonfinal KO gains Prize value without declaring victory`,()=>{const s=scene(side,3),view=ai._test.publicPosition(s,side),a=attack(s,side),r=ai._test.evaluate(view,a,side,3);assert.ok(r.score<1000000);assert.ok(r.score>ai._test.evaluate(view,{type:'endTurn'},side,3).score+500);assert.equal(s.sides[side].prizesTaken,2);});
 test(`${side} projection never reads face-down Prize identities but keeps face-up ones`,()=>{const s=scene(side,3);for(const w of ['player','opponent']){const b=s.sides[w];b.prizes[0].faceUp=true;for(let i=1;i<b.prizes.length;i++)b.prizes[i]=new Proxy(b.prizes[i],{get(t,k){if(k==='cardId'||k==='uid')throw Error('hidden Prize read');return Reflect.get(t,k);}});}const view=ai._test.publicPosition(s,side);for(const w of ['player','opponent']){assert.equal(view.sides[w].prizes[0].cardId,'base1-60');assert.equal(view.sides[w].prizes[1].cardId,'BASIC-POKE-BALL');}});
}
const {pendingPrizeCredit:credit,pendingPrizeWinner:winner}=ai._test;
function pending(side='player',remaining=2){const s=scene(side,remaining);s.phase='effectChoice';s.pendingChoice={special:'chooseClassicPrize',kind:'prizeCard',originSide:side};s.choiceSide=side;s.pendingPrizeClaims=[{side,remaining:1}];return s;}
for(const side of ['player','opponent']){
 test(`${side} multiple queued claims capped and taken Prizes not counted twice`,()=>{const s=pending(side,3),b=s.sides[side];s.pendingPrizeClaims.push({side,remaining:5,discardInstead:true},{side,remaining:0});assert.equal(credit(s,side),3);assert.equal(winner(s),side);b.prizes.pop();b.prizesTaken++;s.pendingPrizeClaims[1].remaining--;assert.equal(credit(s,side),2);assert.equal(winner(s),side);});
 test(`${side} extra Prize target and opposite claim do not fabricate a terminal win`,()=>{const s=pending(side,1),b=s.sides[side];b.sm11ExtraPrizes=1;assert.equal(winner(s),null);b.sm11ExtraPrizes=0;s.pendingPrizeClaims.push({side:other(side),remaining:1});assert.equal(winner(s),null);assert.equal(credit(s,other(side)),1);});
 test(`${side} unresolved effects and board elimination cannot be mistaken for a guaranteed Prize win`,()=>{const s=pending(side,1);assert.equal(winner(s),side);s.sides[other(side)].active=null;s.sides[other(side)].bench=[];assert.equal(winner(s),null);s.pendingChoice.special='sm7WishPrize';assert.equal(credit(s,side),0);assert.equal(winner(s),null);});
 test(`${side} unknown Greedy Dice and other face-down cards cannot alter projected outcome`,()=>{const s=scene(side,3),a=attack(s,side),score=()=>ai._test.evaluate(ai._test.publicPosition(s,side),a,side,3).score,x=score();for(const w of ['player','opponent'])for(const r of s.sides[w].prizes)r.cardId='xy11-102';assert.equal(score(),x);});
}
