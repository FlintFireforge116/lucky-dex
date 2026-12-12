'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const R=require('../scripts/benchmark-cpu-preview-checkpoint.cjs'),P=require('../scripts/benchmark-cpu-calibrated-preview.cjs'),U=require('../app/src/main/assets/tcgp-battle-ui')._test;
const settings={pairs:['Intermediate:Advanced'],decks:['lightning-tempo'],seeds:[120]};
const fake=(t,opts)=>({id:t.fixture.id,mode:t.mode,lower:t.lower,higher:t.higher,profile:'full',clock:'wall-time',calibratedPreview:true,maxActions:opts.maxActions,status:'finished',reason:'prizes',winnerStyle:'competitive',planner:{lower:{enabled:true,requestedHorizon:1},higher:{enabled:true,requestedHorizon:3}}});
function scratch(fn){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ldx-cpu-'));try{return fn(path.join(dir,'games.json'));}finally{fs.rmSync(dir,{recursive:true,force:true});}}
test('checkpoint saves each game and resumes without rerunning completed fixtures',()=>scratch(file=>{let calls=0;const play=(...args)=>{calls++;return fake(...args);},opts={file,play,source:'test'};let r=R.run(settings,{...opts,limit:2});assert.equal(r.games.length,2);assert.equal(r.complete,false);assert.equal(calls,2);r=R.run(settings,{...opts,reportOnly:true});assert.equal(r.games.length,2);assert.equal(calls,2);r=R.run(settings,opts);assert.equal(r.complete,true);assert.equal(calls,4);assert.equal(r.pairs.find(p=>p.pair==='Intermediate:Advanced').status,'insufficient-sample');R.run(settings,opts);assert.equal(calls,4);assert.ok(!fs.existsSync(file+'.lock'));}));
test('interruption preserves finished fixtures and releases lock; unresolved only retried explicitly',()=>scratch(file=>{let n=0;const opts={file,source:'test',play:(t,o)=>{if(++n===2)throw Error('interrupt');return {...fake(t,o),status:'action-cap'};}};assert.throws(()=>R.run(settings,opts),/interrupt/);assert.equal(R.run(settings,{...opts,reportOnly:true}).games.length,1);assert.ok(!fs.existsSync(file+'.lock'));let calls=0;const play=(t,o)=>{calls++;return fake(t,o);};let r=R.run(settings,{...opts,play});assert.equal(calls,3);assert.equal(r.complete,false);r=R.run(settings,{...opts,play,retryUnresolved:true});assert.equal(calls,4);assert.equal(r.complete,true);}));
test('changed source, action cap, fixture matrix, bad results and competing writers fail closed',()=>scratch(file=>{const opts={file,source:'test',play:fake,limit:1};R.run(settings,opts);for(const bad of [{source:'different'},{maxActions:8}])assert.throws(()=>R.run(settings,{...opts,...bad}),/incompatible/i);assert.throws(()=>R.run({...settings,seeds:[121]},opts),/incompatible/i);const original=fs.readFileSync(file,'utf8'),bad=JSON.parse(original);bad.games.push(bad.games[0]);fs.writeFileSync(file,JSON.stringify(bad));assert.throws(()=>R.run(settings,opts),/Incompatible/);fs.writeFileSync(file,original);fs.writeFileSync(file+'.lock','');assert.throws(()=>R.run(settings,opts),/locked/);assert.equal(fs.readFileSync(file,'utf8'),original);}));
test('result UI reports direct, unavailable, and actual bounded search paths without normal-mode changes',()=>{
 const battle=(tier,fallback=false)=>({format:'classic',phase:'finished',winner:'player',reason:'prizes',classicOpponent:{tacticalProfile:'calibrated',tacticalDifficulty:tier,tacticalFallback:fallback}});
 const summary={attempted:12,selected:10,forced:2,fallback:2,expanded:512,maxMs:2410,requestedHorizon:5,achievedTurns:4,capSkips:3,budgetSkips:1,depthCounts:{1:2,4:8,'<script>':9},reasons:{'worker-timeout':1,unmapped:1}};
 const paths=[[battle('Beginner'),null,[/no speculative search by design/]],[battle('Advanced',true),null,[/Session unavailable/]],[battle('Expert'),summary,[/10\/12 selections/,/8 searched · 2 forced · 2 fallback/,/max 2410 ms/,/1 worker failures/,/Deepest 4\/5 turns/,/1t: 2 · 4t: 8/]]];
 assert.equal(U.tacticalDiagnosticsHtml({classicOpponent:{}},{}),'');
 for(const [b,plannerSummary,expectations] of paths){
  const diagnostics=U.tacticalDiagnosticsHtml(b,plannerSummary);
  const html=U.matchResultHtml(b,{practice:true},{plannerSummary});
  const panel=html.match(/<details class="tcgp-result-details tcgp-result-diagnostics"><summary>CPU diagnostics<\/summary>([\s\S]*?)<\/details>/);
  assert.ok(panel,'CPU diagnostics should be available in a closed disclosure');
  assert.ok(panel[1].includes(diagnostics),'Full diagnostic output must survive the shared renderer');
  for(const re of expectations){assert.match(diagnostics,re);assert.match(panel[1],re);}
  assert.doesNotMatch(diagnostics,/<script>/);assert.doesNotMatch(html,/<script>/);
  assert.ok(html.indexOf('data-tcgp-action="home"')<panel.index,'Primary actions must precede diagnostics');
 }
 assert.doesNotMatch(U.matchResultHtml({...battle('Expert'),classicOpponent:{}},{},{plannerSummary:summary}),/CPU diagnostics|CPU SEARCH/);
 assert.doesNotMatch(U.matchResultHtml({...battle('Expert'),format:'pocket'},{},{plannerSummary:summary}),/CPU diagnostics|CPU SEARCH/);
 // The production render path must forward the live session summary, not a fabricated fixture.
 const src=fs.readFileSync(require.resolve('../app/src/main/assets/tcgp-battle-ui'),'utf8');
 const render=src.match(/function renderResult\(\)\{([\s\S]*?)\n  \}/);
 assert.ok(render,'Production result renderer must exist');
 assert.match(render[1],/setContent\(matchResultHtml\(currentBattle,[\s\S]*?plannerSummary:\s*plannerSession\?\.summary\(\)/);
});
test('real one-fixture checkpoint records actual incomplete engine game and reports without replay',()=>scratch(file=>{const s={...settings,fixtures:[0]},r=R.run(s,{file,maxActions:3,source:'test'});assert.equal(r.games.length,1);assert.equal(r.complete,false);assert.equal(r.games[0].planner.higher.requestedHorizon,3);assert.deepEqual(R.run(s,{file,maxActions:3,source:'test',reportOnly:true}),r);}));
