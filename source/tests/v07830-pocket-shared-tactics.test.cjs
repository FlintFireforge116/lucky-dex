'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',D=require(A+'tcgp-battle-data.js'),C=require(A+'tcgp-battle-core.js'),AI=require(A+'tcgp-battle-ai.js'),S=require(A+'tcgp-battle-solo.js');
const raw=seed=>C.createBattle({playerDeck:D.BEGINNER_IVYSAUR_DECK,opponentDeck:D.BEGINNER_IVYSAUR_DECK,seed,firstSide:'opponent'});
const clone=x=>JSON.parse(JSON.stringify(x));
const acting=s=>s.phase==='effectChoice'?s.choiceSide:s.phase==='setup'?s.setupSide:s.phase==='promote'?s.promotionSide:s.activeSide;
test('generated and recipe Random Battles share Expert tactics at all four deck tiers',()=>{
 for(const tier of S.DIFFICULTIES){for(const generateOpponent of [false,true]){
  const b=S.createBattle({challengeId:'random-'+tier.toLowerCase(),seed:42,generateOpponent});assert.equal(b.difficulty,tier);assert.equal(b.opponentTacticalDifficulty,'Expert');assert.equal(AI.tacticalDifficulty(b,'opponent',tier),'Expert');assert.equal(AI.tacticalDifficulty(b,'player',tier),tier);if(generateOpponent)assert.equal(b.opponentDeckDifficulty,tier);else assert.ok(b.opponentRecipeId);
 }}
});
test('named Solo, explicit fixture overrides, raw engine and Classic keep requested tactical levels',()=>{
 for(const tier of S.DIFFICULTIES){const fixed=S.CHALLENGES.find(c=>!c.randomPool&&c.difficulty===tier);assert.ok(fixed);const b=S.createBattle({challengeId:fixed.id,seed:42});assert.equal(b.opponentTacticalDifficulty,null);assert.equal(AI.tacticalDifficulty(b,'opponent',tier),tier);}
 const b=S.createBattle({challengeId:'random-beginner',testMode:true,opponentDeck:D.BEGINNER_IVYSAUR_DECK,opponentEnergyTypes:['Grass'],seed:42});assert.equal(b.opponentTacticalDifficulty,null);assert.equal(AI.tacticalDifficulty(b,'opponent','Beginner'),'Beginner');
 const s=raw(7);assert.equal(AI.tacticalDifficulty(s,'opponent','Intermediate'),'Intermediate');assert.equal(AI.tacticalDifficulty({...s,format:'classic',opponentTacticalDifficulty:'Expert'},'opponent','Intermediate'),'Intermediate');assert.throws(()=>AI.tacticalDifficulty(s,'opponent','Impossible'),/Unknown AI difficulty/);
});
test('shared policy selects the same actual legal actions as Expert even when deck tier is Beginner',()=>{
 let decisions=0,differences=0;
 for(const seed of [7,19,51]){const s=raw(seed);for(let n=0;n<26&&s.phase!=='finished';n++){
  const side=acting(s);if(!side)break;
  const reference=clone(s),expert=AI.chooseAction(reference,side,'Expert',n);assert.ok(expert);
  if(side==='opponent'){
   const easy=AI.chooseAction(clone(s),side,'Beginner',n);if(!AI.sameAction(easy,expert))differences++;
   for(const difficulty of S.DIFFICULTIES){const b={...clone(s),difficulty,opponentTacticalDifficulty:'Expert'};const legal=C.legalActions(b,side),original=JSON.stringify(b);const chosen=AI.chooseAction(b,side,difficulty,n);assert.ok(AI.sameAction(chosen,expert),difficulty);assert.ok(legal.some(x=>AI.sameAction(x,chosen)));assert.equal(JSON.stringify(b),original,'AI must not alter live position/RNG');}
   decisions++;
  }
  C.applyAction(s,side,expert);
 }}assert.ok(decisions>=12);assert.ok(differences>0,'fixture must distinguish Beginner from Expert');
});
test('projection removes both original deck lists, masks hidden identities and does not use live RNG',()=>{
 const s=raw(42);s.playerDeck=['private'];s.opponentDeck=['private'];const v=AI._test.publicPosition(s,'opponent');assert.equal(v.playerDeck,undefined);assert.equal(v.opponentDeck,undefined);assert.equal(v.rngState,123456789);for(const side of ['player','opponent'])assert.ok(v.sides[side].deck.every(r=>r.uid.startsWith('unknown-')));assert.ok(v.sides.player.hand.every(r=>r.uid.startsWith('unknown-')));assert.deepEqual(v.sides.opponent.hand,s.sides.opponent.hand);
});
