'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {classify,fromGit,BOOTSTRAP_BASE}=require('../scripts/classify-apk-build.cjs');
const A='source/app/src/main/assets/',base='a'.repeat(40),head='b'.repeat(40),root=path.resolve(__dirname,'..');
const change=(p,status='M')=>({path:p,status});
const html=(patch,inner='board',outside='before')=>`${outside}\n        <div id="ballDropGame">${inner}</div>\n        <div id="unownGame">other</div>\nid="appBuildVersion">LUCKY DEX · v0.69.1214${patch}`;
const run=(changes,read=()=>'',b=base)=>classify({base:b,changes,read});
test('narrow Ball Drop edits and synchronised version suffixes qualify',()=>{
  a.equal(run([change(A+'arcade-ball-drop.js'),change(A+'arcade-ball-drop-layout.css'),change(A+'index.html'),change(A+'app-v0167.js')],(side,p)=>p.endsWith('html')?html(side==='base'?'hd':'he',side):`window.__LUCKYDEX_PATCH='${side==='base'?'hd':'he'}';`),'ball-drop');
});
test('shared application, CSS, card, source and build changes fail closed',()=>{
  for(const p of [A+'arcade.css',A+'tcg-classic-deck-editor.js','source/app/build.gradle','.github/workflows/build-apk.yml','source/tests/new.test.cjs'])a.equal(run([change(p)]),'full',p);
  a.equal(run([change(A+'index.html')],side=>html('he','board',side)),'full');
  a.equal(run([change(A+'app-v0167.js')],side=>`window.__LUCKYDEX_PATCH='he';${side}`),'full');
});
test('only the verified initial migration can include infrastructure changes',()=>{
  const changes=[change('source/app/build.gradle'),change('.github/workflows/build-apk.yml'),change('source/scripts/classify-apk-build.cjs','A'),change('source/tests/v08214he-ball-drop-layout.test.cjs','A')];
  a.equal(run(changes,()=>'',BOOTSTRAP_BASE),'ball-drop');a.equal(run(changes),'full');
  a.equal(run([...changes,change(A+'tcg-classic-deck-editor.js')],()=>'',BOOTSTRAP_BASE),'full');
});
test('missing, renamed, removed, unknown and newly added test files cannot qualify',()=>{
  a.equal(run([]),'full');for(const status of ['D','R100','T'])a.equal(run([change(A+'arcade-ball-drop.js',status)]),'full');
  a.equal(run([change('source/tests/v08214hz-ball-drop-future.test.cjs','A')]),'full');
  a.equal(run([change(A+'index.html')],()=>{throw Error('missing');}),'full');
  a.equal(fromGit(base,head,()=>{throw Error('missing git objects');}),'full');
});
test('git adapter parses NUL delimited paths and requires ancestry',()=>{
  const exec=args=>args[0]==='merge-base'?'':args[0]==='diff'?`M\0${A}arcade-ball-drop.js\0`:'';
  a.equal(fromGit(base,head,exec),'ball-drop');a.equal(fromGit('bad',head,exec),'full');
  a.equal(fromGit(base,head,args=>{if(args[0]==='merge-base')throw Error('non ancestor');return exec(args); }),'full');
});
test('full validation defaults and fast tasks keep dependency edges and mandatory generators',()=>{
  const g=fs.readFileSync(path.join(root,'app/build.gradle'),'utf8'),w=fs.readFileSync(path.join(root,'../.github/workflows/build-apk.yml'),'utf8');
  const list=g.match(/def ballDropDeferredAudits = \[([\s\S]*?)\]/)[1];
  a.match(list,/auditCPUPlanningFoundationForApk/);a.doesNotMatch(list,/'(?:generate|prepare|materialize|preflight|bundle|validate|auditBallDrop)/);
  a.match(g,/orElse\('full'\)/);a.match(g,/onlyIf \{ luckyDexAuditMode == 'full' \}/);a.doesNotMatch(w,/gradle[^\n]+\s-x\s/);
  a.match(w,/head_sha=\$BASE_SHA/);a.match(w,/status=success/);a.match(w,/EVENT_NAME.*== push/);a.match(w,/PluckyDexAuditMode=/);
  for(const test of ['v08214he-ball-drop-layout','v08214gn-classic-live-difficulty','v08214hc-ball-drop-feedback'])a.ok(g.includes(`tests/${test}.test.cjs`));
});
