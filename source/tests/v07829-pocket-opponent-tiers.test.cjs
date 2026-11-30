const test=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',D=require(A+'tcgp-battle-data.js'),K=require(A+'tcgp-battle-decks.js'),S=require(A+'tcgp-battle-solo.js'),W=require(A+'tcgp-deck-workspace.js');
const pokemon=cards=>cards.map(D.cardById).filter(c=>c.kind==='pokemon');
const check=(r,tier,basic=false)=>{assert.ok(r.ok,r.error);assert.equal(r.deckDifficulty,tier);assert.equal(S.deckMatchesDifficulty(r.cards,tier,basic),true);const v=K.validateLoanerDeck(r.cards,r.energyTypes);assert.ok(v.ok);assert.ok(v.energyValid);assert.equal(v.unpowerable.length+v.missingEnergyTypes.length,0);assert.ok(!v.warnings.some(w=>w.code==='orphan'));};
test('all playable Pocket Pokemon respect point value, not rarity or Basic stage',()=>{
 const all=D.CARDS.filter(c=>c.battleEnabled&&c.kind==='pokemon');assert.ok(all.length>500);assert.ok(all.some(c=>c.stage==='Basic'&&c.points===3));assert.ok(all.some(c=>c.points===2));
 for(const c of all){assert.equal(S.allowedForDifficulty(c,'Beginner'),c.points===1,c.id);assert.equal(S.allowedForDifficulty(c,'Intermediate'),c.points<=2,c.id);for(const tier of ['Advanced','Expert'])assert.ok(S.allowedForDifficulty(c,tier),c.id);}
 assert.ok(S.allowedForDifficulty(D.cardById('A4-010'),'Beginner'),'Meganium is not Mega ex');assert.ok(S.allowedForDifficulty(D.cardById('A2-007'),'Intermediate'),'Yanmega ex is not Mega ex');
});
test('real generated decks retain legal points, evolution, Energy and size across tiers',()=>{
 for(const seed of [42,89,103])for(const tier of S.DIFFICULTIES){const r=S.buildGeneratedOpponent(tier,{seed,cpuRarityFocus:tier==='Beginner'?0:4});check(r,tier,tier==='Beginner');if(tier==='Intermediate')assert.ok(pokemon(r.cards).some(c=>c.points===2));}
});
test('explicit incompatible filters and sparse pools fail rather than escalate',()=>{
 assert.equal(S.buildGeneratedOpponent('Beginner',{seed:42,cpuRarityFocus:4}).ok,false);
 const rows=D.CARDS.filter(c=>c.battleEnabled&&!c.loaner&&(c.kind==='trainer'||c.points===3)).map(c=>({gameplayId:c.id,quantity:2}));
 for(const tier of ['Beginner','Intermediate'])assert.equal(S.buildGeneratedOpponent(tier,{seed:42},rows).ok,false);
 assert.equal(S.buildGeneratedOpponent('Beginner',{seed:42},[]).ok,false);assert.equal(S.buildGeneratedOpponent('Impossible',{seed:42}).ok,false);
 const r=S.buildGeneratedOpponent('Intermediate',{seed:42,cpuBasicOnly:true,cpuRarityFocus:4});check(r,'Intermediate',true);
});
test('battle entry validates actual generated tier and keeps unfiltered official pool and fixed challenges intact',()=>{
 const b=S.createBattle({challengeId:'random-beginner',seed:42,generateOpponent:true});assert.equal(b.opponentDeckDifficulty,'Beginner');assert.equal(b.opponentRecipeId,null);assert.ok(S.deckMatchesDifficulty(b.opponentDeck,'Beginner',true));
 const i=S.createBattle({challengeId:'random-intermediate',seed:42,cpuRarityFocus:4});assert.equal(i.opponentDeckDifficulty,'Intermediate');assert.ok(S.deckMatchesDifficulty(i.opponentDeck,'Intermediate'));
 assert.throws(()=>S.createBattle({challengeId:'random-beginner',seed:42,cpuRarityFocus:4}),/No valid Beginner/);
 const official=S.createBattle({challengeId:'random-beginner',seed:42});const recipe=W.OFFICIAL_RECIPES.find(r=>r.id===official.opponentRecipeId);assert.ok(recipe);assert.equal(recipe.difficulty,'Beginner');assert.deepEqual(official.opponentDeck,recipe.cards);assert.equal(official.opponentDeckDifficulty,null);
 const challenge=S.CHALLENGES.find(c=>c.recipeId&&!c.randomPool);const fixed=S.createBattle({challengeId:challenge.id,seed:42,generateOpponent:true,cpuRarityFocus:4});assert.deepEqual(fixed.opponentDeck,challenge.deck);
 const override=S.createBattle({challengeId:'random-beginner',seed:42,testMode:true,generateOpponent:true,opponentDeck:official.opponentDeck,opponentEnergyTypes:recipe.energyTypes});assert.deepEqual(override.opponentDeck,official.opponentDeck);assert.equal(override.opponentDeckDifficulty,null);
});
test('final eligibility guard rejects invalid or mislabeled rosters',()=>{
 const r=S.buildGeneratedOpponent('Beginner',{seed:42});check(r,'Beginner',true);const bad=r.cards.slice();bad[0]='B1-002';assert.equal(S.deckMatchesDifficulty(bad,'Beginner'),false);assert.equal(S.deckMatchesDifficulty(bad,'Intermediate'),false);assert.equal(S.deckMatchesDifficulty(bad,'Expert'),true);bad[0]='missing-card';assert.equal(S.deckMatchesDifficulty(bad,'Expert'),false);assert.equal(S.deckMatchesDifficulty(r.cards.slice(1),'Beginner'),false);
});
