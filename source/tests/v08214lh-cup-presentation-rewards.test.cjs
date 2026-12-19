'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const A=path.resolve(__dirname,'../app/src/main/assets'),read=n=>fs.readFileSync(path.join(A,n),'utf8');
const native=x=>JSON.parse(JSON.stringify(x));
function fixture(){
 const sets=Array.from(read('tcg-classic-opponents.js').match(/const SETS=\[(.*?)\];/s)[1].matchAll(/'([^']+)'/g),m=>m[1]);
 const eraIds=Array.from(read('tcg-classic-tournaments.js').matchAll(/eraSets:Object\.freeze\(\[(.*?)\]\)/gs)).flatMap(m=>JSON.parse('['+m[1]+']'));
 const cards=Array.from({length:30},(_,i)=>({id:'base1-'+i,name:'Fixture '+i,setId:'base1',kind:'pokemon',stage:'Basic',types:['Grass'],hp:60,battleEnabled:true,deckEligible:true,rarity:'Common'}));
 const ids=cards.map(c=>c.id),deck={cards:ids,energyTypes:['Grass']},rows=ids.map(gameplayId=>({gameplayId,quantity:4}));
 const D={ENERGY_CODE:{Grass:"G"},SETS:[...new Set([...sets,...eraIds])].map(id=>({id,series:id})),CARDS:cards,cardById:id=>cards.find(c=>c.id===id),validateDeck:ids=>({errors:ids.length===30?[]:['Need 30 cards']})};
 const ctx={LuckyDexClassicTCGBattleData:D,LuckyDexClassicTCGDecks:{readiness:()=>({ok:true,errors:[]})},LuckyDexClassicTCGOpponents:{SETS:sets,TYPES:['Grass'],deckMatchesDifficulty:()=>true,generate:()=>({ok:true,...deck})}};
 vm.createContext(ctx);for(const name of ['tcg-classic-rulesets.js','tcg-classic-tournaments.js'])vm.runInContext(read(name),ctx,{filename:name});
 const T=ctx.LuckyDexClassicTCGTournaments,R=ctx.LuckyDexClassicTCGRulesets;
 const create=(id,formatId='classic')=>{const x=T.create({id,name:id,formatId,seed:1,opponentType:'Grass',ruleset:{schema:1,allowedSets:['base1']},player:deck,ownedRows:rows});a.ok(x.ok,JSON.stringify(x));return x.state;};
 const settle=(s,save,winner='player')=>{const n=T.startRound(s,rows);T.checkpoint(save,n.state,T.OWNED_SAVE_KEY);const next=T.recordResult(n.state,{matchId:n.match.matchId,winner});T.checkpoint(save,next,T.OWNED_SAVE_KEY);return next;};
 return {T,R,sets,rows,create,settle};
}
function scopeHarness(f,chosen=null){
 const ui=read('tcgp-battle-ui.js'),ctx={CLASSIC_SETS:f.sets,cupSelection:{expansions:chosen},classicOpponentConfig:()=>({sets:['SNAP99']}),tournaments:f.T};
 vm.runInNewContext(ui.slice(ui.indexOf('  function cupScope('),ui.indexOf('  function cupPlayer(')),ctx);return ctx.cupScope;
}
test('optional composition presets do not inherit the SNAP99-only random opponent filter',()=>{
 const f=fixture();const scope=scopeHarness(f);
 for(const p of f.R.BUILTIN_PRESETS.filter(p=>!p.ruleset.allowedSets)){a.deepEqual(native(scope(p)),f.sets);a.ok(scope(p).includes('base1'));a.ok(scope(p).includes('SNAP99'));}
});
test('only explicitly selected cup pools or locked preset sets narrow eligibility',()=>{
 const f=fixture(),scope=scopeHarness(f,['base1','neo1']);a.deepEqual(native(scope({id:'none',ruleset:{schema:1}})),['base1','neo1']);a.deepEqual(native(scope(f.R.BUILTIN_PRESETS.find(p=>p.id==='builtin-vintage'))),['base1']);
});
test('new cup payouts are larger but previous v1/v2 schedules retain exact values',()=>{
 const {T}=fixture(),x={formatId:'classic'};
 a.deepEqual(native(T.rewardSummary(x,1)),{first:{coins:405,dust:140},repeat:{coins:305,dust:90}});
 a.deepEqual(native(T.rewardSummary(x,2)),{first:{coins:955,dust:180},repeat:{coins:705,dust:130}});
 a.deepEqual(native(T.rewardSummary(x)),{first:{coins:1790,dust:250},repeat:{coins:1440,dust:190}});
});
test('new and v2 active cups keep stable payout receipts and do not pay the same result twice',()=>{
 const {T,rows,create,settle}=fixture(),key=T.OWNED_SAVE_KEY,save={profile:{coins:0,dust:0}};
 let state=create('old-cup');T.checkpoint(save,state,key);save[key].rewardVersion=2;
 state=settle(state,save);a.equal(save.profile.coins,25);a.ok(T.recover(native(save),rows,key).ok);
 while(T.view(state).status==='ready')state=settle(state,save);
 a.equal(save.profile.coins,955);state=create('fresh-cup');T.checkpoint(save,state,key);a.equal(save[key].rewardVersion,3);
 state=settle(state,save);a.equal(save.profile.coins,1035);const snapshot=native(save);T.checkpoint(save,state,key);a.deepEqual(native(save),snapshot);
 while(T.view(state).status==='ready')state=settle(state,save);
 a.equal(save.profile.coins,955+1440);a.ok(T.recover(native(save),rows,key).ok);
});
test('real entry markup only renders the chosen category and shows earned completion from history',()=>{
 const f=fixture(),{T,R}=f,save={profile:{coins:0,dust:0}};let s=f.create('classic-win');
 while(T.view(s).status==='ready')s=f.settle(s,save);
 const ui=read('tcgp-battle-ui.js'),ctx={tournaments:T,tournamentRules:R,CLASSIC_SETS:f.sets,classicOpponentConfig:()=>({sets:['SNAP99']}),cupSelection:{formatId:'classic',preset:'none',expansions:null},cupStep:1,cupCategory:'standard',cupError:null,cupPreview:null,mysteryBusy:false,homeSection:'events',sandboxMode:false,classicOpponents:{TYPES:['Grass']},classicState:()=>({decks:[]}),classicDecks:{},cupDeck:()=>null,cupPresets:()=>[{id:'none',name:'No challenge',ruleset:{schema:1}},...R.BUILTIN_PRESETS],cupPreset:()=>({id:'none',name:'No challenge',ruleset:{schema:1}}),cupEntryAllowed:()=>true,tournamentSaveKey:()=>T.OWNED_SAVE_KEY,tournamentScopeLabel:()=>'',root:{state:save},esc:v=>String(v??'')};
 vm.runInNewContext(ui.slice(ui.indexOf('  function cupScope('),ui.indexOf('  async function rollMysteryCup(')),ctx);
 let html=ctx.tournamentEntryHtml([]);
 a.match(html,/Main Cups \(8\)<\/strong><small>1\/8 won/);
 a.match(html,/Era Cups \(10\)<\/strong><small>0\/10 won/);
 a.match(html,/Challenge Cups \(4\)<\/strong><small>0\/4 won/);
 a.match(html,/Classic Cup<\/strong><small[^>]*>🏆 1 won/);
 a.match(html,/Repeat championship · 1440 coins/);
 a.doesNotMatch(html,/data-tcgp-action="classic-cup-format" data-id="era-vintage"/);
 ctx.cupCategory='era';html=ctx.tournamentEntryHtml([]);
 a.match(html,/data-tcgp-action="classic-cup-format" data-id="era-vintage"/);
 a.doesNotMatch(html,/data-tcgp-action="classic-cup-format" data-id="endurance"/);
 ctx.cupCategory='challenge';html=ctx.tournamentEntryHtml([]);
 a.match(html,/data-tcgp-action="classic-cup-format" data-id="challenge-purist"/);
 a.doesNotMatch(html,/data-tcgp-action="classic-cup-format" data-id="era-vintage"/);
});
test('all ten schedules match the new explicit coin and Dust totals',()=>{
 const {T}=fixture(),expected=[
 ['starter',0,900,130,430,80],['classic',0,1790,250,1440,190],['second-chance',0,1690,240,1340,180],
 ['mixed-type',0,2090,285,1640,210],['monotype',0,2090,285,1640,210],['expert-gauntlet',0,2600,370,2100,280],
 ['endurance',0,3810,495,3160,375],['mystery',0,1990,275,1540,200],['mystery',1,2650,365,2200,290],['mystery',2,3710,460,3260,385]
 ];
 for(const [formatId,seed,fc,fd,rc,rd] of expected)a.deepEqual(native(T.rewardSummary({formatId,seed})),{first:{coins:fc,dust:fd},repeat:{coins:rc,dust:rd}});
 for(const format of T.FORMATS.filter(f=>f.eraSets||f.challengeRules))a.deepEqual(native(T.rewardSummary({formatId:format.id})),{first:{coins:2090,dust:285},repeat:{coins:1640,dust:210}});
});
test('pool choice is copied rather than a live dependency on the random opponent setting',()=>{
 const f=fixture(),source=['SNAP99'],ctx={CLASSIC_SETS:f.sets,cupSelection:{expansions:source.slice()},classicOpponentConfig:()=>({sets:source})};
 const ui=read('tcgp-battle-ui.js');vm.runInNewContext(ui.slice(ui.indexOf('  function cupScope('),ui.indexOf('  function cupScopeControls(')),ctx);
 source.splice(0,1,'base1');a.deepEqual(native(ctx.cupScope({id:'none',ruleset:{}})),['SNAP99']);a.deepEqual(native(ctx.cupScope(null)),['SNAP99']);
 ctx.cupSelection.expansions=null;a.deepEqual(native(ctx.cupScope(null)),f.sets);
});
test('new payout policy rewards wins only; a loss, abandonment and Lab run cannot grant extra currency',()=>{
 const f=fixture(),{T,create,settle}=f,key=T.OWNED_SAVE_KEY,save={profile:{coins:0,dust:0}};
 let s=settle(create('lose'),save);a.deepEqual(native(save.profile),{coins:80,dust:10});s=settle(s,save,'opponent');
 a.equal(T.view(s).status,'eliminated');a.deepEqual(native(save.profile),{coins:80,dust:10});
 s=settle(create('abandon'),save);T.checkpoint(save,T.abandon(s),key);a.deepEqual(native(save.profile),{coins:160,dust:20});
 s=create('lab');while(T.view(s).status==='ready'){const round=T.startRound(s,f.rows);T.checkpoint(save,round.state,T.TEST_SAVE_KEY);s=T.recordResult(round.state,{matchId:round.match.matchId,winner:'player'});T.checkpoint(save,s,T.TEST_SAVE_KEY);}
 a.deepEqual(native(save.profile),{coins:160,dust:20});a.equal(save[T.TEST_SAVE_KEY].payouts,undefined);
});
