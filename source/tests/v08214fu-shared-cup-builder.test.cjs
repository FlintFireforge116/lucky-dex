'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const A='../app/src/main/assets/',D=require(A+'tcg-classic-battle-data'),B=require(A+'tcg-classic-deck-builder'),R=require(A+'tcg-classic-rulesets'),O=require(A+'tcg-deck-optimizer');
const rows=D.CARDS.filter(c=>c.setId==='base1'&&c.battleEnabled&&c.deckEligible!==false&&!c.basicEnergy).map(c=>({gameplayId:c.id,quantity:4}));
const ruleset=R.normalize({allowedSets:['base1'],maxTrainers:10,maxSpecialEnergy:0});
const options={style:'competitive',sets:['base1'],ruleset,types:['Water'],focusCardId:'base1-2',randomSeed:11};
const count=(deck,name)=>deck.cards.filter(id=>D.cardById(id).name===name).length;
const read=name=>fs.readFileSync(path.join(__dirname,A,name),'utf8');
test('Trainer-capped Blastoise deck deepens existing families to four copies',()=>{
 const result=B.buildDeck(rows,options);assert.equal(result.ok,true,result.errors?.join(' '));assert.ok(R.challengeWitness(rows,ruleset,result));
 for(const name of ['Squirtle','Wartortle','Blastoise','Magikarp','Gyarados'])assert.equal(count(result,name),4,name);
 assert.equal(result.cards.filter(id=>D.cardById(id).kind==='trainer').length,10);
});
test('ownership cap prevents deepening past available copies',()=>{
 const limited=rows.map(r=>r.gameplayId==='base1-2'?{...r,quantity:2}:r);const result=B.buildDeck(limited,options);assert.equal(result.ok,true,result.errors?.join(' '));assert.ok(R.challengeWitness(limited,ruleset,result));assert.equal(count(result,'Blastoise'),2);
});
test('restricted plan scorer prefers complete repeatable families over single-copy scattered ones',()=>{
 const mon=(name,evolvesFrom)=>({name,evolvesFrom});const deep=Array.from({length:4},()=>[mon('A'),mon('B','A'),mon('C','B')]).flat();const scattered=Array.from({length:6},(_,i)=>[mon('A'+i),mon('B'+i,'A'+i)]).flat();
 assert.ok(O.restrictedRoster(deep).score>O.restrictedRoster(scattered).score);
});
test('shared builder compares distinct legal plans and passes all locked options to each candidate',async()=>{
 const seen=[];const result=await O.buildClassic({rows,options,seed:11,maxCandidates:3,fixedCandidates:true,build:(r,o)=>{seen.push(o);return B.buildDeck(r,o);}});assert.equal(seen.length,3);assert.deepEqual(seen.map(o=>o.randomSeed),[11,7930,15849]);for(const o of seen)assert.deepEqual(o.ruleset,ruleset);assert.ok(R.challengeWitness(rows,ruleset,result));assert.ok(result.optimisation.candidates>=1);
});
test('shared builder respects single-plan preference and cancellation',async()=>{
 let calls=0;const build=(r,o)=>{calls++;return B.buildDeck(r,o);};const r=await O.buildClassic({rows,options,seed:11,compare:false,build});assert.equal(calls,1);assert.ok(R.challengeWitness(rows,ruleset,r));assert.equal(await O.buildClassic({rows,options,isCancelled:()=>true,build}),null);assert.equal(calls,1);
});
test('normal and cup editor use shared auto-build path; Mystery uses deterministic bounded candidate comparison',()=>{
 const editor=read('tcg-classic-deck-editor.js'),ui=read('tcgp-battle-ui.js');assert.match(editor,/function buildCupDeck\(extra=\{\}\)\{return autoBuild\('recommended'/);assert.match(editor,/ruleset=host\.cupRules\|\|advancedRules/);assert.match(editor,/optimiser\.buildClassic\(/);assert.match(ui,/maxCandidates:3,fixedCandidates:true/);assert.match(editor,/Cup restrictions locked/);
});
