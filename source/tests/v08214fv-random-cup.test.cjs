'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',D=require(A+'tcg-classic-battle-data'),T=require(A+'tcg-classic-tournaments'),R=require(A+'tcg-classic-rulesets'),O=require(A+'tcg-classic-opponents');
const f=require('../docs/CLASSIC_RANDOM_CHALLENGES_v0.69.1214ew.json').results[0];
const rows=D.CARDS.filter(c=>c.setId==='base1'&&c.battleEnabled&&c.deckEligible&&!c.basicEnergy).map(c=>({gameplayId:c.id,quantity:4}));
const input={id:'fv-random',name:'Random Cup',seed:17,ruleset:f.ruleset,player:f.witness,ownedRows:rows,opponentType:'random'};
test('Random type produces a real seeded roster, locks the concrete type and survives restore',()=>{
 const a=T.create(input);assert.ok(a.ok,JSON.stringify(a));assert.ok(O.TYPES.includes(a.state.opponentType));assert.equal(a.state.opponents.length,4);
 const b=T.create(input);assert.ok(b.ok);assert.deepEqual(b.state,a.state);
 for(const deck of a.state.opponents)assert.ok(R.validate(deck.cards,a.state.ruleset,deck.energyTypes).ok);
 const begin=T.startRound(a.state,rows);const won=T.recordResult(begin.state,{matchId:begin.match.matchId,winner:'player'});
 const save={};T.checkpoint(save,won);const resumed=T.recover(structuredClone(save),rows);assert.ok(resumed.ok);assert.equal(resumed.state.opponentType,a.state.opponentType);assert.deepEqual(resumed.state.opponents,a.state.opponents);assert.equal(T.view(resumed.state).round,2);
});
test('Random skips failed types without relaxing restrictions and rejects no viable roster',()=>{
 const actual=T.create({...input,opponentType:'Grass'});assert.ok(actual.ok);const calls=[];
 const r=T.create(input,o=>{calls.push(o);assert.deepEqual(o.ruleset,R.normalize(input.ruleset));if(o.type!=='Grass')return {ok:false,error:'test unavailable'};return {...actual.state.opponents.find(d=>d.difficulty===o.difficulty),ok:true};});
 assert.ok(r.ok);assert.equal(r.state.opponentType,'Grass');assert.equal(calls.filter(o=>o.type==='Grass').length,4);
 const failed=T.create(input,()=>({ok:false,error:'no deck'}));assert.equal(failed.ok,false);assert.match(failed.errors.join(' '),/No complete legal roster/);assert.equal(failed.state,undefined);
});
test('Random respects a single permitted Pokémon type and rejects special formats or invalid entry before generation',()=>{
 const restricted={...input,ruleset:{...input.ruleset,pokemonTypes:['Grass']}};const r=T.create(restricted);assert.ok(r.ok,JSON.stringify(r));assert.equal(r.state.opponentType,'Grass');
 let calls=0;const generate=()=>{calls++;throw Error('unexpected');};for(const formatId of ['monotype','mixed-type','mystery'])assert.equal(T.create({...input,formatId},generate).ok,false);
 assert.equal(T.create({...input,seed:-1},generate).ok,false);assert.equal(T.create({...input,ownedRows:[]},generate).ok,false);assert.equal(calls,0);
});
