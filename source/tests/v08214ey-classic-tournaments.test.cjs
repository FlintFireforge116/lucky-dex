'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const A='../app/src/main/assets/',D=require(A+'tcg-classic-battle-data'),R=require(A+'tcg-classic-rulesets'),K=require(A+'tcg-classic-decks'),O=require(A+'tcg-classic-opponents'),T=require(A+'tcg-classic-tournaments');
const f=require('../docs/CLASSIC_RANDOM_CHALLENGES_v0.69.1214ew.json').results[0];
const rows=D.CARDS.filter(c=>c.setId==='base1'&&c.battleEnabled&&c.deckEligible&&!c.basicEnergy).map(c=>({gameplayId:c.id,quantity:4}));
const input={id:'cup-test-1',name:'Base Set Cup',seed:f.seed,ruleset:f.ruleset,player:f.witness,ownedRows:rows,opponentType:f.types[0]||f.witness.energyTypes[0]};
const copy=x=>JSON.parse(JSON.stringify(x));
let entry;
function fresh(){if(!entry){const result=T.create(input);assert.ok(result.ok,JSON.stringify(result));entry=result.state;}return entry;}
function start(s){return T.startRound(s,rows);}
test('real entry builds and validates an entire locked four-tier roster',()=>{
 const s=fresh();assert.deepEqual(T.view(s),{status:'ready',wins:0,round:1,difficulty:'Beginner',activeMatchId:null});
 assert.deepEqual(s.opponents.map(d=>d.difficulty),T.TIERS);
 for(const d of [s.player,...s.opponents]){assert.ok(R.validate(d.cards,s.ruleset,d.energyTypes).ok);assert.equal(d.cards.length,30);assert.ok(Object.isFrozen(d.cards));assert.ok(Object.isFrozen(d.energyTypes));}
 for(const d of s.opponents)assert.ok(O.deckMatchesDifficulty(d.cards,d.difficulty));
 assert.ok(Object.isFrozen(s.ruleset.allowedSets));assert.ok(Object.isFrozen(s.events));assert.notEqual(s.player.cards,input.player.cards);
});
test('entry fails before CPU generation if ownership, restrictions or Energy Zone fail',()=>{
 const never=()=>{assert.fail('CPU generator called for invalid entry');};
 for(const i of [{...input,ownedRows:[]},{...input,ruleset:{}},{...input,player:{...input.player,energyTypes:[]}},{...input,ruleset:{...input.ruleset,bannedCardIds:[input.player.cards[0]]}}]){const r=T.create(i,never);assert.equal(r.ok,false);assert.equal(r.stage,'entry');assert.equal(r.state,undefined);}
});
test('partial roster or invalid generated opponent never starts a cup',()=>{
 let calls=0;const s=fresh();const failure=T.create(input,()=>++calls===1?{ok:true,...s.opponents[0]}:{ok:false,error:'fixture failed'});
 assert.equal(failure.ok,false);assert.equal(failure.stage,'Intermediate');assert.equal(failure.state,undefined);assert.equal(calls,2);
 const invalid=T.create(input,()=>({ok:true,cards:[],energyTypes:['Grass']}));assert.equal(invalid.ok,false);assert.equal(invalid.stage,'Beginner');assert.equal(invalid.state,undefined);
});
test('four wins advance once each and finish a champion without replacing locked decks',()=>{
 let s=fresh();for(let i=0;i<4;i++){const a=start(s);assert.equal(a.match.round,i+1);assert.equal(a.match.difficulty,T.TIERS[i]);assert.equal(a.match.player,s.player);assert.equal(a.match.opponent,s.opponents[i]);assert.equal(a.match.ruleset,s.ruleset);assert.throws(()=>start(a.state),/not ready/);s=T.recordResult(a.state,{matchId:a.match.matchId,winner:'player'});assert.equal(T.view(s).wins,i+1);assert.throws(()=>T.recordResult(s,{matchId:a.match.matchId,winner:'player'}),/Stale/);}
 assert.equal(T.view(s).status,'champion');assert.equal(T.view(s).round,null);assert.throws(()=>start(s),/not ready/);assert.throws(()=>T.abandon(s),/finished/);
});
test('draw and interruption retry same opponent with unique ID; stale results rejected',()=>{
 const a=start(fresh());let s=T.recordResult(a.state,{matchId:a.match.matchId,winner:'draw'});assert.equal(T.view(s).wins,0);const b=start(s);assert.notEqual(a.match.matchId,b.match.matchId);assert.equal(a.match.opponent,b.match.opponent);assert.throws(()=>T.recordResult(b.state,{matchId:a.match.matchId,winner:'player'}),/Stale/);
 s=T.interrupt(b.state,b.match.matchId);const c=start(s);assert.notEqual(b.match.matchId,c.match.matchId);assert.equal(c.match.round,1);assert.throws(()=>T.recordResult(c.state,{matchId:c.match.matchId,winner:'unknown'}),/winner/);
});
test('loss and abandonment are terminal; no result without active match',()=>{
 assert.throws(()=>T.recordResult(fresh(),{matchId:'bad',winner:'player'}),/Stale/);const a=start(fresh());const lost=T.recordResult(a.state,{matchId:a.match.matchId,winner:'opponent'});assert.equal(T.view(lost).status,'eliminated');assert.throws(()=>start(lost),/not ready/);const quit=T.abandon(a.state);assert.equal(T.view(quit).status,'abandoned');assert.equal(T.view(quit).activeMatchId,null);assert.throws(()=>T.recordResult(quit,{matchId:a.match.matchId,winner:'player'}),/Stale/);
});
test('JSON restoration revalidates decks and replays events including in-flight matches',()=>{
 const a=start(fresh()),raw=copy(a.state);raw.status='champion';raw.wins=4;
 const r=T.restore(raw,rows);assert.deepEqual(T.view(r),T.view(a.state));assert.ok(Object.isFrozen(r.events[0]));assert.throws(()=>T.view(raw),/Restore/);const next=T.recordResult(r,{matchId:a.match.matchId,winner:'player'});assert.equal(T.view(next).round,2);
 for(const edit of [x=>x.events.push({kind:'result',matchId:'bad',winner:'player'}),x=>x.opponents.pop(),x=>x.opponents[0].difficulty='Expert',x=>x.opponents[0].cards.pop(),x=>x.ruleset.allowedSets=[],x=>x.player.energyTypes=[]]){const bad=copy(a.state);edit(bad);assert.throws(()=>T.restore(bad,rows));}
 assert.throws(()=>T.restore(raw,[]),/ownership/);assert.throws(()=>T.startRound(fresh(),[]),/ownership/);
});
test('browser module loads after rulesets and opponents without a Node runtime',()=>{
 const p=path.join(__dirname,A,'tcg-classic-tournaments.js'),context={LuckyDexClassicTCGBattleData:D,LuckyDexClassicTCGDecks:K,LuckyDexClassicTCGRulesets:R,LuckyDexClassicTCGOpponents:O};vm.runInNewContext(fs.readFileSync(p,'utf8'),context);assert.equal(typeof context.LuckyDexClassicTCGTournaments.create,'function');
 const html=fs.readFileSync(path.join(__dirname,A,'index.html'),'utf8');assert.ok(html.indexOf('src="tcg-classic-opponents.js"')<html.indexOf('src="tcg-classic-tournaments.js"'));assert.ok(html.includes('src="tcg-classic-tournaments.js"'));
});
