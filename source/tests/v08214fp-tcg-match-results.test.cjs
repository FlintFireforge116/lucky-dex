'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',U=require(A+'tcgp-battle-ui')._test,T=require(A+'tcg-classic-tournaments'),D=require(A+'tcg-classic-battle-data');
const fixture=require('../docs/CLASSIC_RANDOM_CHALLENGES_v0.69.1214ew.json').results[0];
const rows=D.CARDS.filter(c=>c.setId==='base1'&&c.battleEnabled&&c.deckEligible&&!c.basicEnergy).map(c=>({gameplayId:c.id,quantity:4}));
function battle(format='classic',winner='player',reason=format==='classic'?'prizes':'points'){
 return {phase:'finished',format,winner,reason,turnNumber:17,sides:{player:{prizesTaken:5,points:3},opponent:{prizesTaken:2,points:1}},log:[{type:'attack',side:'player',cardId:'base1-58',attack:'<Big attack>',damage:80},{type:'attack',side:'opponent',damage:30},{type:'benchDamage',side:'player',amount:10},{type:'ko',side:'opponent'},{type:'trainer',side:'player'},{type:'attach',side:'player'},{type:'coin',side:'player',results:[true,false]}]};
}
function cup(id='classic'){
 const r=T.create({id:'fp-'+id,name:'<Test Cup>',seed:fixture.seed,ruleset:fixture.ruleset,player:fixture.witness,ownedRows:rows,opponentType:fixture.types[0]||fixture.witness.energyTypes[0],formatId:id});assert.ok(r.ok,JSON.stringify(r.errors));return r.state;
}
function round(s,winner){const a=T.startRound(s,rows);return T.recordResult(a.state,{matchId:a.match.matchId,winner});}
const match=U.matchResultHtml;
test('shared results distinguish victory, draw, defeat; Classic Prize and Pocket point targets use actual scores',()=>{
 for(const format of ['classic','pocket'])for(const winner of ['player','opponent','draw']){
  const b=battle(format,winner,winner==='draw'?'simultaneous-ko':format==='classic'?'prizes':'points');const before=JSON.stringify(b),html=match(b,{practice:true},{challenge:{name:'<Opponent>'}});
  assert.match(html,new RegExp('is-'+({player:'win',opponent:'loss',draw:'draw'}[winner])));assert.match(html,new RegExp('Target '+(format==='classic'?5:3)+' · 17 turns'));assert.equal((html.match(/tcgp-result-score-pips/g)||[]).length,2);assert.equal((html.match(/<i class=/g)||[]).length,format==='classic'?10:6);assert.match(html,/No rewards/);assert.match(html,/Match statistics/);assert.match(html,/More match statistics/);assert.match(html,/&lt;Big attack&gt;/);assert.doesNotMatch(html,/<Big attack>|<Opponent>|NaN/);assert.equal(JSON.stringify(b),before);
 }
});
test('diagnostics remain complete, escaped and collapsed after primary actions',()=>{
 const b=battle();b.classicOpponent={tacticalProfile:'calibrated',tacticalDifficulty:'Expert'};
 const h=match(b,{practice:true},{plannerSummary:{attempted:2,selected:2,maxMs:500,totalMs:600,maxTurnMs:900,reasons:{'worker-timeout':1}},opponent:{name:'<unsafe>',deckDifficulty:'Expert'}});
 assert.match(h,/<details class="tcgp-result-details tcgp-result-diagnostics"><summary>CPU diagnostics/);assert.match(h,/max 500 ms per search/);assert.match(h,/max 900 ms planning per turn/);assert.match(h,/worker timeout: 1/);assert.match(h,/&lt;unsafe&gt;/);assert.ok(h.indexOf('data-tcgp-action="home"')<h.indexOf('CPU diagnostics'));assert.doesNotMatch(h,/<details[^>]*\bopen(?:\s|=|>)/);assert.doesNotMatch(match(battle('pocket'),{}),/CPU diagnostics/);
});
test('Pocket first clear displays actual reward; repeat/random/practice/loss never fabricate a payout',()=>{
 const b=battle('pocket'),reward={coins:47,dust:11};let html=match(b,{firstClear:true,reward});assert.match(html,/First clear rewards/);assert.match(html,/\+47/);assert.match(html,/\+11/);
 for(const [info,context,win] of [[{firstClear:false,reward},{},true],[{firstClear:false,reward},{challenge:{randomPool:true}},true],[{practice:true,firstClear:true,reward},{},true],[{firstClear:true,reward},{},false],[{testMode:true,firstClear:true,reward},{},true]]){html=match(battle('pocket',win?'player':'opponent'),info,context);assert.doesNotMatch(html,/tcgp-result-currencies|\+47|\+11/);}
 assert.doesNotMatch(match(battle('classic'),{firstClear:true,reward}),/tcgp-result-currencies/);
});
test('cup progress comes from canonical wins; draw/retry/defeat and all six endurance rounds are represented',()=>{
 let s=cup('second-chance');s=round(s,'draw');let h=U.tournamentResultHtml(s);assert.match(h,/RETRY ROUND/);assert.match(h,/0\/4 wins/);assert.match(h,/Lives remaining: 2/);s=round(s,'opponent');h=U.tournamentResultHtml(s);assert.match(h,/RETRY ROUND/);assert.match(h,/Lives remaining: 1/);s=round(s,'opponent');h=U.tournamentResultHtml(s);assert.match(h,/TOURNAMENT ELIMINATED/);assert.match(h,/is-lost/);assert.doesNotMatch(h,/NEXT ROUND|RETRY ROUND/);
 s=cup('endurance');s=round(s,'player');h=U.tournamentResultHtml(s);assert.match(h,/1\/6 wins/);assert.equal((h.match(/<li class=/g)||[]).length,6);assert.match(h,/Round 2 of 6/);assert.match(h,/NEXT ROUND/);assert.match(h,/&lt;Test Cup&gt;/);
});
test('champion celebration is driven by cup status; exact receipt, save pending and Test Lab isolation',()=>{
 let s=cup();const save={profile:{coins:0,dust:0}};const key=T.OWNED_SAVE_KEY;while(T.view(s).status==='ready'){const a=T.startRound(s,rows);T.checkpoint(save,a.state,key);s=T.recordResult(a.state,{matchId:a.match.matchId,winner:'player'});T.checkpoint(save,s,key);}
 const receipt=T.rewardForResult(save,s,s.events.at(-1).matchId,key),before=JSON.stringify(save),b=battle();let h=match(b,{tournament:true,practice:true},{tournament:s,receipt,pending:true});assert.match(h,/is-champion/);assert.match(h,/Champion!/);assert.match(h,/4\/4 wins/);assert.match(h,/\+1350/);assert.match(h,/\+200/);assert.match(h,/First format clear bonus included/);assert.match(h,/SAVE PENDING/);assert.match(h,/data-tcgp-action="classic-tournament-save"/);assert.doesNotMatch(h,/data-tcgp-action="rematch"|NEXT ROUND/);assert.equal(JSON.stringify(save),before);
 h=match(b,{tournament:true,practice:true},{tournament:s,receipt,sandbox:true});assert.match(h,/TOURNAMENT TEST · NO REWARDS/);assert.doesNotMatch(h,/tcgp-result-currencies|\+1350|\+200|SAVE PENDING/);
 h=match(b,{tournament:true,practice:true},{tournament:round(cup(),'player')});assert.match(h,/is-win/);assert.doesNotMatch(h,/Champion!|tcgp-result-currencies/);
});
